import { field, carried } from './field.js';
// How often light may sweep the walls. A wave brightens a place and leaves it, which is one flash there, and more than three
// flashes in a second can start a seizure (WCAG 2.2, 2.3.1). So waves leave at least GAP seconds apart, however fast the
// hand is; the touches in between still feed the skin and still sound.
export const GAP = 0.8;
/** One picture melts into the next. A cut between two worlds changes every point at once, and so does the first noisy frame
 *  of a new view. start() begins a melt; step(dt) says how much of the new picture to lay over what is on screen now, so that
 *  after SECS nothing of the old one is left, at any frame rate and from wherever an unfinished melt had come to. */
export const SECS = 1;
export function melt(secs = SECS) {
  let s = secs; const w = x => { x = Math.min(1, x / secs); return x * x * (3 - 2 * x); };
  return { start() { s = 0; }, step(dt) { if (s >= secs) return 1; const a = w(s); s += dt; const b = w(s); return b >= 1 ? 1 : (b - a) / (1 - a); } };
}
export function calm(gap = GAP) { let last = -Infinity; return t => { if (t - last < gap) return false; last = t; return true; }; }

/** A wall that nears the eye gives way more slowly: how much of its pace the bend keeps when the nearest wall is this far off. */
export const give = near => Math.max(0.02, Math.min(1, (near - 0.008) / 0.04));

/** How far the walls would slide across the picture if the world g became g2, in radians, over twenty rays spread on the
 *  window. A finely marked wall that slides fast turns every point of the screen light and dark many times a second, so the
 *  hand may bend the world only as fast as PACE radians a second of that slide, whatever the world and wherever the eye is. */
export const PACE = 0.13;
/** The flight slides the walls too, and the two add up: while the hand bends the world at full pace the traveller all but waits. */
export const ease = bent => 1 - 0.75 * Math.min(1, bent / PACE);
const RAYS = [-0.75, -0.25, 0.25, 0.75].flatMap(x => [-0.75, -0.4, 0, 0.4, 0.75].map(y => [x, y]));
export function slide(eye, [a, b, c], g, g2, wide = 1, tall = 1, F = 1.05) {
  const f = field(g), back = carried(g, g2); let sum = 0, n = 0;
  for (const [x, y] of RAYS) {
    const u = x * wide, v = y * tall, l = Math.hypot(u, v, F), d = [0, 1, 2].map(i => (a[i] * u + b[i] * v + c[i] * F) / l), at = k => eye.map((p, i) => p + d[i] * k); let k = 0.002;
    for (let i = 0; i < 70 && k < 6; i++) { const h = f(...at(k)); if (h < 0.001 * k + 1e-5) break; k += h * 1.5; }
    if (k >= 6) continue;
    const p = at(k), m = back(p).map((q, i) => q - p[i]), along = m[0] * d[0] + m[1] * d[1] + m[2] * d[2];
    sum += Math.min(1, Math.hypot(...m.map((q, i) => q - along * d[i])) / k); n++;
  }
  return n ? sum / n : 0;
}
