// One chain of causes for every world: starlight, then the temperature of the air, then what can condense in it. A look is
// what the chain gives. Every world but the hazy sub-Neptunes and the ice giants takes its clouds from it.
// No page and no graphics card here, so node can test it.

/** The temperature of a world that sends back `albedo` of its light. Teq: the same for a black world, as the catalogue gives it. */
export const shaded = (Teq, albedo) => Teq * (1 - albedo) ** 0.25;
/** The temperature high in still air, warmed only from below (Guillot 2010, eq. 28): the coldest a cloud can count on. */
export const skin = (Teq, albedo) => 0.84 * shaded(Teq, albedo);

/** Where sulphuric acid condenses, in K. ln p = 16.259 - 10156 / T, p in atmospheres (Ayers and others 1980, as given by Gao and others 2014, arXiv 1312.3750). bar: the pressure
    of the air; share: how much of it is acid vapour. At Venus's cloud base (1.3 bar, 5 in a million) this gives 360 K. */
export const acidDew = (bar, share = 5e-6) => 10156 / (16.259 - Math.log(bar / 1.01325 * share));

export const DECK = 0.76;                                // the share of light Venus's deck sends back
/** How much of a rocky world under thick air acid cloud can hold, 0 to 1, read at the cold top (0.01 bar, 308 K). 1 where even a
    black world is cold enough (under 366 K), 0 where it is too hot even under a deck as bright as Venus's (over 524 K). Between, a
    deck lasts only because it is bright, and is drawn broken. The broken part is a rule of ours. It would be proved wrong by an
    unbroken deck past the hot end, or clear air short of the cold one. */
export function acidCover(Teq, share = 5e-6) {
  const dew = acidDew(0.01, share), dark = skin(Teq, 0), bright = skin(Teq, DECK);
  return dark <= dew ? 1 : bright >= dew ? 0 : (dew - bright) / (dark - bright);
}

const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The temperature straight under the star, for a black world with no wind: the light it receives, as heat. */
export const under = Teq => Teq * Math.SQRT2;

/** Rock begins to flow at 1,673 K (Kite and others 2016, eq. 1). How far from the point under the star that reaches, in radians. */
export const MELT = 1673;
export const poolAngle = hottest => Math.acos(Math.min(1, (MELT / hottest) ** 4));

/** The night of a locked giant, in K. A rule of ours: it climbs with the cube root of the starlight, because hot air sheds its heat faster
    than wind can carry it. Tried on 27 hot Jupiters with measured nights: middle error 149 K, against 334 K for three quarters of Teq.
    The way back above 4,000 K rests on KELT-9 b alone. Nights above 1,500 K under 2,500 to 3,200 K of starlight would prove it wrong. */
export function nightOf(Teq) {
  const T = under(Teq), plain = 0.75 * Teq, slow = Math.min(plain, 83.5 * Math.cbrt(T)), t = Math.max(0, Math.min(1, (T - 4000) / 1000));
  return slow + (plain - slow) * t;
}

/** How much bright cloud of rock vapour hangs over a molten world, 0 to 1. A rule of ours, from eight measured day sides (Coy and
    others 2026): the hottest lava worlds are cooler and brighter than dark melt. TOI-2431 b breaks it. */
export const rockVeil = Teq => ramp(1950, 2500, under(Teq));

/** Which clouds a hot giant can hold where its air is cool enough: bright silicate (under 1,550 K) and dull manganese sulphide (under 1,237 K). */
export const giantClouds = Teq => ({ silicate: ramp(1250, 1450, Teq), sulphide: ramp(1000, 1200, Teq) * (1 - ramp(1400, 1600, Teq)) });

/** The share of light a hot Jupiter sends straight back, as measured; for the rest, a draw from the spread of the measured ones (Jones, Morris and Heng 2026). */
export const BRIGHT = { 'TrES-2 b': 0.01, 'HD 189733 b': 0.076, 'HAT-P-7 b': 0.09, 'HD 209458 b': 0.096, 'Kepler-41 b': 0.13, 'Kepler-7 b': 0.25, 'LTT 9779 b': 0.50 };
export const sendsBack = (name, u) => BRIGHT[name] ?? 0.088 * Math.sqrt(-2 * Math.log(1 - Math.min(u, 0.95)));

/** Where a measurement overrides the rules: the air, the night in K, the veil. Read in the papers named in the sources. */
export const MEASURED = {
  'HD 3167 b': { air: 'thick' }, 'TOI-431 b': { air: 'thick' }, 'K2-141 b': { air: 'thick' }, 'TOI-561 b': { air: 'thick', night: 1090 },
  'TOI-2431 b': { air: 'bare', veil: 0 }, 'L 98-59 d': { air: 'thick', line: 'Perhaps wrapped in thick air. The signs of it are weak.' },
};

/* ---- the air of a hydrogen world, from the top down ---- */
/** Heat still coming out of the inside, in K (Thorngren, Gao and Fortney 2019, above 1,000 K); 100 K for cooler worlds, the usual model value. */
export const innerHeat = Teq => { if (Teq < 1000) return 100; const F = 4 * 5.67e-5 * Teq ** 4 / 1e9; return 0.39 * Teq * Math.exp(-((Math.log10(F) - 0.14) ** 2) / 1.095); };
/** Temperature at a pressure in bar, over the whole globe (Guillot 2010, eq. 29), never steeper than rising gas allows. g in m/s2.
    How fast the air thickens below 1 bar is a choice of ours, set so that Jupiter comes out right at 1 bar. */
export function column(Teq, g, inner = innerHeat(Teq)) {
  const gam = 0.4, k = 1e-3, r = Math.sqrt(3), out = []; let last = null;
  for (let x = -3; x <= 2.0001; x += 0.02) {
    const bar = 10 ** x, tau = k * bar * 1e5 / g * (1 + bar), v = gam * k * bar * 1e5 / g;
    let T = (0.75 * inner ** 4 * (2 / 3 + tau) + 0.75 * (4 * Teq ** 4) * 0.25 * (2 / 3 + 1 / (r * gam) + (gam / r - 1 / (r * gam)) * Math.exp(-r * v))) ** 0.25;
    if (last) T = Math.min(T, last.T * (bar / last.bar) ** (2 / 7)); out.push(last = { bar, T });
  }
  return out;
}
const chem = (a, b, c) => (bar, m) => 1e4 / (a - b * Math.log10(bar) - c * m);
const NH3 = T => Math.exp(10.53 - 2161 / T - 86596 / (T * T));
const meets = (press, share) => (bar, m) => { let lo = 40, hi = 700; for (let i = 0; i < 40; i++) { const T = (lo + hi) / 2; if (press(T) < bar * share * 10 ** m) lo = T; else hi = T; } return lo; };
const water = T => { const t = T - 273.15; return t < 0 ? 6.1115e-3 * Math.exp((23.036 * t - t * t / 333.7) / (t + 279.82)) : 6.1121e-3 * Math.exp((18.729 * t - t * t / 227.3) / (t + 257.87)); };
/** The temperature under which each thing turns to cloud, at a pressure in bar; m: heavy elements, as powers of ten over the Sun's.
    Ammonia and water: Ackerman and Marley 2001. The rest: Visscher and others 2006 and 2010, Morley and others 2012. Hydrogen air only. */
export const DEW = {
  ammonia: meets(NH3, 1.3e-4), ammoniumSulphide: chem(48.91, 4.15, 4.15), water: meets(water, 7.6e-4),
  salt: chem(12.479, 0.879, 0.879), sodiumSulphide: chem(10.045, 0.72, 1.08), manganeseSulphide: chem(7.447, 0.42, 0.84), silicate: chem(5.89, 0.37, 0.73), iron: chem(5.44, 0.48, 0.48),
};
// the same two asked straight, without searching for the temperature: is there more vapour than the air can hold?
const FULL = { ammonia: (T, bar, m) => NH3(T) < bar * 1.3e-4 * 10 ** m, water: (T, bar, m) => water(T) < bar * 7.6e-4 * 10 ** m };
/** The deepest level, in bar, where each cloud can begin; missing when it never does above `deep` bar. */
export function cloudBases(Teq, g, { metals = 0, albedo = 0, deep = 10 } = {}) {
  const air = column(shaded(Teq, albedo), g, innerHeat(Teq)), out = {};
  for (const [name, dew] of Object.entries(DEW)) for (const { bar, T } of air) if (bar <= deep && (name in FULL ? FULL[name](T, bar, metals) : T < dew(bar, metals))) out[name] = bar;
  // a cloud that is still there at the bottom has its base out of sight
  for (const k in out) if (out[k] > deep * 0.94) delete out[k];
  return out;
}

/** Heavy elements in a giant's air, as powers of ten over the Sun's. Jupiter's is 0.5 (three times the Sun's); lighter giants hold more, along the slope
    Thorngren and others 2016 found for whole planets. That the air follows the whole planet is an assumption of ours. */
export const metalsOf = massJ => Math.max(0, Math.min(1.5, 0.5 - 0.45 * Math.log10(massJ)));

// Scattering per km at the density of Jupiter's 1 bar level, shared with the dive.
// A hydrostatic column has mass p/g per unit area. Express it in km of that gas
// (0.167 kg/m³ at 166 K, assuming 2.3 g/mol). This length is not a cloud height.
export const HYDROGEN = [0.0017, 0.0039, 0.0095];
export const gasPath = (bar, g) => bar * 1e5 / (g * 0.167) / 1000;

/** How much of a cool giant each cloud can cover, 0 to 1. 1 where even a black world is cold enough for it, 0 where a world sending back 0.6 of its
    light is still too warm. Between, cloud lasts only where it is already bright, so it is drawn broken: the rule of the acid decks, asked of ammonia, its sulphide and water. */
export const coolClouds = (Teq, g, metals) => coolSky(Teq, g, metals).cover;
export function coolSky(Teq, g, metals = 0) {
  const layers = [];
  const out = { ammonia: 0, ammoniumSulphide: 0, water: 0 }, most = 0.6, n = 12, deep = Math.min(90, Math.max(1, g / 5));   // seen through the same weight of gas on every world: 5 bar on Jupiter, deeper where the pull is stronger
  for (let i = 0; i <= n; i++) {
    const has = cloudBases(Teq, g, { metals, albedo: most * i / n, deep });
    let cloud = null;
    for (const k in out) if (k in has) {
      if (!out[k]) out[k] = 1 - i / (n + 1);
      if (!cloud || has[k] < has[cloud]) cloud = k;
    }
    // Keep the actual trials, from bright zone to dark belt. With no deck we
    // show the first bar of gas, a reference pressure, not a measured boundary.
    layers.unshift({ cloud, bar: cloud ? has[cloud] : 1 });
  }
  // The renderer already draws a shell above the bands. Give it at most
  // the top twentieth of a bar and count only the remaining gas in the bands.
  const shell = Math.min(0.1, ...layers.map(l => l.bar)) / 2;
  for (const layer of layers) {
    const km = gasPath(layer.bar - shell, g);
    layer.through = HYDROGEN.map(k => Math.exp(-2 * k * km));
  }
  return { cover: out, layers, tau: HYDROGEN[1] * gasPath(shell, g) };
}
