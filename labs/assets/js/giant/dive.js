// The fall into a giant. One table of its air, from which the picture, the instruments and the sound all read.
// The air is a dry adiabat: heat moves only by rising and sinking, so temperature follows pressure alone. Jupiter's is
// checked against the Galileo probe, which measured 429 K at 22 bar, 133 km below 1 bar (Seiff and others 1998).
const GAS = 8.314462, KAPPA = 0.297, GAMMA = 1 / (1 - KAPPA);     // the gas constant; how fast hydrogen warms when squeezed, an average over the fall
export const TOP = 0.5, END = 6.5;                       // bar: above the first cloud, and below the last, where it is as warm as a room
export const PUSH = 5000;                                // Pa. The autopilot holds the wind's push here and so slows as the air thickens
export const RAIL = 0.10, HOLLOW = 1;                    // metres: a rail outside the hull and a hollow inside it. The ship is invented, so these are too
export const SECONDS = 70;                               // what the fall lasts on the page
export const JUPITER_AIR = Object.freeze({ T1: 166, g: 23.1, mu: 0.0023 });   // K at 1 bar; m/s2 near the equator, where the probe went in; kg/mol

/** The air at a pressure in bar. depth: metres below 1 bar, negative above it. */
export function airAt(p, { T1, g, mu } = JUPITER_AIR) {
  const T = T1 * p ** KAPPA;
  return { p, T, c: Math.sqrt(GAMMA * GAS * T / mu), rho: p * 1e5 * mu / (GAS * T), depth: (T - T1) * GAS / (KAPPA * mu * g) };
}
/** The ship in that air: its speed, the note of its rail (a wire sings at a fifth of speed over width), the note of its hollow, and how loud the rail is beside the start, in dB. */
export function shipAt(p, air = JUPITER_AIR) {
  const a = airAt(p, air), speed = Math.sqrt(2 * PUSH / a.rho), top = airAt(TOP, air), first = Math.sqrt(2 * PUSH / top.rho) / top.c;
  return { ...a, speed, rail: 0.2 * speed / RAIL, hollow: a.c / (2 * HOLLOW), loud: 20 * Math.log10(speed / a.c / first) };
}
/** The whole fall: at(t) gives the ship t seconds in, on a page where it lasts `seconds`; faster says how much faster than nature that is. */
export function fall(air = JUPITER_AIR, seconds = SECONDS, steps = 400) {
  const P = Array.from({ length: steps + 1 }, (_, i) => TOP * (END / TOP) ** (i / steps)), s = P.map(p => shipAt(p, air)), when = [0];
  for (let i = 1; i <= steps; i++) when.push(when[i - 1] + (s[i].depth - s[i - 1].depth) * 2 / (s[i].speed + s[i - 1].speed));
  const whole = when[steps];
  return { whole, faster: whole / seconds, at(t) {
    const real = Math.max(0, Math.min(1, t / seconds)) * whole; let a = 0, b = steps;
    while (b - a > 1) { const m = (a + b) >> 1; if (when[m] <= real) a = m; else b = m; }
    return shipAt(P[a] * (P[b] / P[a]) ** ((real - when[a]) / (when[b] - when[a])), air);
  } };
}
/** Where each cloud lies, by standard cloud models: the pressure of its base, in bar, and what it is made of. How high its tallest part stands, in km, is drawn, not known. */
export const DECKS = Object.freeze([{ p: 0.7, of: 'ammonia ice', top: 10.5 }, { p: 2, of: 'ammonium hydrosulphide', top: 15 }, { p: 5, of: 'water', top: 30 }]);
/** The pressure at a height in km above 1 bar: airAt turned round. */
export function barAt(km, { T1, g, mu } = JUPITER_AIR) { return ((T1 - km * 1000 * KAPPA * mu * g / GAS) / T1) ** (1 / KAPPA); }
/** The pressures where each cloud starts and ends, from above. */
export const bands = DECKS.map(d => [barAt(-airAt(d.p).depth / 1000 + d.top), d.p]);
/** One line on where the ship is. */
export function where(p) {
  const i = bands.findIndex(([a, b]) => p >= a && p < b);
  if (p >= END - 0.02) return 'As warm as a room. There is no ground below: the gas only thickens.';
  if (i === 0) return p < 0.56 ? 'Over the first cloud, ammonia ice. The sky is blue for the reason ours is: thin gas scatters blue light most.' : 'In the ammonia cloud, the white one we see from Earth.';
  if (i === 1) return 'Among clouds of ammonium hydrosulphide, a salt of ammonia and hydrogen sulphide.';
  if (i === 2) return 'Over water cloud, the only one here that Earth also has.';
  return p < bands[1][1] ? 'Clear hydrogen, under the first cloud.' : p < bands[2][0] ? 'Clear hydrogen, under the second cloud.' : 'Under the last cloud. Its rain dries up on the way down.';
}
const two = x => Number(x.toPrecision(2)).toLocaleString('en-US');
/** The instruments: three readings, in units a visitor can feel. */
export const readings = s => [`${s.p.toFixed(1)} times the air you breathe`, `${Math.round(s.T - 273.15)} \u00b0C outside`, `sound moves at ${two(s.c)} m/s`];
