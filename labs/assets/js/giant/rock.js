// A world with a surface, from its numbers: which ground it has, its sea, its clouds, its heat and its light.
// The look, the air and the colours come from the survey's own rules (../exoplanet/data.js). The map is invented.
import { mulberry32, fnv1a, streamSeed } from '../kit/rng.js';
import { toParams, physics, starColor } from '../exoplanet/data.js';
import { WIDTH, COMMON } from './giant.js';
import { acidCover, rockVeil, MEASURED, MELT } from './law.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, D = Math.PI / 180;
const luma = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const sun = (name, R, M, a, P, Teq) => Object.freeze({ name, pl_name: name, hostname: 'the Sun', pl_rade: R, pl_masse: M, pl_eqt: Teq, pl_orbper: P, pl_orbsmax: a, st_teff: 5772, st_rad: 1, st_mass: 1, R, M, Teq, P, a, Teff: 5772, Rs: 1, Ms: 1, logL: 0, S: 1 / (a * a), Mprov: 'Mass', lim: {}, refs: {}, solar: true });
/** The Sun's own rocks, as the catalogue would hold them. */
export const OURS = { Mercury: sun('Mercury', 0.383, 0.0553, 0.387, 87.97, 440), Venus: sun('Venus', 0.949, 0.815, 0.723, 224.7, 227), Earth: sun('Earth', 1, 1, 1, 365.25, 255), Mars: sun('Mars', 0.532, 0.107, 1.524, 687, 210) };

export const GROUNDS = { temperate: 0, ice: 2, molten: 3, airless: 4, desert: 5, shrouded: 6 };

/** Clouds by latitude: a wet belt at the equator, clear air near 25 degrees, storm tracks near 50. Same layout as the giants' table. */
export function cloudTable(w) {
  const t = new Float32Array(WIDTH * 8), g = (l, m, s) => Math.exp(-(((l - m) / s) ** 2));
  for (let i = 0; i < WIDTH; i++) {
    const s = clamp((i + 0.5) / WIDTH * 2 - 1, -0.99999, 0.99999), l = Math.asin(s) / D, a = Math.abs(l), j = WIDTH * 4 + i * 4, c = Math.cos(l * D);
    t[i * 4 + 3] = clamp(w.locked ? 0.5 : 0.36 + 0.34 * g(l, 5, 8) - 0.16 * g(a, 24, 10) + 0.30 * g(a, 54, 15), 0, 1);
    t[j] = w.pace * c ** 0.5 * (w.locked ? g(l, 0, 38) : 0.95 * g(a, 43, 14) - 0.5 * g(a, 12, 11) - 0.2 * g(a, 72, 9));
    t[j + 1] = w.stir * (0.6 + 0.6 * g(a, 46, 20)); t[j + 2] = 0;
  }
  return t;
}

/** Thick air that turns faster than the ground: one wind from pole to pole, 100 m/s below 50 degrees and still at the poles, as on Venus. Row 0, last: how dark the deck is. */
export function deckTable(w) {
  const t = new Float32Array(WIDTH * 8), g = (l, m, s) => Math.exp(-(((l - m) / s) ** 2));
  for (let i = 0; i < WIDTH; i++) {
    const l = Math.asin(clamp((i + 0.5) / WIDTH * 2 - 1, -0.99999, 0.99999)) / D, a = Math.abs(l), j = WIDTH * 4 + i * 4;
    t[i * 4 + 3] = clamp(0.30 + 0.34 * g(a, 14, 17) - 0.26 * g(a, 60, 11) + 0.45 * g(a, 90, 13), 0, 1);
    t[j] = w.pace * (a < 50 ? 1 : Math.cos((a - 50) / 40 * Math.PI / 2)); t[j + 1] = w.stir * (0.55 + 0.5 * g(a, 20, 18) + 0.5 * g(a, 62, 12)); t[j + 2] = 0;
  }
  return t;
}

const LINE = {
  airless: 'Bare rock. Nothing softens its shadows.', molten: 'Rock hot enough to melt.', ice: 'Frozen over.', desert: 'Thin air over dry ground.', temperate: 'Warm enough for a sea.',
};
/** Null for a world without a surface to see. opts.air: 'none', 'thin' or 'thick', where the survey's rules allow it. */
export function rockOf(p, opts = {}) {
  const seen = MEASURED[p.pl_name] || {}; if (seen.air && !opts.air) opts = { ...opts, air: seen.air };
  const q = toParams(p, opts), ph = physics(p, opts); if (!(q.look in GROUNDS)) return null;
  const seed = fnv1a(p.pl_name), r = mulberry32(streamSeed(seed, 'ground')), look = q.look, earth = p.pl_name === 'Earth', swings = p.ecc > 0.3, locked = !!q.locked && !swings;
  const cloudy = q.cloud > 0.1, tau = luma(q.tauR) + 0.35 * q.tauM, thick = ph.atmDensity;
  const air = look === 'desert' ? [0.80, 0.62, 0.48] : look === 'molten' ? [0.85, 0.66, 0.50] : [0.34, 0.58, 1.0];
  const w = {
    kind: 'rock', name: p.pl_name, seed, look, ground: GROUNDS[look], ours: !!p.solar, earth, locked, swings, thick, hot: look === 'molten', storm: 0,
    colA: q.colA, colB: q.colB, colC: q.colC, life: earth ? 1 : 0, share: look !== 'temperate' ? 0 : earth ? 0.71 : q.seaLevel > 0.6 ? 0.94 : 0.70, ice: earth ? 0.93 : q.iceCap,
    cloud: look === 'shrouded' ? acidCover(ph.Teq) : cloudy ? q.cloud : 0, cratered: { airless: 1, desert: 0.42, ice: 0.22, molten: 0.10, temperate: 0, shrouded: 0 }[look] * (thick > 0.5 ? 0.4 : 1),
    steep: { airless: 1.7, desert: 1.5, ice: 1.5, molten: 1.4, temperate: 1.25, shrouded: 1 }[look],
    pace: 0.017, stir: 0.0062, jets: 3, flat: earth ? 0.0034 : p.pl_name === 'Mars' ? 0.0059 : 0, tilt: earth ? 23.4 * D : p.pl_name === 'Mars' ? 25.2 * D : locked ? 0 : (r() - 0.5) * 0.8, turn: locked ? 0 : 0.012,
    R: ph.R, Teq: ph.Teq, starAngle: ph.starAngle, haze: 0, H: q.hasAtmo ? clamp(q.hvis, 0.003, 0.008) : 0.003, tau: q.hasAtmo ? clamp(tau * (look === 'temperate' ? 0.5 : 1), 0, 0.4) : 0, air,
    glow: q.glow, hottest: q.tsub, coldest: seen.night ?? q.tnight, shift: 0, veil: look === 'molten' ? seen.veil ?? rockVeil(ph.Teq) : 0, own: false, real: false, line: earth ? 'Ours, to check the others by.' : LINE[look],
    from: [r() * 40, r() * 40, r() * 40],
  };
  if (look === 'shrouded') {
    const k = clamp(w.cloud * 1.6, 0, 1);                    // the deck: pale sulphur, a dark stain of something not yet named. Under it, or without it: deep air, pale blue from its own scattering
    Object.assign(w, { deck: true, wind: 100, pace: 0.019, stir: 0.0064, jets: 2, haze: 0.8, tau: 0.16, H: 0.0062, colA: [0.93, 0.88, 0.75], colB: [0.56, 0.38, 0.19], colC: [0.10, 0.25, 0.50], air: [0.55 + 0.33 * k, 0.70 + 0.08 * k, 0.98 - 0.36 * k] });
    w.line = w.cloud >= 1 ? 'Cloud of acid from pole to pole, as on Venus.' : w.cloud > 0 ? 'Almost too hot for clouds of acid, so the deck breaks.' : 'Too hot for clouds of acid. Deep, hazy air.';
  }
  if (look === 'molten') w.line = w.veil > 0.5 ? 'Its rock boils off and hangs as bright cloud, open under the star.' : w.hottest > MELT ? w.line : 'Too cool for a lake of lava. Its crust glows at the cracks.';
  if (seen.line) w.line = seen.line;
  const s = starColor(ph.Teff), eye = 0.6, top = Math.max(...s.map(x => mix(x, 1, eye))); w.light = s.map(x => mix(x, 1, eye) / top);   // three fifths adapted to the star, so ground keeps its own colour under a red dwarf
  w.star = s;
  // eight young craters whose bright rays cross the globe: {direction, radius}
  w.young = Array.from({ length: 8 }, (_, i) => { const z = r() * 2 - 1, a = r() * 6.283, c = Math.sqrt(1 - z * z); return [c * Math.cos(a), z, c * Math.sin(a), i < 2 ? 0.026 + 0.02 * r() : 0.008 + 0.012 * r()]; });
  if (w.deck) { const at = r() * 6.283; w.storms = [0, 1, 2, 3].map(i => { const n = i < 2 ? 1 : -1; return { lat: n * 83 * D, lon: at + (i % 2) * Math.PI, a: 0.105, b: 0.075, spin: n * 1.5, tint: 0.5 }; }); }   // two eyes at each pole, as on Venus
  else w.storms = !cloudy ? [] : Array.from({ length: 9 }, (_, i) => { const n = i % 2 ? -1 : 1, z = 0.09 + 0.06 * r(), lat = locked ? 20 + 45 * r() : 40 + 20 * r(); return { lat: n * lat * D, lon: i * 0.7 + r() * 0.5, a: z * 1.15, b: z, spin: -n * 1.15, tint: 0.5 }; });
  // the plates: where each one is and what it carries (w: continent or ocean floor), and the axis it turns about
  const dir = () => { const z = r() * 2 - 1, a = r() * 6.283, c = Math.sqrt(1 - z * z); return [c * Math.cos(a), z, c * Math.sin(a)]; };
  w.plates = Array.from({ length: 14 }, () => [...dir(), r() < 0.45 ? 0.7 + 0.3 * r() : -0.6 + 0.4 * r()]); w.poles = w.plates.map(() => [...dir().map(x => x * (0.3 + 0.7 * r())), 0]);
  w.rivers = look === 'temperate' || look === 'desert'; w.under = w.share || 0.30;
  const family = [dir(), dir(), dir(), dir()];             // cracks open across the pull of the time, so they come in a few directions
  w.cracks = look !== 'ice' ? [] : Array.from({ length: 96 }, (_, i) => { const m = family[i % 4], v = dir(), k = Math.hypot(...m.map((x, j) => x + v[j] * 0.34)), n = m.map((x, j) => (x + v[j] * 0.34) / k), s = dir(), wide = i < 4 ? 0.0052 + 0.003 * r() : 0.0009 + 0.0032 * r() ** 3; return { way: [...n, wide], span: [...s, (r() - 0.5) * 1.1] }; });
  w.table = w.deck ? deckTable(w) : cloudTable(w);
  const shine = (look === 'temperate' ? 0.40 : look === 'molten' ? mix(0.085, 0.55, w.veil) : w.deck ? mix(0.48, 0.66, Math.min(1, w.cloud * 1.3)) : (luma(w.colA) + luma(w.colB)) / 2) * luma(w.light) * 0.55, heat = luma(w.glow) * 0.22 * (1 - 0.6 * w.veil), e = clamp((look === 'molten' && luma(w.glow) < 0.05 ? 0.10 : 0.21) / Math.max(shine + heat, 1e-4), 0.05, 60);
  w.exposure = e; w.stops = Math.log2(e / COMMON);
  w.view = w.deck ? (w.cloud > 0.3 ? { yaw: 74 * D, pitch: 0.24 } : { yaw: 148 * D, pitch: 0.15 }) : look === 'molten' ? { yaw: (w.veil > 0.5 ? 50 : 70) * D, pitch: 0.12 } : look === 'temperate' ? { yaw: 66 * D, pitch: 0.16 } : look === 'airless' ? { yaw: 82 * D, pitch: 0.10 } : { yaw: 68 * D, pitch: 0.12 };
  return w;
}

/** The height that leaves `share` of the globe under water: a count of the drawn ground, each texel by the sky it covers. */
export function seaLevel(faces, n, share) {
  const all = [];
  for (const f of faces) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1; all.push([f[(j * n + i) * 4], (1 + u * u + v * v) ** -1.5]); }
  all.sort((a, b) => a[0] - b[0]); const total = all.reduce((s, x) => s + x[1], 0); let s = 0;
  for (const [h, a] of all) { s += a; if (s >= share * total) return h; }
  return all.at(-1)[0];
}

/** A small globe of the same world, lit from the right, as pixels: size n, a disc of radius r. The full map is drawn by the graphics card; this keeps its colours. */
export function rockBead(w, n, r, [s0, s1, s2] = [0.72, 0, 0.69]) {
  const px = new Uint8ClampedArray(n * n * 4), e = w.exposure * 1.25, half = n / 2, [a, b, c] = w.from, sea = w.share > 0 ? mix(0.6, -0.9, 1 - w.share) : -9;
  const bump = (x, y, z) => { let s = 0, k = 2.1, v = 0.6; for (let i = 0; i < 4; i++) { s += v * Math.sin(k * x + a + 2.2 * Math.sin(k * 0.8 * z + b)) * Math.sin(k * 1.1 * y + c + 1.7 * Math.sin(k * 0.9 * x + a)); k *= 2.05; v *= 0.62; } return s; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - half) / r, y = (half - j - 0.5) / r, d = Math.hypot(x, y), cover = clamp((1 - d) * r + 0.5, 0, 1); if (!cover) continue;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), k = Math.max(0, x * s0 + y * s1 + z * s2), h = bump(x, y, z), o = (j * n + i) * 4, t = clamp(0.5 + h * 0.6, 0, 1);
    const frost = w.ice < 1.2 && (w.locked ? Math.sqrt(Math.max(0, 0.5 - 0.5 * (x * s0 + y * s1 + z * s2))) : Math.abs(y)) > w.ice + 0.05 * h, cloud = w.cloud && !w.deck ? clamp((bump(x * 1.7 + 3, y * 2.6, z * 1.7) - 0.05) * 1.6, 0, 1) * 0.8 : 0;
    const crack = w.look === 'molten' ? Math.exp(-((h / 0.10) ** 2)) * 0.8 + 0.2 : 0;
    for (let q = 0; q < 3; q++) {
      let v = frost ? w.colC[q] : w.share && h < sea ? [0.012, 0.04, 0.075][q] : mix(w.colB[q], w.colA[q], t);
      if (w.deck) v = mix(w.colC[q] * 1.5 + 0.06, v, w.cloud >= 1 ? 1 : w.cloud > 0 ? clamp((h * 0.8 + w.cloud * 1.35 - 0.42) * 4, 0, 1) : 0);
      const fog = w.veil ? w.veil * clamp((Math.acos(clamp(x * s0 + y * s1 + z * s2, -1, 1)) - 0.26 + 0.12 * h) / 0.35, 0, 1) : 0; v = mix(v, [0.82, 0.80, 0.77][q], fog);
      v = mix(v, 0.72, cloud); v = (v * w.light[q] * k + w.glow[q] * (1 - 0.85 * fog) * crack * (0.15 + 0.85 * k)) * e; px[o + q] = 255 * Math.pow(clamp(v / (1 + 0.28 * v), 0, 1), 1 / 2.2);
    }
    px[o + 3] = 255 * cover;
  }
  return px;
}
