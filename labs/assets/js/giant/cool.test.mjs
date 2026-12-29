// The same air above a cool giant and on the way down into Jupiter.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadSnapshot, provisionalMeasured } from '../exoplanet/catalog.js';
import { giantOf, JUPITER, coolLook, skyLine } from './giant.js';
import { JUPITER_AIR, airAt } from './dive.js';
import { fluidPalette, physics } from '../exoplanet/data.js';
import * as law from './law.js';

globalThis.fetch = async path => new Response(readFileSync(new URL('../../../' + path, import.meta.url)));
const { list } = await loadSnapshot();
provisionalMeasured(list);
const clear = ['K2-353 b', 'K2-295 b', 'TOI-5120 b', 'HD 220842 b'].map(n => giantOf(list.find(p => p.name === n)));
assert.equal(new Set(clear.map(w => w.colA.join())).size, 4, 'clear skies share one blue');
for (const w of clear) {
  assert.equal(Math.max(...Object.values(w.cover)), 0);
  assert.deepEqual(w.colC, w.colA, w.name + ' has no white water cloud in its vortex');
}
console.log('Four different clear skies, with no ice-white storm centres');

// Weight of the gas per unit area = pressure. Galileo found 133 km from 1 to 22 bar
// (Seiff et al. 1998, JGR). Integrate the column in the density profile of the dive.
const { g } = JUPITER_AIR;
let depth = 0;
for (let i = 0; i < 2100; i++) {
  const p = 1 + (i + 0.5) / 100;
  depth += law.gasPath(0.01, g) * airAt(1).rho / airAt(p).rho;
}
assert(Math.abs(depth - 133) < 6, String(depth));
assert(Math.abs(law.gasPath(1, g) - 26) < 0.1);
assert.equal(law.gasPath(1, 2 * g), law.gasPath(0.5, g));
console.log('Galileo profile, 1 to 22 bar, km', depth.toFixed(1));

const j = law.coolSky(110, 24.8, 0.5);
assert(j.layers.every(x => x.cloud === 'ammonia'));
assert(Math.abs(j.layers.at(-1).bar - 0.46) < 0.15);
assert(!giantOf(JUPITER).layers);
// The survey's two colour references are drawings. Only the pressure and
// temperature checks above compare with a physical atmosphere.
for (const T of [85, 115]) {
  const layer = { cloud: 'ammonia', through: [1, 1, 1] };
  const sky = coolLook([layer, layer], T), palette = fluidPalette(T);
  assert.deepEqual(sky.colA, palette.a);
  assert.deepEqual(sky.colB, palette.b);
}
const warm = law.coolSky(270, 25, 0.5);
assert.equal(warm.layers[0].cloud, 'water');
assert.equal(warm.layers.at(-1).cloud, null);
// A broken deck passes through several mixtures before all the cloud is gone.
const red = coolLook(warm.layers, 270).sky.map(rgb => rgb[0]);
assert(red[0] - red.at(-1) > 0.5);
assert(red.slice(1).every((x, i) => Math.abs(x - red[i]) < 0.25), 'abrupt water edge');
console.log('Jupiter ammonia above the deeper decks, then water with gaps on a warmer giant');

const counts = [0, 0, 0];
let giants = 0;
for (const p of list) {
  const w = giantOf(p);
  if (!w) continue;
  giants++;
  if (!w.cover) { assert(!w.layers); continue; }
  const c = Math.max(...Object.values(w.cover));
  assert.equal(skyLine(w.cover).includes('clear blue air'), w.layers.every(l => !l.cloud), w.name);
  counts[c > 0.9 ? 0 : c ? 1 : 2]++;
  assert.equal(w.layers.length, 13);
  for (const layer of w.layers) {
    assert(layer.bar > 0 && Number.isFinite(layer.bar), w.name);
    assert(!layer.cloud || w.cover[layer.cloud] > 0, w.name);
    const [red, green, blue] = layer.through;
    assert(red <= 1 && red > green && green > blue && blue >= 0, w.name);
    // The upper shell and band together must account for exactly one round trip.
    const km = law.gasPath(layer.bar, 9.81 * physics(p).gRel);
    assert(Math.abs(-Math.log(green) / 2 + w.tau - km * law.HYDROGEN[1]) < 1e-8, w.name);
  }
  assert(w.table.every(Number.isFinite), w.name);
  assert(w.colA.concat(w.colB, w.colC).every(x => x >= 0 && x <= 1), w.name);
}
console.log(giants, 'giants, covered / broken / clear', counts.join(' / '));
assert.deepEqual(counts, [612, 93, 772]);
