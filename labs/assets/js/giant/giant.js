// What a world without a surface looks like, from its numbers: the winds, the bands, the storms, the air, the heat and
// the exposure. No page and no graphics card here, so node can test it. The catalogue's own rules stay in
// ../exoplanet/data.js; this file only adds what the new pictures need.
import { mulberry32, fnv1a, streamSeed } from '../kit/rng.js';
import { toParams, physics, starColor, fluidPalette } from '../exoplanet/data.js';
import { ownHeat } from '../exoplanet/starlight.js';
import { nightOf, giantClouds, sendsBack, coolSky, metalsOf, BRIGHT } from './law.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, D = Math.PI / 180;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LUMA = [0.2126, 0.7152, 0.0722], luma = c => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

/** Jupiter, in the archive's column names: the world everybody can check the picture against. */
export const JUPITER = Object.freeze({
  name: 'Jupiter', pl_name: 'Jupiter', hostname: 'the Sun', pl_rade: 11.209, pl_masse: 317.8, pl_eqt: 110, pl_orbper: 4332.6, pl_orbsmax: 5.203,
  st_teff: 5772, st_rad: 1, st_mass: 1, R: 11.209, M: 317.8, Teq: 110, P: 4332.6, a: 5.203, Teff: 5772, Rs: 1, Ms: 1, logL: 0, S: 0.0369, lim: {}, refs: {}, solar: true,
});

/** Eastward jets from pole to pole: (2 Omega a / U)^0.5, Showman, Cho and Menou 2010, eq. 39. Never fewer than one. */
export function jetCount({ hours, radiusEarth, wind }) {
  const omega = 2 * Math.PI / (hours * 3600);
  return Math.max(1, Math.sqrt(2 * omega * radiusEarth * 6.371e6 / wind));
}

// Jupiter's bands and winds, rounded by hand from its well-known pattern: latitude in degrees, then how much of a belt
// it is (0 zone, 1 belt), or the wind in m/s, eastward positive. A drawing, not a data set.
const J_BELT = [[-90, .8], [-62, .72], [-52, .55], [-45, .66], [-40, .34], [-35, .42], [-31, .82], [-28, .24], [-23, .08], [-20.5, .3], [-19, .96], [-14, .72], [-11, .98], [-7.6, .92], [-5.6, .16], [-1.5, .2], [0, .34], [1.5, .2], [5.6, .14], [7.6, .98], [12, .9], [16.5, 1], [18.5, .34], [22, .08], [24, .9], [28, .8], [31, .34], [35, .5], [40, .32], [44, .66], [50, .5], [60, .72], [90, .8]];
const J_WIND = [[-90, 0], [-65, 28], [-58, 2], [-53, 30], [-48, 2], [-43, 38], [-39.5, -4], [-36, 34], [-32, -20], [-27, 46], [-23, 4], [-17.5, -58], [-13, 24], [-7, 140], [0, 84], [7, 108], [12, 14], [17, -26], [20.5, 30], [23.7, 158], [27.5, 10], [31.5, -30], [35.5, 24], [39, -10], [43, 24], [48, 24], [54, 0], [60, 18], [90, 0]];
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1], t = clamp((x - a) / (b - a), 0, 1); return mix(u, v, t * t * (3 - 2 * t)); };

function wander(rng, cells) {                            // smooth random line, -1..1, for x in 0..1
  const v = Array.from({ length: cells + 3 }, () => rng() * 2 - 1);
  return x => { const p = clamp(x, 0, 1) * cells, i = Math.floor(p), t = p - i, s = t * t * (3 - 2 * t); return mix(v[i], v[i + 1], s); };
}

export const WIDTH = 1024;
/** Two rows of WIDTH texels over the sine of latitude. Row 0: colour, and the share of a belt. Row 1: wind (rad a step, as
    a tangent speed), stirring, height of the cloud top, unused. */
export function bandTable(w) {
  const out = new Float32Array(WIDTH * 8), r = mulberry32(streamSeed(w.seed, 'bands'));
  const coarse = wander(r, 90), fine = wander(r, 260), thin = wander(r, 480), tone = wander(r, 34), bend = wander(r, Math.max(3, Math.round(w.jets * 1.4)));
  const belts = w.real ? l => along(J_BELT, l) : l => {
    if (w.jets < 2.5) return 0.5 + 0.5 * Math.cos(l * D * (2.2 + w.jets)) * -1 * 0.8 + 0.18 * bend((l + 90) / 180);
    const p = (l * D) * w.jets * 0.94 + 0.85 * bend((l + 90) / 180);
    return ease(0.24, 0.76, 0.5 + 0.5 * Math.sin(p * 2 + w.turnIn));
  };
  const winds = w.real ? l => along(J_WIND, l) / 158 : l => {
    const eq = Math.exp(-Math.pow(l / (w.jets < 2.5 ? 34 : 60 / w.jets + 4), 2));
    if (w.jets < 2.5) return eq - 0.32 * Math.exp(-Math.pow((Math.abs(l) - 58) / 17, 2));
    return (w.icy ? -0.8 : 1) * eq + 0.5 * Math.cos(l * D * w.jets * 2 + w.turnIn) * (1 - eq) * Math.cos(l * D);
  };
  for (let i = 0; i < WIDTH; i++) {
    const s = clamp((i + 0.5) / WIDTH * 2 - 1, -0.99999, 0.99999), l = Math.asin(s) / D, x = (s + 1) / 2, polar = ease(46, 76, Math.abs(l));
    const lines = (0.5 * coarse(x) + 0.34 * fine(x) + 0.24 * thin(x)) * w.lines, b = clamp(belts(l) + lines * 0.5, 0, 1);
    const k = w.contrast, m = 0.5 + (b - 0.5) * k;
    // Interpolate between neighbouring cloud trials instead of smearing the two extremes across every band.
    const u = w.sky ? b * (w.sky.length - 1) : m, lo = Math.floor(u);
    const a = w.sky ? w.sky[lo] : w.colA, z = w.sky ? w.sky[Math.ceil(u)] : w.colB;
    for (let c = 0; c < 3; c++) {
      let v = mix(a[c], z[c], w.sky ? u - lo : m) * (1 + 0.10 * lines + 0.07 * tone(x) * k);
      v = mix(v, v * w.pole[c], polar);
      out[i * 4 + c] = clamp(v, 0, 0.98);
    }
    out[i * 4 + 3] = b;
    const h = 0.35, shear = Math.abs(winds(l + h) - winds(l - h)) / (2 * h), j = WIDTH * 4 + i * 4;
    out[j] = winds(l) * w.pace * Math.sqrt(Math.max(0, 1 - s * s)) ** 0.5;
    out[j + 1] = w.stir * (0.34 + 0.5 * b + clamp(shear * 1.6, 0, 0.8)) * (1 - 0.35 * polar);
    out[j + 2] = 1 - b;
    out[j + 3] = 0;
  }
  return out;
}

/** The storms: up to 12, each {lat, lon, a, b, spin, tint}. tint 1 takes the storm colour, -1 is white. a and b are half widths in radians. */
export function storms(w) {
  const r = mulberry32(streamSeed(w.seed, 'storms')), out = [];
  const add = (lat, lon, a, b, v, tint) => out.push({ lat: lat * D, lon, a, b, spin: Math.sign(lat || 1) * v, tint });
  if (w.real) {
    add(-22.2, 0.35, 0.135, 0.088, 1.05, 1);
    for (let i = 0; i < 6; i++) add(-40.5 + (r() - 0.5), 1.1 + i * 0.52 + 0.2 * r(), 0.034, 0.026, 0.55, -1);
    add(-33, -0.9, 0.05, 0.034, 0.6, -1); add(19, 2.1, 0.05, 0.02, -0.5, 0.35); add(15.5, -0.6, 0.06, 0.018, -0.5, 0.45); add(41, 0.9, 0.035, 0.028, 0.5, -1);
    return out;
  }
  const n = w.jets < 2.5 ? (w.storm > 0.05 || w.hot ? 3 : 1) : Math.round(2 + 7 * clamp(w.storm + 0.25, 0, 1));
  for (let i = 0; i < n; i++) {
    const big = i === 0, lat = (r() < 0.5 ? -1 : 1) * (big ? 18 + 20 * r() : 22 + 40 * r()), size = (w.jets < 2.5 ? 0.2 : 1.2 / w.jets) * (big ? 1 : 0.3 + 0.3 * r());
    add(lat, r() * 6.283, size * 1.35, size * 0.85, big ? 0.9 : 0.5, big ? 1 : r() < 0.6 ? -1 : 0.4);
  }
  return out;
}

const C2 = 14388, WAVE = [0.610, 0.550, 0.465];          // second radiation constant, um K; the wavelengths of the three channels
/** How bright each channel glows at T against the hottest point. */
export const glowAt = (T, hottest) => WAVE.map(l => (Math.exp(C2 / (l * hottest)) - 1) / (Math.exp(C2 / (l * Math.max(T, 200))) - 1));

/** One exposure, metered on the lit half: what the exposure must be for its mean to land on a mid tone. */
export const COMMON = 0.62;
export function meter(w) {
  let lit = 0, all = 0;
  for (let i = 0; i < WIDTH; i++) { lit += luma([w.table[i * 4], w.table[i * 4 + 1], w.table[i * 4 + 2]]); all++; }
  const shine = lit / all * luma(w.light) * 0.62, heat = luma(w.glow) * 0.45, e = clamp(0.235 / Math.max(shine + heat, 1e-4), 0.05, 40);
  return { exposure: e, stops: Math.log2(e / COMMON) };
}

// Sudarsky, Burrows and Pinto (2000): bright water, blue clear air. The pigments
// are illustrative. The light travels down to the cloud and back. We paint 30 to 50 percent of
// the scattered light back into the sky, ignoring absorption and multiple scattering.
const CLOUD = { water: [[0.93, 0.95, 0.97], [0.70, 0.76, 0.84]], ammoniumSulphide: [[0.90, 0.82, 0.68], [0.56, 0.41, 0.28]] };
export function coolLook(layers, Teq) {
  const { a, b, c } = fluidPalette(Teq);                 // the survey's Saturn and Jupiter colours for ammonia ice
  const samples = layers.map(({ cloud, through }, i) => {
    const belt = i / (layers.length - 1), deck = cloud === 'ammonia' ? [a, b] : CLOUD[cloud];
    return through.map((t, k) => (deck ? mix(deck[0][k], deck[1][k], belt) * t : 0) + (1 - t) * (0.5 - 0.2 * belt));
  });
  // A broken deck has many gaps within one streak. Average the neighbouring
  // trials across half the range so a single threshold cannot cut a hard edge.
  const broken = layers.some(l => l.cloud) && layers.some(l => !l.cloud);
  const radius = Math.floor(samples.length / 4);
  const sky = !broken ? samples : samples.map((rgb, i) => {
    const near = samples.slice(Math.max(0, i - radius), i + radius + 1);
    return rgb.map((_, k) => near.reduce((sum, x) => sum + x[k], 0) / near.length);
  });
  return { sky, colA: sky[0], colB: sky.at(-1), colC: layers[0].cloud === 'ammonia' ? c : sky[0] };
}

/** What a cool giant's clouds are, in a sentence. */
export function skyLine(cover) {
  const NAMES = { ammonia: 'ammonia', ammoniumSulphide: 'ammonium sulphide', water: 'water' };
  const decks = Object.keys(NAMES);
  const k = decks.find(x => cover[x] > 0.1) ?? decks.find(x => cover[x] > 0);
  return !k ? 'Too warm for clouds of ice or water, so you look down into clear blue air.' : cover[k] > 0.9 ? `Cold enough for clouds of ${NAMES[k]}.` : `Clouds of ${NAMES[k]}, broken by the warmth.`;
}

/** Everything the picture of one world needs, from its row in the catalogue. Null for a world with a surface. */
export function giantOf(p) {
  const q = toParams(p), ph = physics(p);
  if (q.look !== 'fluid') return null;
  const seed = fnv1a(p.pl_name), r = mulberry32(streamSeed(seed, 'world')), real = p.pl_name === 'Jupiter', own = ownHeat(p), swings = p.ecc > 0.3, locked = !!q.locked && !swings, hot = ph.Teq > 900;
  const icy = ph.domClass <= 3 && ph.Teq < 150;
  const hours = real ? 9.925 : locked ? ph.P * 24 : 9 + 11 * r(), wind = real ? 60 : locked ? 1000 : icy ? 250 : 60 + 60 * r();
  const jets = clamp(jetCount({ hours, radiusEarth: ph.R, wind }), 1, 22);
  const haze = ph.domClass === 2 ? ease(150, 300, ph.Teq) * (1 - ease(900, 1100, ph.Teq)) : 0;
  const w = {
    name: p.pl_name, seed, real, locked, own, swings, hot, icy, hours, wind, jets, haze, storm: q.storm, turnIn: r() * 6.283,
    colA: real ? [0.93, 0.84, 0.70] : q.colA, colB: real ? [0.52, 0.31, 0.18] : q.colB, colC: real ? q.colC : q.colA.map((x, i) => 0.6 * x + 0.4 * q.colC[i]),
    contrast: real ? 1 : clamp(Math.max(q.bandContrast * 1.25, hot ? 0.9 : 0.22) * (1 - 0.45 * haze), 0, 1), lines: real ? 0.9 : 0.8 * (1 - 0.6 * haze),
    pole: real ? [0.66, 0.74, 0.86] : hot ? [0.8, 0.84, 0.9] : [0.86, 0.9, 0.96],
    pace: 0.021, stir: real ? 0.0027 : jets < 5 ? 0.0056 : 0.0027,
    flat: real ? 0.0649 : locked ? 0.004 : clamp(0.0649 * Math.pow(9.925 / hours, 2) * Math.pow(ph.R / 11.209, 3) / (ph.M / 317.8), 0, 0.11),
    tilt: real ? 3.1 * D : locked ? 0 : (r() - 0.5) * 0.9,
    turn: locked ? 0 : 0.014,
    R: ph.R, Teq: ph.Teq, Teff: ph.Teff, starAngle: ph.starAngle,
    H: haze > 0.3 ? clamp(ph.Hr * 1.5, 0.0045, 0.02) : clamp(ph.Hr, 0.003, 0.008), tau: (hot ? 0.012 : 0.045) + 0.6 * haze + (icy ? 0.1 : 0),
    air: haze > 0.3 ? [0.86, 0.80, 0.74] : ph.Teq < 200 && !icy ? [0.62, 0.74, 0.98] : hot ? [0.34, 0.50, 0.95] : [0.46, 0.68, 1.0],
    glow: q.glow, hottest: q.tsub, coldest: hot && locked ? nightOf(ph.Teq) : q.tnight, shift: hot ? 12 * D : 0, clouds: hot && locked && !own ? giantClouds(ph.Teq) : { silicate: 0, sulphide: 0 },
  };
  if (ph.domClass >= 3 && !icy && !hot && !own && !real) {             // a cool giant: its clouds are the ones its air can hold
    Object.assign(w, coolSky(ph.Teq, 9.81 * ph.gRel, metalsOf(ph.M / 317.8)));
    Object.assign(w, coolLook(w.layers, ph.Teq));
    w.contrast = 1;
  }
  if (hot && !own && (ph.R > 7 || p.pl_name in BRIGHT)) {              // a hot Jupiter: as bright as measured, or as the measured ones are
    const want = 1.5 * sendsBack(p.pl_name, mulberry32(streamSeed(seed, 'light'))()), k = want / luma(w.colA.map((x, i) => (x + w.colB[i]) / 2)), pale = clamp((want - 0.2) / 0.4, 0, 1);
    for (const c of ['colA', 'colB', 'colC']) w[c] = w[c].map((x, i) => clamp(mix(x * k, want * [1.03, 1, 0.94][i] * (c === 'colA' ? 1.12 : 0.88), pale), 0, 0.95));
  }
  // the star's colour, as an eye two fifths adapted to it sees it: at 0.75, the survey's value, a red dwarf's light barely reads
  const s = starColor(ph.Teff), top = Math.max(...s.map(x => mix(x, 1, 0.4))); w.light = s.map(x => mix(x, 1, 0.4) / top); w.star = s;
  if (own) { w.light = w.light.map(x => x * 0.03); w.coldest = w.hottest * 0.97; w.shift = 0; if (!(luma(w.glow) > 0)) w.glow = [0.05, 0.012, 0.002]; }   // far out and still hot from its birth: its star hardly lights it
  w.table = bandTable(w); w.storms = storms(w); Object.assign(w, meter(w));
  w.view = opening(w);
  return w;
}

/** Where the camera stands when a world opens. yaw is measured from the star: 0 has it at our back, 180 degrees straight ahead. */
export function opening(w) {
  if (w.own) return { yaw: 74 * D, pitch: 0.16 };
  if (w.hot && luma(w.glow) > 0.06) return { yaw: 62 * D, pitch: 0.12 };       // it shines by itself, brighter than its dark clouds reflect: most of the day side, and the edge of its night
  if (w.haze > 0.3 || w.contrast < 0.3) return { yaw: 128 * D, pitch: 0.16 };  // little to see on its face, much in its air: the star nearly behind it
  return { yaw: 74 * D, pitch: 0.06 };                                        // bands and storms: light from the side
}

/** The phase of the light on the lens: seen from its night side a glowing world is dim, so the exposure opens, by up to two stops. */
export const night = (w, yaw) => w.hot && !w.own && luma(w.glow) > 0.06 ? 2 * ((1 - Math.cos(yaw)) / 2) ** 2 : 0;

/** A small globe of the same world, lit from the right, as pixels: size n, a disc of radius r. Its bands are its own. */
export function bead(w, n, r, [lx, ly, lz] = [0.72, 0, 0.69]) {
  const px = new Uint8ClampedArray(n * n * 4), e = w.exposure * 1.25, half = n / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - half) / r, y = (half - j - 0.5) / r, d = Math.hypot(x, y), cover = clamp((1 - d) * r + 0.5, 0, 1); if (!cover) continue;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), k = Math.max(0, x * lx + y * ly + z * lz), t = Math.min(WIDTH - 1, Math.floor((clamp(y, -1, 1) + 1) / 2 * WIDTH)) * 4, o = (j * n + i) * 4;
    for (let c = 0; c < 3; c++) { const v = (w.table[t + c] * w.light[c] * k + w.glow[c] * Math.pow(k, 1.6)) * e; px[o + c] = 255 * Math.pow(clamp(v / (1 + 0.28 * v), 0, 1), 1 / 2.2); }
    px[o + 3] = 255 * cover;
  }
  return px;
}

/** How many times faster than nature the winds run, at `step` seconds a step. */
export const hurry = (w, step) => w.pace / step / ((w.real ? 158 : w.wind) / (w.R * 6.371e6));
