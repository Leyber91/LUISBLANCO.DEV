// The music comes from the same genome as the world. The tune is folded the way the space is: a motif of four steps is laid
// upon itself at four speeds, so every note is the sum of the motif read at 1, 4, 16 and 64 beats. Intervals are whole
// number ratios. The room around the traveller opens and closes the sound.
import { mulberry32 as rng } from '../kit/rng.js';

export const MODES = [
  [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3],                       // five notes, major
  [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5],                       // five notes, minor
  [1, 9 / 8, 6 / 5, 3 / 2, 8 / 5],                       // darker, with a half step
  [1, 9 / 8, 4 / 3, 3 / 2, 9 / 5],                       // open, neither
];
export function score(g) {
  const r = rng(Math.round(g.mode * 9973) * 31 + Math.round(g.root * 991)), m = [0, 0, 0, 0].map((_, i) => i ? Math.floor(r() * 5) - 1 : 0);
  const mode = MODES[Math.min(3, Math.floor(g.mode * 4))], base = 55 * 2 ** (Math.floor(g.root * 12) / 12);
  const degree = n => (m[n & 3] + m[(n >> 2) & 3] + m[(n >> 4) & 3] + m[(n >> 6) & 3]);
  const pitch = d => { const o = Math.floor(d / 5); return base * mode[d - 5 * o] * 2 ** o; };
  return { motif: m, bpm: 54 + 22 * g.pace, degree, pitch, chord: n => { const c = m[(n >> 5) & 3] + m[(n >> 7) & 3]; return [c, c + 2, c + 3, c + 5]; } };
}

export function music(ac, st) {
  const out = ac.createGain(), wet = ac.createGain(), rev = ac.createConvolver(), low = ac.createBiquadFilter();
  const n = Math.floor(ac.sampleRate * 3.8), ir = ac.createBuffer(2, n, ac.sampleRate), r = rng(7);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += ((r() * 2 - 1) - y) * (0.75 - 0.6 * k); d[i] = y * (1 - k) ** 2.6 * Math.min(1, i / 400); } }
  rev.buffer = ir; low.type = 'lowpass'; low.frequency.value = 900; low.Q.value = 0.4;
  out.gain.value = 0; out.gain.setTargetAtTime(0.62, ac.currentTime, 1.2);
  low.connect(out); low.connect(wet); wet.gain.value = 0.75; wet.connect(rev).connect(out); out.connect(st.out);
  const bell = ac.createGain(); bell.gain.value = 0.5; bell.connect(out); bell.connect(wet);
  let s = null, beat = 0, next = ac.currentTime + 0.15; const heard = [];

  const tone = (f, at, len, gain, type, to, attack, pan = 0) => {
    const o = ac.createOscillator(), a = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.value = f; p.pan.value = pan;
    a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(gain, at + attack); a.gain.setTargetAtTime(0, at + attack, len / 4);
    o.connect(a).connect(p).connect(to); o.start(at); o.stop(at + attack + len * 1.4); return o;
  };
  const strike = (f, at, gain, pan) => {                 // a struck bar: a sine whose brightness dies before it does
    const m = ac.createOscillator(), d = ac.createGain(), o = tone(f, at, 2.6, gain, 'sine', bell, 0.004, pan);
    m.frequency.value = f * 3; d.gain.setValueAtTime(f * 1.3, at); d.gain.setTargetAtTime(0, at, 0.09); m.connect(d).connect(o.frequency); m.start(at); m.stop(at + 1);
  };
  return {
    set(g) { s = score(g); },
    room(v) { low.frequency.setTargetAtTime(320 + 2400 * Math.min(1, v * 3), ac.currentTime, 0.5); },
    touch() { if (s) { const d = s.chord(beat)[beat & 3] + 10; strike(s.pitch(d), ac.currentTime + 0.01, 0.2, 0); } },
    /** Writes the next beats; returns those that have just sounded, so that the picture can answer them. */
    step() {
      if (!s) return [];
      const len = 60 / s.bpm / 2; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.25) {
        const b = beat, swell = 0.5 - 0.5 * Math.cos(b * 2 * Math.PI / 256), ch = s.chord(b);
        if (b % 32 === 0) ch.forEach((d, i) => { const f = s.pitch(d + 5); tone(f * 0.998, next, len * 34, 0.05, 'sawtooth', low, len * 7, -0.6 + 0.4 * i); tone(f * 1.002, next, len * 34, 0.05, 'sawtooth', low, len * 7, 0.6 - 0.4 * i); });
        if (b % 32 === 0) tone(s.pitch(ch[0]), next, len * 30, 0.24, 'sine', out, len * 2);
        if (b % 8 === 0) { const o = tone(74, next, 0.7, 0.34, 'sine', out, 0.006); o.frequency.setTargetAtTime(38, next, 0.06); heard.push({ at: next, kind: 'heart' }); }
        const play = b % 4 === 0 || (swell > 0.25 && b % 2 === 0) || swell > 0.62;
        if (play && (b & 7) !== 7) { const d = s.degree(b) + ch[0] % 5 + 10; strike(s.pitch(d), next, b % 4 ? 0.055 : 0.11, Math.sin(b * 1.7) * 0.6); }
        heard.push({ at: next, kind: 'step', b });
        beat++; next += len;
      }
      const now = ac.currentTime, done = heard.filter(h => h.at <= now); if (done.length) heard.splice(0, done.length); return done;
    },
  };
}
