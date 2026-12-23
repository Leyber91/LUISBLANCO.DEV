// node labs/assets/js/giant/rock.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { giantOf } from './giant.js';
import { OURS, rockOf, rockBead, seaLevel, cloudTable, GROUNDS } from './rock.js';
globalThis.fetch = async () => new Response(readFileSync(new URL('../../data/exomania/pscomppars-snapshot.json', import.meta.url)));
const { loadSnapshot } = await import('../exoplanet/catalog.js');
const { list } = await loadSnapshot(), row = n => list.find(p => p.name === n);
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };

test('the shown worlds have the ground the page says', () => {
  for (const [n, look] of [['LHS 1140 b', 'temperate'], ['K2-141 b', 'molten'], ['LHS 3844 b', 'airless'], ['HD 219134 c', 'desert'], ['Kepler-186 f', 'ice'], ['TOI-700 d', 'temperate'], ['55 Cnc e', 'molten'], ['Kepler-10 b', 'molten'], ['TRAPPIST-1 e', 'airless'], ['GJ 367 b', 'molten']]) assert.equal(rockOf(row(n)).look, look, n);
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
test('every world of the catalogue is a giant, a ground, or wrapped in cloud, and every ground has finite numbers', () => {
  const n = {}; let none = 0;
  for (const p of list) {
    const w = rockOf(p); if (!w) { if (!giantOf(p)) none++; continue; } assert(!giantOf(p), p.name); n[w.look] = (n[w.look] || 0) + 1;
    for (const v of [w.exposure, w.stops, w.R, w.Teq, w.H, w.tau, w.ice, w.cratered, w.starAngle, ...w.light, ...w.colA, ...w.colB, ...w.colC, ...w.glow, ...w.from, ...w.young.flat(), ...cloudTable(w)]) assert(Number.isFinite(v), `${p.name} ${v}`);
    assert(w.exposure >= 0.05 && w.exposure <= 60);
  }
  assert.deepEqual(Object.keys(n).sort(), Object.keys(GROUNDS).sort()); console.log('  ', n, 'wrapped in cloud', none);
});
test('the small globe is opaque inside its disc and empty outside', () => { const b = rockBead(rockOf(row('K2-141 b')), 58, 20); assert.equal(b[(29 * 58 + 29) * 4 + 3], 255); assert.equal(b[3], 0); });
console.log(`${ok} of 6 pass`);
