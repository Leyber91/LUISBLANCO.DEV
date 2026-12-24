// What the fall sounds like. Every pitch and level comes from dive.js, so the ear and the instruments cannot disagree.
// Computed: the note of each rail, the note of the hollow, how their loudness changes. Invented: the ship, its sizes, its hum and its groans.
import { RAIL, HOLLOW, TOP, END, thunder } from './dive.js';
export const RAILS = Object.freeze([[RAIL / 2, 0.45], [RAIL, 1], [RAIL * 2, 0.6]]);   // width in metres, and share of the sound
export const HULL = 4;                                    // metres, the length that sets how low the hull rumbles
export const FLOOR = 0, REST = 0.12, CEILING = 0.25;      // how loud it may be: it starts at the floor, rises to rest, and the slider stops at the ceiling
const SQUEEZE = 5, dB = x => 10 ** (x / 20);              // true loudness runs over more than an ear should be given, so a fifth of the change is played

/** The voices for a ship (dive.js's shipAt), with `in` from 0 to 1 while it enters the air. Frequencies in Hz, levels from 0 to 1. */
export function voices(s, into = 1) {
  const wind = into * into, k = dB(s.loud / SQUEEZE), low = 2 * s.speed / HULL;
  return {
    hum: { f: 54, level: 0.10 },
    rumble: { f: low, level: 0.55 * wind, body: { f: low * 2.5, level: 0.22 * wind } },    // a small speaker plays nothing so low, so its second voice carries it
    rails: RAILS.map(([width, share]) => ({ f: s.rail * RAIL / width, level: 0.42 * share * k * wind })),
    hollow: { f: s.hollow, level: 0.40 * wind },
    groans: 0.02 + 0.16 * Math.max(0, s.p - TOP) / (END - TOP),                            // a second: the weight outside is heard as a hull that complains more often
  };
}

/** Says when a groan is due, from a rate that changes on the way: each step adds to the strain, and at a random amount of it the hull gives. */
export function strain(random = Math.random) { let held = 0, gives = -Math.log(1 - random()); return (rate, dt) => { held += rate * dt; if (held < gives) return false; held = 0; gives = -Math.log(1 - random()); return true; }; }

/** The graph, for a page's stage: build it once, inside the click that asks for sound. Call set() with each ship, and level() from the slider. */
export function build(ctx, out) {
  const len = ctx.sampleRate * 4, noise = ctx.createBuffer(2, len, ctx.sampleRate); let seed = 7;
  for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); for (let i = 0; i < len; i++) { seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6D2B79F5 | 0; d[i] = ((seed ^ (seed >>> 13)) >>> 0) / 2147483648 - 1; } }
  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.start();
  const main = ctx.createGain(); main.gain.value = FLOOR; main.connect(out);
  const band = (type, q, trim) => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.Q.value = q; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(main); return { set(v) { f.frequency.setTargetAtTime(v.f, ctx.currentTime, 0.2); g.gain.setTargetAtTime(v.level * trim, ctx.currentTime, 0.2); } }; };
  const rumble = band('lowpass', 0.6, 1), body = band('bandpass', 1.2, 1), hollow = band('bandpass', 22, 3), rails = RAILS.map(() => band('bandpass', 9, 2));
  const hum = ctx.createOscillator(), humG = ctx.createGain(); humG.gain.value = 0; hum.connect(humG); humG.connect(main); hum.start(); const due = strain(); let last = 0;
  function groan(v) {                                      // two beating tones that swell and die, never faster than an ear expects
    const t = ctx.currentTime, a = ctx.createOscillator(), b = ctx.createOscillator(), g = ctx.createGain(), f = 90 + 140 * Math.random(), long = 0.5 + 0.9 * Math.random();
    a.type = 'triangle'; b.type = 'triangle'; a.frequency.setValueAtTime(f, t); a.frequency.linearRampToValueAtTime(f * 0.86, t + long); b.frequency.setValueAtTime(f * 1.027, t); b.frequency.linearRampToValueAtTime(f * 0.88, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, t + long); a.connect(g); b.connect(g); g.connect(main); a.start(t); b.start(t); a.stop(t + long + 0.05); b.stop(t + long + 0.05); a.onended = () => g.disconnect();
  }
  const claps = thunder(); let heard = null;
  function clap(km) {                                      // the long low roll of a far stroke: several arrivals, each lower and later
    const t = ctx.currentTime, k = Math.min(1, 15 / km); for (const [late, f, v] of [[0, 110, 1], [0.35, 80, 0.7], [0.9, 60, 0.6], [1.7, 48, 0.4]]) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'lowpass'; b.Q.value = 0.8; b.frequency.value = f * (0.8 + 0.4 * k); g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(1.5 * v * k, t + late + 0.12); g.gain.exponentialRampToValueAtTime(0.0005, t + late + 2.6); src.connect(b); b.connect(g); g.connect(main); setTimeout(() => { src.disconnect(b); g.disconnect(); }, (late + 2.8) * 1000); }
  }
  return {
    /** The second of the fall the ship has reached: a clap whose moment lies between the last call and this one is heard. A jump along the gauge plays none. */
    at(t) { if (heard !== null && t > heard && t - heard < 0.5) for (const [when, km] of claps) if (when > heard && when <= t) clap(km); heard = t; },
    set(s, into) { const v = voices(s, into), t = ctx.currentTime; rumble.set(v.rumble); body.set(v.rumble.body); hollow.set(v.hollow); rails.forEach((r, i) => r.set(v.rails[i])); hum.frequency.value = v.hum.f; humG.gain.setTargetAtTime(v.hum.level, t, 0.3);
      if (due(v.groans * (into ?? 1), Math.min(0.5, t - last))) groan(0.16); last = t; },
    level(x) { main.gain.setTargetAtTime(Math.max(FLOOR, Math.min(CEILING, x)), ctx.currentTime, 0.7); },
    stop() { main.gain.setTargetAtTime(0, ctx.currentTime, 0.2); src.stop(ctx.currentTime + 1); hum.stop(ctx.currentTime + 1); },
  };
}
