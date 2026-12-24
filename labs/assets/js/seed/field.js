// The rule, once for the processor. The shader in shaders.js says the same thing for the graphics card, and field.test.mjs
// holds the two texts together. A point is folded into a mirror room, moved, turned, and thrown outward by an inversion in a
// sphere; then again, FOLDS times. Every step keeps angles, so the stretch is one number and the distance to the
// surface can be estimated: what is left at the end, divided by the stretch.
export const FOLDS = 8;

export function turn(ax, ay, az, out = new Float32Array(9)) {     // rows of Rz Ry Rx
  const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az);
  out[0] = e * c; out[1] = e * d * b - f * a; out[2] = e * d * a + f * b;
  out[3] = f * c; out[4] = f * d * b + e * a; out[5] = f * d * a - e * b;
  out[6] = -d; out[7] = c * b; out[8] = c * a;
  return out;
}
const tri = (x, c) => { const m = x + c - 4 * c * Math.floor((x + c) / (4 * c)); return Math.abs(m - 2 * c) - c; };   // a mirror room of half size c

export function field(g) {
  const Q = turn(g.ax, g.ay, g.az), { s, cx, cy, cz, jx, jy, jz, w } = g;
  return (x, y, z) => {
    let k = 1;
    for (let i = 0; i < FOLDS; i++) {
      const a = tri(x, cx) + jx, b = tri(y, cy) + jy, c = tri(z, cz) + jz;
      x = Q[0] * a + Q[1] * b + Q[2] * c; y = Q[3] * a + Q[4] * b + Q[5] * c; z = Q[6] * a + Q[7] * b + Q[8] * c;
      const h = s / Math.max(x * x + y * y + z * z, 0.02);
      x *= h; y *= h; z *= h; k *= h;
    }
    const sheet = Math.abs(y), thread = Math.sqrt(y * y + Math.min(x * x, z * z)) - 0.12;
    return 0.3 * (sheet + (thread - sheet) * w) / k;
  };
}

/** Where a point of the world g was while the world was still g0. The eight folds are walked down, each remembering which
 *  mirror it used, and walked back up through the older world by the same mirrors: exact, because every fold can be undone. */
export function carried(g, g0) {
  const Q = turn(g.ax, g.ay, g.az), O = turn(g0.ax, g0.ay, g0.az), C = [g.cx, g.cy, g.cz], C0 = [g0.cx, g0.cy, g0.cz], J = [g.jx, g.jy, g.jz], J0 = [g0.jx, g0.jy, g0.jz];
  return p => {
    const way = [];
    for (let i = 0; i < FOLDS; i++) {
      const n = p.map((x, j) => Math.floor((x + C[j]) / (4 * C[j]))), u = p.map((x, j) => x - C[j] - 4 * C[j] * n[j]), z = u.map(x => (x < 0 ? -1 : 1)), v = u.map((x, j) => Math.abs(x) - C[j] + J[j]);
      p = [0, 3, 6].map(r => Q[r] * v[0] + Q[r + 1] * v[1] + Q[r + 2] * v[2]);
      const r = p[0] * p[0] + p[1] * p[1] + p[2] * p[2]; way.push([n, z, r > 0.02]); p = p.map(x => x * g.s / Math.max(r, 0.02));
    }
    for (let i = FOLDS - 1; i >= 0; i--) {
      const [n, z, out] = way[i], h = out ? g0.s / (p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) : 0.02 / g0.s, w = p.map(x => x * h);
      p = [0, 1, 2].map(j => z[j] * (O[j] * w[0] + O[j + 3] * w[1] + O[j + 6] * w[2] - J0[j] + C0[j]) + C0[j] + 4 * C0[j] * n[j]);
    }
    return p;
  };
}

/** Where a point of the world lies on the skin: folded twice, every wall is the same mirrored room, and the skin is laid on that. */
export function skinAt(g, [x, y, z]) {
  const Q = turn(g.ax, g.ay, g.az), a = tri(x, g.cx) + g.jx, b = tri(y, g.cy) + g.jy, c = tri(z, g.cz) + g.jz;
  x = Q[0] * a + Q[1] * b + Q[2] * c; y = Q[3] * a + Q[4] * b + Q[5] * c; z = Q[6] * a + Q[7] * b + Q[8] * c;
  const h = g.s / Math.max(x * x + y * y + z * z, 0.02);
  return [tri(x * h, g.cx) / g.cx * 0.5 + 0.5, tri(z * h, g.cz) / g.cz * 0.5 + 0.5];
}
