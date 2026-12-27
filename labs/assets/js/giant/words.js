// What the page says about a world. The page itself carries these words for its first world, so they can be read before
// anything has loaded; door.test.mjs checks that the two are the same.
import { skyLine, hurry, night } from './giant.js';

export const FIRST = 'TOI-700 d', STEP = 0.6;            // the world a first visit opens on; seconds of screen for one step of the weather
// Only the fields the opening view needs. door.test.mjs checks them and the resulting world against the snapshot.
export const START = Object.freeze({
  name: FIRST, pl_name: FIRST, pl_rade: 1.145, pl_masse: null, pl_eqt: 268.8, pl_orbper: 37.423, pl_orbsmax: 0.1642,
  st_teff: 3459, st_rad: 0.4104, st_mass: 0.417, ecc: 0.042, measuredR: true,
  R: 1.145, Rerr: (0.032 + 0.026) / 2, a: 0.1642, P: 37.423, Ms: 0.417, M: 1.58, Mprov: 'M-R relationship', logL: -1.633, Rs: 0.4104, Teff: 3459, S: 0.85,
});
const fmt = x => Math.round(x).toLocaleString('en-US');

export function what(w) {
  const guess = w.row && w.row.measuredR === false, size = `${guess ? 'About ' : ''}${w.R.toFixed(1)} times as wide as Earth${guess ? ', worked out from its mass' : ''}`, temp = `${fmt(w.Teq)} K`;
  if (w.kind === 'rock') return `${size}, ${temp}${w.locked ? ', one face always to its star' : ''}. ${w.line}`;
  const say = w.real ? `Ours, to check the others by. ${size}.` : w.own ? `${size}, ${temp}. Far from its star, and still hot from its birth.` : w.swings ? `${size}. A stretched orbit takes it from heat to cold and back.` : w.locked ? `${size}, ${temp}, one face always to its star.` : `${size}, ${temp}.`;
  return w.cover ? `${say} ${skyLine(w.cover)}` : say;
}
export const drawn = w => w.kind !== 'rock' ? `Winds ${fmt(Number(hurry(w, STEP).toPrecision(2)))} times faster than nature` : w.deck ? `Invented ${w.cloud ? 'clouds' : 'haze'}, the pattern drawn stronger than an eye would see it` : 'An invented map, with heights drawn taller than real ones';
export function meter(w, yaw, same = false) {
  const s = w.stops + night(w, yaw), a = Math.abs(s).toFixed(1);
  return same ? 'One exposure for every world' : a === '0.0' ? 'Exposure unchanged' : `Exposure ${s > 0 ? 'opened' : 'closed'} ${a} stops`;
}
/** The same world in the other rooms of Exomania. */
export const rooms = name => ({ survey: `exomania-survey.html?p=${encodeURIComponent(name)}`, clocks: `exomania.html?planet=${encodeURIComponent(name)}` });
