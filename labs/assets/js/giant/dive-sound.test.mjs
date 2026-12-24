// node labs/assets/js/giant/dive-sound.test.mjs : what is heard is what the air says
import assert from 'node:assert/strict';
import { voices, build, strain, RAILS, CEILING, FLOOR } from './dive-sound.js';
import { shipAt, fall, thunder, TOP, END, SECONDS } from './dive.js';
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); }, near = (a, b, e) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('the loud rail and the hollow are the notes of the ship', () => { for (let p = TOP; p <= END; p += 0.5) { const s = shipAt(p), v = voices(s); assert.equal(v.rails[1].f, s.rail); assert.equal(v.hollow.f, s.hollow); near(v.rails[0].f, 2 * s.rail, 1e-9); near(v.rails[2].f, s.rail / 2, 1e-9); } });
test('before the air there is only the ship', () => { const v = voices(shipAt(TOP), 0); assert(v.hum.level > 0); for (const x of [v.rumble, v.rumble.body, v.hollow, ...v.rails]) assert.equal(x.level, 0); });
test('going down, the rails fall and fade while the hollow climbs and the groans come oftener', () => { const f = fall(); let a = voices(f.at(0)); for (let t = 1; t <= SECONDS; t++) { const b = voices(f.at(t)); assert(b.rails[1].f < a.rails[1].f && b.rails[1].level < a.rails[1].level && b.hollow.f > a.hollow.f && b.rumble.f < a.rumble.f && b.groans > a.groans); a = b; } });
test('a fifth of the true change in loudness is played', () => { const s = shipAt(END), v = voices(s), o = voices(shipAt(TOP)); near(20 * Math.log10(v.rails[1].level / o.rails[1].level), s.loud / 5, 1e-9); });
test('over many falls the groans come as often as the weight outside says, and most of them in the second half', () => {
  const f = fall(), dt = 0.1, runs = 600; let x = 1, all = 0, late = 0, want = 0; const random = () => { x = Math.imul(x, 1103515245) + 12345 & 0x7fffffff; return x / 0x80000000; };
  for (let t = 0; t < SECONDS; t += dt) want += voices(f.at(t)).groans * dt;
  for (let r = 0; r < runs; r++) { const due = strain(random); for (let t = 0; t < SECONDS; t += dt) if (due(voices(f.at(t)).groans, dt)) { all++; if (t > SECONDS / 2) late++; } }
  near(all / runs, want, 0.35); assert(late / all > 0.6, `${late / all}`); console.log('   groans a fall', (all / runs).toFixed(1), 'expected', want.toFixed(1));
});
test('the graph starts silent, never passes its ceiling, and asks for the voices it is given', () => {
  const asked = [], param = (v = 0) => ({ value: v, setTargetAtTime(x) { this.value = x; asked.push(x); }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }), gains = [], bands = [];
  const node = x => ({ connect() {}, disconnect() {}, start() {}, stop() {}, ...x }), ctx = { sampleRate: 100, currentTime: 0, createBuffer: (c, n) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: i => d[i], d }; }, createBufferSource: () => node({}), createGain: () => { const g = node({ gain: param() }); gains.push(g); return g; }, createBiquadFilter: () => { const f = node({ frequency: param(), Q: param() }); bands.push(f); return f; }, createOscillator: () => node({ frequency: param() }) };
  const g = build(ctx, {}); assert.equal(gains[0].gain.value, FLOOR); g.level(9); assert.equal(gains[0].gain.value, CEILING); g.level(-1); assert.equal(gains[0].gain.value, FLOOR);
  const s = shipAt(2), v = voices(s); g.set(s, 1); assert(bands.some(b => b.frequency.value === v.hollow.f)); for (const r of v.rails) assert(bands.some(b => b.frequency.value === r.f)); assert.equal(bands.length, 3 + RAILS.length); const n = bands.length, [when] = thunder()[0]; g.at(when - 9); g.at(when + 0.1); assert.equal(bands.length, n, 'a jump plays no clap'); g.at(when - 0.1); assert.equal(bands.length, n); g.at(when + 0.1); assert.equal(bands.length, n + 4); g.at(when + 0.2); assert.equal(bands.length, n + 4, 'once'); assert(asked.every(Number.isFinite)); g.stop();
});
console.log(`${ok} pass`);
