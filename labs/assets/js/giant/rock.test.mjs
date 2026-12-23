// node labs/assets/js/giant/rock.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { giantOf } from './giant.js';
import { OURS, rockOf, rockBead, seaLevel, GROUNDS } from './rock.js';
import { shaded, acidDew, acidCover } from './law.js';
globalThis.fetch = async () => new Response(readFileSync(new URL('../../data/exomania/pscomppars-snapshot.json', import.meta.url)));
const { loadSnapshot } = await import('../exoplanet/catalog.js');
const { list } = await loadSnapshot(), row = n => list.find(p => p.name === n);
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };

test('the shown worlds have the ground the page says', () => {
  for (const [n, look] of [['LHS 1140 b', 'temperate'], ['K2-141 b', 'molten'], ['LHS 3844 b', 'airless'], ['HD 219134 c', 'desert'], ['Kepler-186 f', 'ice'], ['TOI-700 d', 'temperate'], ['55 Cnc e', 'molten'], ['Kepler-10 b', 'molten'], ['TRAPPIST-1 e', 'airless'], ['GJ 367 b', 'molten'], ['TOI-2095 c', 'shrouded'], ['K2-316 c', 'shrouded'], ['HD 260655 c', 'shrouded']]) assert.equal(rockOf(row(n)).look, look, n);
});
test('only a wet world has a sea, only cratered ones are bare, only a molten one glows', () => {
  assert(rockOf(row('LHS 1140 b')).share > 0.5); const b = rockOf(row('LHS 3844 b')); assert(b.share === 0 && b.cratered === 1 && b.cloud === 0 && b.tau === 0); assert(rockOf(row('K2-141 b')).glow[0] > 0.3 && b.glow[0] < 0.01);
});
test('Mercury is bare, Earth is wet with seven tenths of sea, a giant is refused', () => {
  assert.equal(rockOf(OURS.Mercury).look, 'airless'); const e = rockOf(OURS.Earth); assert(e && e.look === 'temperate' && e.share === 0.71); assert.equal(rockOf(row('WASP-121 b')), null);
});
test('the sea level leaves the share asked for under water, weighing each texel by its sky', () => {
  const n = 32, faces = Array.from({ length: 6 }, (_, f) => { const a = new Float32Array(n * n * 4); for (let i = 0; i < n * n; i++) a[i * 4] = f + i / (n * n); return a; });
  assert(Math.abs(seaLevel(faces, n, 0.5) - 3) < 0.02, String(seaLevel(faces, n, 0.5))); assert(Math.abs(seaLevel(faces, n, 1 / 6) - 1) < 0.02);
});
test('every world of the catalogue is a giant or a rock, and every ground has finite numbers', () => {
  const n = {}; let none = 0;
  for (const p of list) {
    const w = rockOf(p); if (!w) { if (!giantOf(p)) none++; continue; } assert(!giantOf(p), p.name); n[w.look] = (n[w.look] || 0) + 1;
    for (const v of [w.exposure, w.stops, w.R, w.Teq, w.H, w.tau, w.ice, w.cratered, w.starAngle, ...w.light, ...w.colA, ...w.colB, ...w.colC, ...w.glow, ...w.from, ...w.young.flat(), ...w.table]) assert(Number.isFinite(v), `${p.name} ${v}`);
    assert(w.exposure >= 0.05 && w.exposure <= 60);
  }
  assert.deepEqual(Object.keys(n).sort(), Object.keys(GROUNDS).sort()); assert.equal(none, 0); console.log('  ', n);
});
test('the small globe is opaque inside its disc and empty outside', () => { const b = rockBead(rockOf(row('K2-141 b')), 58, 20); assert.equal(b[(29 * 58 + 29) * 4 + 3], 255); assert.equal(b[3], 0); });
test('the acid rule gives Venus its cloud base, its temperature and its whole deck', () => {
  const T = 278.6 / 0.723 ** 0.5; assert(Math.abs(acidDew(1.3) - 360) < 6, String(acidDew(1.3))); assert(Math.abs(shaded(T, 0.76) - 229) < 4); assert.equal(acidCover(T), 1); assert.equal(rockOf(OURS.Venus).cloud, 1);
});
test('hotter worlds hold less acid cloud, down to none', () => {
  let last = 1; for (let T = 250; T < 700; T += 10) { const c = acidCover(T); assert(c <= last && c >= 0); last = c; } assert.equal(last, 0);
  const n = [0, 0, 0]; for (const p of list) { const w = rockOf(p); if (w && w.deck) n[w.cloud >= 1 ? 0 : w.cloud > 0 ? 1 : 2]++; } console.log('   whole, broken, no deck:', n); [50, 167, 121].forEach((x, i) => assert(Math.abs(n[i] - x) <= 2, String(n)));   // the counts of the science note, found by its own script
});
console.log(`${ok} of 8 pass`);
