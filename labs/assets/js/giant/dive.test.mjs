// node labs/assets/js/giant/dive.test.mjs : the fall into Jupiter against what the Galileo probe measured
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { airAt, shipAt, fall, readings, barAt, bands, where, way, flash, thunder, easing, FINE, SLOW, STROKES, TOP, END, PUSH, SECONDS, DECKS } from './dive.js';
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
test('gone in before the world is drawn, the first picture steps aside', () => assert.match(readFileSync(new URL('../../css/giant.css', import.meta.url), 'utf8'), /^\.inside #still \{ opacity: 0; \}/m));
test('the rail starts at 0 dB', () => assert(Math.abs(shipAt(TOP).loud) < 1e-9));
test('the fall starts and ends where it says, never goes back up, and keeps to the speed of the ship', () => {
  const f = fall(), dt = 0.25; near(f.at(0).p, TOP, 1e-9); near(f.at(SECONDS).p, END, 1e-9); near(f.at(-5).p, TOP, 1e-9); near(f.at(SECONDS + 5).p, END, 1e-9);
  for (let t = dt; t <= SECONDS; t += dt) { const a = f.at(t - dt), b = f.at(t); assert(b.p > a.p); near((b.depth - a.depth) / (dt * f.faster), (a.speed + b.speed) / 2, 0.01, `at ${t} s`); }
  assert(f.whole / 60 > 7 && f.whole / 60 < 8, `${f.whole / 60} minutes`); near(f.faster, f.whole / SECONDS, 1e-12);
});
test('every cloud lies inside the fall, in order', () => { DECKS.reduce((p, d) => { assert(d.p > p && d.p < END); return d.p; }, TOP); });
test('the end is as warm as a room', () => { const T = airAt(END).T - 273.15; assert(T > 12 && T < 24, `${T}`); assert.match(readings(shipAt(END)).join(' | '), /^6\.5 times .* \| 1\d °C outside \| sound moves at 1,200 m\/s$/); });
test('a height gives back its pressure', () => { for (const p of [0.45, 1, 3, 6.5, 22]) near(barAt(-airAt(p).depth / 1000), p, 1e-9); });
test('the clouds do not overlap, and the words name the one the ship is in', () => {
  bands.forEach(([a, b], i) => { assert(a < b && (!i || a > bands[i - 1][1])); assert.equal(b, DECKS[i].p); });
  const say = [[0.5, /^Over the first cloud/], [0.55, /^Over the first/], [0.57, /^In the ammonia/], [0.69, /^In the ammonia/], [0.7, /under the first/], [bands[1][0] - 0.01, /under the first/], [bands[1][0], /hydrosulphide/], [1.99, /hydrosulphide/], [2, /under the second/], [bands[2][0], /^Over water/], [4.99, /^Over water/], [5, /^Under the last/], [6.47, /^Under the last/], [6.49, /^As warm as a room/], [6.5, /^As warm as a room/]];
  for (const [p, r] of say) assert.match(where(p), r, String(p));
});
test('the way down has no jump, and the ship never steers faster than 4 km a second', () => { for (let t = 0.05; t <= SECONDS; t += 0.05) { const a = way(t - 0.05), b = way(t); assert(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05 < 4, `${t} s`); } assert.deepEqual(way(0), [750, 523.8]); assert.deepEqual(way(SECONDS), [744, 631]); assert.deepEqual(way(35), [747, 585.3]); assert.deepEqual(way(-9), way(0)); assert.deepEqual(way(999), way(SECONDS)); });
test('lightning strikes in the water cloud and under it, softly: never two at once, three seconds apart at least', () => {
  const f = fall(), hi = -airAt(bands[2][0]).depth / 1000, lo = -airAt(DECKS[2].p).depth / 1000;
  STROKES.forEach(([t, , y], i) => { assert(y > lo && y < hi, 'inside the cloud'); assert(f.at(t).p > bands[2][0]); assert(!i || t - STROKES[i - 1][0] > 3); assert.equal(flash(t - 0.001)[3], 0); assert(flash(t + 0.05)[3] > 9); assert(flash(t + 1.19)[3] < 0.2); assert.equal(flash(t + 1.21)[3], 0); });
  let rises = 0, last = 0; for (let t = 0; t <= SECONDS; t += 0.01) { const k = flash(t)[3]; if (k > 1 && last <= 1) rises++; last = k; } assert.equal(rises, STROKES.length);
});
test('thunder follows its lightning by its distance over the speed of sound, and most of it is heard before the fall ends', () => { const f = fall(), h = thunder(f); h.forEach(([t, km], i) => { const s = f.at(STROKES[i][0]); near((t - STROKES[i][0]) * f.faster * s.c, km * 1000, 1e-9); assert(km > 14 && km < 40, `${km}`); assert(t - STROKES[i][0] > 1.5 && t - STROKES[i][0] < 6); }); assert(h.filter(x => x[0] < SECONDS).length >= 5); console.log('   thunder after', h.map(([t, km], i) => `${(t - STROKES[i][0]).toFixed(1)} s (${km.toFixed(0)} km)`).join(', ')); });
test('a machine that keeps up draws at the first choice, and one that cannot goes down as far as it needs and stays there', () => {
  const run = (ms, n, e = easing()) => { let r = 0; for (let i = 0; i < n; i++) r = e(ms); return [r, e]; };
  assert.equal(run(SLOW, 400)[0], 0); assert.equal(run(33.4, 400)[0], 0); assert.equal(run(SLOW + 0.5, 19)[0], 0); assert.equal(run(SLOW + 0.5, 20)[0], 1); assert.equal(run(SLOW + 0.5, 40)[0], 2);
  assert.equal(run(SLOW / FINE[1] ** 2 - 0.1, 20)[0], 1); assert.equal(run(SLOW / FINE[1] ** 2 + 0.1, 20)[0], 2);      // the time goes with the number of points
  const [low, e] = run(80, 400); assert.equal(low, FINE.length - 1); assert.equal(run(8, 400, e)[0], low);
  assert.equal(run(5000, 3)[0], 0); assert.equal(run(5000, 4)[0], 3);                  // a very slow one is not asked for twenty frames
  const f = easing(); for (let i = 0; i < 400; i++) assert.equal(f(i % 5 ? 16.7 : 120), 0);      // single hitches do not count
  const g = easing(); for (let i = 0; i < 400; i++) assert.equal(g(i % 50 === 9 ? 3.6e6 : 16.7), 0);      // neither does a page that slept
  for (let i = 1; i < FINE.length; i++) assert(FINE[i] < FINE[i - 1]);
});
test('the page quotes the numbers the code gives', () => { const src = readFileSync(new URL('./main.js', import.meta.url), 'utf8'), a = airAt(22); assert(src.includes(`it gives ${Math.round(a.T)} K and ${Math.round(a.depth / 1000)} km`), `${a.T} ${a.depth}`); assert.equal(Math.round(fall().faster), 6); });
const f = fall(); console.log('   real minutes', (f.whole / 60).toFixed(1), 'times faster', f.faster.toFixed(1), '\n  ', [0, 10, 20, 35, 50, 70].map(t => { const s = f.at(t); return `${t}s ${s.p.toFixed(2)}bar ${s.T.toFixed(0)}K ${s.rail.toFixed(0)}/${s.hollow.toFixed(0)}Hz`; }).join('\n   ')); console.log(`${ok} pass`);
