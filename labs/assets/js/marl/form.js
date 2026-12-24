// What Marl is made of, as one table. The back is a long keel, swept from the rear (0) to the front (1); hide hangs over it.
// spine rows: forward, sideways, height of the back, half width, height of the belly. All before the size S.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const MARL = {
  // a thin crest near the rear that falls straight into the rear limb (never a neck, never a head), and one long back down to the water
  spine: [[-3.40, 0.66, 2.55, 0.18, 1.80], [-2.75, 0.50, 3.26, 0.17, 1.68], [-1.7, 0.20, 2.78, 0.54, 1.50], [-0.6, 0.00, 2.18, 0.76, 1.32], [0.6, -0.05, 1.82, 0.78, 1.16], [1.62, 0.10, 1.40, 0.82, 1.02], [2.22, 0.26, 1.16, 1.00, 1.03]],
  slope: 1.35, hem: [0.30, 0.72],
  // the frill: one band of folds, round the rim of the open front and then up the far shoulder. path: a, b on the hide and the width there
  bands: [{ path: [[0.90, 0.60, 0.05], [0.975, 0.42, 0.13], [0.985, 0.05, 0.12], [0.97, -0.34, 0.17], [0.86, -0.46, 0.30], [0.62, -0.26, 0.44], [0.40, -0.13, 0.38], [0.20, -0.05, 0.22]], n: 300, s: -1, off: 0.55, up: 0.70 }],
  // a: where along the keel; s: which flank; hr, hf: where the foot likes to stand; knee: how high it arches; out, sweep: how far it bows
  limbs: [
    { a: 0.70, s: -1, hr: -1.70, hf: 1.50, rad: 0.15, knee: 0.02, out: 0.55, sweep: 0.8, walk: true },
    { a: 0.55, s: 1, hr: 2.00, hf: 0.60, rad: 0.27, knee: -0.22, out: 0.60, sweep: 0.8, walk: true },
    { a: 0.36, s: -1, hr: -2.00, hf: -0.90, rad: 0.34, knee: -0.25, out: 0.60, sweep: 0.7, walk: true },
    { a: 0.10, s: 1, hr: 1.25, hf: -3.05, rad: 0.21, knee: -0.10, out: 0.45, sweep: 0.8, walk: true },
    { a: 0.75, s: -1, hr: -0.95, hf: 2.95, rad: 0.145, walk: false },
    { a: 0.78, s: 1, hr: 1.25, hf: 2.85, rad: 0.12, walk: false },
  ],
};

/** The keel at a place along it, smooth through every row. */
export function section(F, a) {
  const n = F.spine.length - 1, u = clamp(a) * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, P = k => F.spine[Math.min(n, Math.max(0, k))];
  const [p, q, r, s] = [P(i - 1), P(i), P(i + 1), P(i + 2)], t2 = t * t, t3 = t2 * t;
  const v = q.map((_, k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t2 + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t3));
  return { f: v[0], x: v[1], T: v[2], W: Math.max(0.02, v[3]), B: Math.min(v[4], v[2] - 0.04) };
}

/** Where each limb leaves the body: under the hem, so no seam is ever seen. */
export const limbsOf = F => F.limbs.map(l => { const c = section(F, l.a); return { ...l, r: c.x + l.s * c.W * (l.walk ? 0.38 : 0.78), f: c.f, u: c.B + (l.walk ? 0.05 + l.rad * 0.4 : 0.26) }; });
