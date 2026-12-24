// node labs/assets/js/giant/dive.test.mjs : the fall into Jupiter against what the Galileo probe measured
import assert from 'node:assert/strict';
import { airAt, shipAt, fall, readings, TOP, END, PUSH, SECONDS, DECKS } from './dive.js';
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); }, near = (a, b, share, what = '') => assert(Math.abs(a / b - 1) <= share, `${what} ${a} is not ${b} within ${share * 100}%`);
test('at 22 bar it is as hot and as deep as the probe found: 429 K, 133 km, within 5%', () => { const a = airAt(22); near(a.T, 429, 0.05, 'T'); near(a.depth / 1000, 133, 0.05, 'depth'); });
test('the air at 1 bar is where depth starts, and it is colder and higher above', () => { assert.equal(airAt(1).depth, 0); assert(airAt(0.5).depth < 0 && airAt(0.5).T < 166); });
test('the depth is the weight of the air above it: dp = rho g dz, within 0.1%', () => { for (let p = 0.4; p < 23; p *= 1.2) { const a = airAt(p * 0.999), b = airAt(p * 1.001); near((b.p - a.p) * 1e5, airAt(p).rho * 23.1 * (b.depth - a.depth), 1e-3, `at ${p} bar`); } });
test('the wind keeps one push all the way down', () => { for (let p = TOP; p <= END; p += 0.25) { const s = shipAt(p); near(0.5 * s.rho * s.speed ** 2, PUSH, 1e-9); } });
test('one note falls while the other climbs, and they cross once, near 1.1 bar and 470 Hz', () => {
  let cross = 0, at = 0, last = shipAt(TOP); assert(last.rail > last.hollow);
  for (let p = TOP + 0.01; p <= END; p += 0.01) { const s = shipAt(p); assert(s.rail < last.rail && s.hollow > last.hollow && s.loud < last.loud); if ((s.rail > s.hollow) !== (last.rail > last.hollow)) { cross++; at = s; } last = s; }
  assert.equal(cross, 1); near(at.p, 1.1, 0.05); near(at.rail, 470, 0.02);
});
test('the rail starts at 0 dB', () => assert(Math.abs(shipAt(TOP).loud) < 1e-9));
test('the fall starts and ends where it says, never goes back up, and keeps to the speed of the ship', () => {
  const f = fall(), dt = 0.25; near(f.at(0).p, TOP, 1e-9); near(f.at(SECONDS).p, END, 1e-9); near(f.at(-5).p, TOP, 1e-9); near(f.at(SECONDS + 5).p, END, 1e-9);
  for (let t = dt; t <= SECONDS; t += dt) { const a = f.at(t - dt), b = f.at(t); assert(b.p > a.p); near((b.depth - a.depth) / (dt * f.faster), (a.speed + b.speed) / 2, 0.01, `at ${t} s`); }
  assert(f.whole / 60 > 7 && f.whole / 60 < 8, `${f.whole / 60} minutes`); near(f.faster, f.whole / SECONDS, 1e-12);
});
test('every cloud lies inside the fall, in order', () => { DECKS.reduce((p, d) => { assert(d.p > p && d.p < END); return d.p; }, TOP); });
test('the end is as warm as a room', () => { const T = airAt(END).T - 273.15; assert(T > 12 && T < 24, `${T}`); assert.match(readings(shipAt(END)).join(' | '), /^6\.5 times .* \| 1\d °C outside \| sound moves at 1,200 m\/s$/); });
const f = fall(); console.log('   real minutes', (f.whole / 60).toFixed(1), 'times faster', f.faster.toFixed(1), '\n  ', [0, 10, 20, 35, 50, 70].map(t => { const s = f.at(t); return `${t}s ${s.p.toFixed(2)}bar ${s.T.toFixed(0)}K ${s.rail.toFixed(0)}/${s.hollow.toFixed(0)}Hz`; }).join('\n   ')); console.log(`${ok} pass`);
