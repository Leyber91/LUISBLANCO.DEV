// A seed is one whole number. It becomes a genome: the few numbers that the folding rule, the light, the colour and the
// music all read. Same seed, same world. Children are the parent's genes moved a little, by a seed of their own.

import { mulberry32 as rng } from '../kit/rng.js';

// name: [low, high, how far a child may move as a share of the range]
export const GENES = {
  s: [1.02, 1.42, 0.22],        // strength of the inversion: how hard each fold blows its middle outward
  cx: [0.88, 1.12, 0.25], cy: [0.88, 1.12, 0.25], cz: [0.88, 1.12, 0.25],   // half the size of the mirror room
  jx: [-0.16, 0.16, 0.3], jy: [-0.16, 0.16, 0.3], jz: [-0.16, 0.16, 0.3],   // where the inversion sits in the room
  ax: [-0.3, 0.3, 0.25], ay: [-0.3, 0.3, 0.25], az: [-0.3, 0.3, 0.25],      // the turn between two folds, in radians
  w: [0, 1, 0.3],               // what is left at the end of the folding: sheets (0) or threads (1)
  film: [0, 1, 0.3],            // thickness of the film on the surface, which gives its colour
  warm: [0, 1, 0.3],            // the stone under the film: slate or clay
  hue: [0, 1, 0.12],              // the cold light behind the traveller
  root: [0, 1, 0.12], mode: [0, 1, 0.2], pace: [0, 1, 0.2],
};
export const NAMES = Object.keys(GENES);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function genome(seed) {
  const r = rng(seed), g = { seed: seed >>> 0 };
  for (const k of NAMES) { const [a, b] = GENES[k]; g[k] = a + (b - a) * r(); }
  return g;
}
export function child(parent, seed, reach = 1) {
  const r = rng(seed), g = { seed: seed >>> 0 };
  for (const k of NAMES) {
    const [a, b, m] = GENES[k], step = (r() + r() - 1) * 2 * m * (b - a) * reach;
    let v = parent[k] + step;
    if (v < a) v = 2 * a - v; if (v > b) v = 2 * b - v;      // a gene that would leave its range is turned back
    g[k] = clamp(v, a, b);
  }
  return g;
}
export function mix(a, b, t) {
  const g = { seed: t < 0.5 ? a.seed : b.seed };
  for (const k of NAMES) g[k] = a[k] + (b[k] - a[k]) * t;
  return g;
}
/** The address keeps the first seed and the seeds of every chosen child: the whole family line, nothing else. */
export const lineOf = seeds => seeds.map(s => (s >>> 0).toString(36)).join('.');
export function fromLine(text) {
  const seeds = String(text || '').split('.').slice(0, 64).map(x => parseInt(x, 36)).filter(Number.isFinite).map(x => x >>> 0);
  if (!seeds.length) return null;
  let g = genome(seeds[0]);
  for (const s of seeds.slice(1)) g = child(g, s);
  return { seeds, g };
}

/** Genes set by hand travel as two letters each, one part in 1,295 of the range. */
export const packed = g => NAMES.map(k => { const [a, b] = GENES[k]; return Math.round((g[k] - a) / (b - a) * 1295).toString(36).padStart(2, '0'); }).join('');
export function unpacked(text) {
  if (!new RegExp(`^[0-9a-z]{${NAMES.length * 2}}$`).test(text || '')) return null;
  const g = { seed: 0 };
  NAMES.forEach((k, i) => { const [a, b] = GENES[k]; g[k] = a + (b - a) * parseInt(text.slice(2 * i, 2 * i + 2), 36) / 1295; });
  return g;
}

/** Every world has a name, made from its number: the last seed gives the name, and the generation follows it. */
const ON = ['v', 'l', 'm', 'n', 'r', 's', 't', 'k', 'd', 'th', 'or', 'el', 'br', 'sh', 'c', 'y'], VO = ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'o'], EN = ['n', 'r', 's', 'l', 'th', 'm', '', ''];
export function nameOf(seeds) {
  const r = rng(seeds[seeds.length - 1] ^ 0x2f6e2b1), one = a => a[Math.floor(r() * a.length)], n = 2 + Math.floor(r() * 2); let w = '';
  for (let i = 0; i < n; i++) w += one(ON) + one(VO);
  w += one(EN); return w[0].toUpperCase() + w.slice(1) + (seeds.length > 1 ? ' ' + seeds.length : '');
}
