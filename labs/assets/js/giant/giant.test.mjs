// node labs/assets/js/giant/giant.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JUPITER, WIDTH, jetCount, giantOf, glowAt, hurry } from './giant.js';
globalThis.fetch = async () => new Response(readFileSync(new URL('../../data/exomania/pscomppars-snapshot.json', import.meta.url)));
const { loadSnapshot } = await import('../exoplanet/catalog.js');
const { list } = await loadSnapshot(), row = n => list.find(p => p.name === n);
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };
const j = giantOf(JUPITER), hot = giantOf(row('WASP-121 b')), haze = giantOf(row('GJ 1214 b'));

test('Jupiter has 16 to 25 jets for winds of 100 to 40 m/s, and a slow world has one', () => {
  const n = wind => jetCount({ hours: 9.925, radiusEarth: 11.209, wind });
  assert(n(100) > 15 && n(100) < 17.5 && n(40) > 24 && n(40) < 26.5, `${n(100)} ${n(40)}`);
  assert.equal(jetCount({ hours: 24 * 30, radiusEarth: 3, wind: 1000 }), 1);
});
test('the three worlds open as they should: from the side, on the glowing face, with the star nearly behind', () => {
  assert(j.view.yaw > 1.1 && j.view.yaw < 1.5); assert(hot.view.yaw < 1.2 && hot.glow[0] > 0.15, String(hot.glow)); assert(haze.view.yaw > 2 && haze.haze > 0.5, String(haze.haze));
});
test('a far, self-lit world and a stretched orbit are not called locked; a close one is', () => {
  const b = giantOf(row('bet Pic b')), e = giantOf(row('HD 80606 b')); assert(b.own && !b.locked && b.glow[0] > 5 * b.light[0] * b.colA[0], `${b.glow} ${b.light}`); assert(e.swings && !e.locked); assert(hot.locked && !hot.own && !hot.swings);
});
test('a world with a surface is refused', () => assert.equal(giantOf(row('TRAPPIST-1 e')), null));
test('the same name gives the same world', () => assert.deepEqual(giantOf(row('WASP-121 b')).table, hot.table));
test('the hottest point glows at 1, and red outlasts blue as it cools', () => {
  for (const v of glowAt(2800, 2800)) assert(Math.abs(v - 1) < 1e-9); const g = glowAt(1800, 2800); assert(g[0] > g[1] && g[1] > g[2] && g[0] < 0.1, String(g));
});
test('every giant of the catalogue has finite bands, winds that die at the poles, colours inside 0 and 1, and an exposure', () => {
  let n = 0; const steps = [];
  for (const p of list) {
    const w = giantOf(p); if (!w) continue; n++;
    if (n % 9 === 0) for (let i = 0; i < WIDTH * 8; i++) assert(Number.isFinite(w.table[i]), p.name);
    for (let i = 0; i < WIDTH; i += 37) for (let c = 0; c < 4; c++) assert(w.table[i * 4 + c] >= 0 && w.table[i * 4 + c] <= 1, p.name);
    assert(Math.abs(w.table[WIDTH * 4]) < 0.004 && Math.abs(w.table[WIDTH * 8 - 4]) < 0.004, p.name);
    assert(w.storms.length <= 12 && w.exposure > 0 && w.exposure <= 40 && Number.isFinite(w.stops) && Number.isFinite(hurry(w, 0.6)) && w.flat < 0.12, p.name); steps.push(w.stops);
  }
  steps.sort((a, b) => a - b); console.log(`   ${n} giants; stops from ${steps[0].toFixed(1)} to ${steps.at(-1).toFixed(1)}, middle ${steps[n >> 1].toFixed(1)}`);
  assert(n > 4000);
});
for (const w of [j, hot, haze]) console.log(`   ${w.name}: jets ${w.jets.toFixed(1)}, contrast ${w.contrast.toFixed(2)}, haze ${w.haze.toFixed(2)}, glow ${w.glow.map(x => x.toFixed(2))}, hottest ${Math.round(w.hottest)} K, stops ${w.stops.toFixed(1)}, star ${(w.starAngle * 57.3).toFixed(1)} deg, winds x${Math.round(hurry(w, 0.6))}`);
console.log(`${ok} of 7 pass`);
