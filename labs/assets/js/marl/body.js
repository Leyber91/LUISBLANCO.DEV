// Marl's shape, built every frame from the movement: one hide draped over a keel, six limbs, a frill, and the stone.
// One buffer of points for everything, so the shadow, the reflection and the picture draw the same animal.
import { N, S } from './sim.js';
import { MARL, limbsOf, section } from './form.js';

export const F = 12;                       // position 3, normal 3, uv 2, shade, wet, kind, extra
const GA = 116, GB = 90, AR = 18, FL = 300, FW = 14, SU = 22, SV = 14;
const nh = GA * GB, nl = MARL.limbs.length * N * AR, ns = SU * SV, nf = FL * FW;
export const COUNT = nh + nl + ns + nf;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const BR = 0.64;                           // how much of the way round is back and flank; the rest turns under
/** Where a band of frill is rooted: k runs 0 to 1 along it. Gives a, the signed b of the hide there, and how wide the band is. */
const rootOf = (h, k) => {
  const P = h.path, n = P.length - 1, u = clamp(k) * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, at = j => P[clamp(j, 0, n)], [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return q.map((_, c) => 0.5 * (2 * q[c] + (r[c] - p[c]) * t + (2 * p[c] - 5 * q[c] + 4 * r[c] - s[c]) * t * t + (3 * q[c] - p[c] - 3 * r[c] + s[c]) * t * t * t));
};
const seat = h => h.seat || (h.seat = Array.from({ length: 64 }, (_, i) => rootOf(h, i / 63)));
/** A point of the hide. a: along the keel, 0 rear to 1 front. b: round it, 0 on the back, 0.64 at the hem, 1 under the belly; its sign is the flank. */
export function shell(M, limbs, a, b, o) {
  const c = section(M, a), sd = b < 0 ? -1 : 1, s = Math.abs(b), end = a < 0.07 ? (0.07 - a) / 0.07 : a > 0.84 ? (a - 0.84) / 0.16 : 0, shut = Math.sqrt(Math.max(0, 1 - end * end)), open = sm(0.70, 1, a), cap = a > 0.5 ? mix(shut, 1, 0.93) : shut;
  const mid = mix(c.B, c.T, 0.45), T = mid + (c.T - mid) * shut, B = mid + (c.B - mid) * shut, W = c.W * cap;
  // a solid body: back and flank down to a soft edge, then round and under. The edge wanders, lower on one flank
  const drop = (sd < 0 ? M.hem[0] : M.hem[1]) * (1 + 0.30 * Math.sin(a * 13 + sd * 1.9) + 0.13 * Math.sin(a * 41 + sd)) * shut * sm(0, 0.22, a) * sm(1, 0.72, a), edge = mix(B, T, 0.30) - drop * 0.32, hem = B - drop * 0.20;
  const t = Math.min(1, s / BR), q = Math.max(0, (s - BR) / (1 - BR)), un = q * Math.PI / 2, f = c.f;
  let r = W * (Math.pow(t, 0.92) + 0.05 * Math.sin(Math.PI * t)) * Math.cos(un), y = q > 0 ? mix(edge, hem, Math.sin(un)) : mix(T, edge, Math.pow(t, M.slope)), d = 0;
  // the open hem: it sags at the sides, and its edge hangs in uneven drips towards the water
  const wv = sd * r, bead = (at, w, h) => { const x = Math.min(1, Math.abs(wv - at) / w); return h * Math.pow(1 - x * x, 0.95); }, drip = 0.12 + 0.07 * Math.sin(wv * 3.1 + 0.6) + bead(-0.52, 0.26, 0.36) + bead(-0.06, 0.20, 0.15) + bead(0.36, 0.22, 0.27) + bead(0.78, 0.20, 0.16), hang = Math.pow(open, 2) * 0.22 * t * t + Math.pow(sm(0.84, 1, a), 1.6) * Math.max(0.02, drip * 0.85);
  y -= hang;
  const top = sm(0.7, 0.1, t), low = sm(0.25, 1, t) * (1 - 0.7 * sm(0, 0.6, q)), e = t + q * 0.6;
  d += Math.exp(-((r / 0.10) ** 2)) * (0.020 + 0.034 * Math.sin(f * 7.1 + 0.9 * Math.sin(f * 2.7))) * top * cap;       // the keel's uneven knuckles
  d -= 0.045 * Math.exp(-(((r - 0.26) / 0.13) ** 2)) * top * cap;
  o.w = 0;
  for (let i = 0; i < limbs.length; i++) {
    const l = limbs[i]; let w = 0;
    if (l.s === sd) { const g = l.walk ? 0.30 + l.rad * 0.85 : 0.20, u = (f - l.f) / g, v = (t - (l.walk ? 0.94 : 0.86)) / (l.walk ? 0.38 : 0.30), z = u * u + v * v; w = Math.exp(-z) * cap * (1 - sm(0, 0.8, q)); d += w * (l.walk ? 0.03 + l.rad * 0.30 : 0.02); }
    o.s[i] = w; o.w = Math.max(o.w, w);
  }
  // it hangs from the back in long folds that gather towards the hem
  const fold = Math.pow(0.5 + 0.5 * Math.sin(f * 7.5 + sd * 1.1 + 1.5 * Math.sin(f * 2.6 + sd) + 1.2 * t), 1.5);
  d += low * (1 - 0.7 * o.w) * (0.085 * fold - 0.040) * cap;
  d += 0.012 * Math.sin(f * 13 + 2 * Math.sin(r * 7)) * Math.sin(r * 11 + 1.7 * Math.sin(f * 6)) * cap;
  // the edge is a thick roll of flesh with a crease under it, fuller in some places than in others
  const lip = cap * sm(0.97, 0.80, a) * (1 - 0.5 * o.w) * (0.65 + 0.35 * Math.sin(f * 4.3 + sd * 2)); d += lip * (0.075 * Math.exp(-(((e - 0.96) / 0.085) ** 2)) - 0.055 * Math.exp(-(((e - 1.15) / 0.075) ** 2)));
  // each band of frill grows out of a groove between two soft ridges of hide
  if (q === 0) for (const h of M.bands) { let z = 9; for (const p of seat(h)) z = Math.min(z, Math.hypot((p[0] - a) * 5.5, (p[1] - b) * 1.4)); z /= 0.045; d += (1 - open) * (0.034 * Math.exp(-((z - 1.6) ** 2)) - 0.030 * Math.exp(-z * z)); }
  if (a > 0.7) d *= mix(1, 0.30 * shut, open);
  const an = (t * 1.45 + q * 1.69) * mix(1, q > 0 ? 1 : 0.35, open); o.n[0] = sd * Math.sin(an); o.n[1] = Math.cos(an); o.n[2] = (a > 0.84 ? (a - 0.84) * 3 : a < 0.08 ? (a - 0.08) * 8 : 0);
  o.p[0] = c.x + sd * r + o.n[0] * d; o.p[1] = y + o.n[1] * d; o.p[2] = f + o.n[2] * d;
  o.dark = (1 - 0.50 * sm(0.0, 0.7, q)) * (1 - 0.45 * lip * Math.exp(-(((e - 1.15) / 0.08) ** 2))) * (1 - 0.62 * low * (1 - fold)); o.low = low; o.cap = cap; o.v = t * (W + T - edge) + q * W;
  return o;
}

/** How much a place on the hide takes part in two slow movements. gather: the front hem drawn up off the water. flank: the side that fills with each breath. */
const soft = (a, b) => { const t = Math.min(1, Math.abs(b) / BR); return { gather: sm(0.45, 0.75, a) * sm(0.10, 0.85, t), flank: Math.sign(b) * sm(0.08, 0.36, a) * sm(0.86, 0.52, a) * sm(0.05, 0.55, t) * sm(1.45, 0.75, Math.abs(b) / BR) }; };
const BREATH = 0.055, LATE = 0.55;         // how far the flank goes out, and how much later the front fills than the rear

export function body(M = MARL) {
  const v = new Float32Array(COUNT * F), idx = [], limbs = limbsOf(M), o = { p: [0, 0, 0], n: [0, 0, 0], s: new Float32Array(6), w: 0, dark: 0, low: 0, v: 0 };
  const base = new Float32Array(nh * 3), wt = new Float32Array(nh * 6), hem = new Float32Array(nh), gather = new Float64Array(nh), flank = new Float64Array(nh * 2);
  for (let j = 0; j < GB; j++) for (let i = 0; i < GA; i++) {
    const e = i / (GA - 1), a = 0.5 - 0.5 * Math.cos(Math.PI * mix(e, Math.acos(1 - 2 * e) / Math.PI, 0.72)), k = j * GA + i, c = k * F;      // points gather at both ends, where the hide closes
    shell(M, limbs, a, j / (GB - 1) * 2 - 1, o); base.set(o.p, k * 3); wt.set(o.s, k * 6); hem[k] = o.low;
    { const w = soft(a, j / (GB - 1) * 2 - 1); gather[k] = w.gather; flank[k * 2] = BREATH * w.flank * Math.cos(LATE * o.p[2]); flank[k * 2 + 1] = -BREATH * w.flank * Math.sin(LATE * o.p[2]); }
    v[c + 6] = (o.p[2] + (a > 0.5 ? 1 : -1) * (1 - o.cap) * 0.55) * 0.62; v[c + 7] = o.v * 0.62; v[c + 8] = clamp(o.dark, 0.06, 1); v[c + 10] = 0; v[c + 11] = o.w;
    if (i < GA - 1 && j < GB - 1) idx.push(k, k + 1, k + GA, k + 1, k + GA + 1, k + GA);
  }
  // which way the hide faces at rest, and which of its points lie near the root of a limb
  const face = new Float32Array(nh * 3), by = [];
  for (let j = 0; j < GB; j++) for (let i = 0; i < GA; i++) {
    const k = j * GA + i, l = (k - (i ? 1 : 0)) * 3, h = (k + (i < GA - 1 ? 1 : 0)) * 3, u = (k - (j ? GA : 0)) * 3, d = (k + (j < GB - 1 ? GA : 0)) * 3, p = [0, 1, 2].map(x => base[h + x] - base[l + x]), g = [0, 1, 2].map(x => base[d + x] - base[u + x]);
    const x = g[2] * p[1] - g[1] * p[2], y = g[0] * p[2] - g[2] * p[0], z = g[1] * p[0] - g[0] * p[1], n = Math.hypot(x, y, z) || 1; face.set([x / n, y / n, z / n], k * 3);
    limbs.forEach((l, q) => { if (Math.abs(base[k * 3 + 2] - l.f) < 0.45 + l.rad * 1.6 && (base[k * 3] - section(M, l.a).x) * l.s > -0.25 && base[k * 3 + 1] < l.u + 0.35 + l.rad * 1.5) by.push(k, q); });
  }
  const L0 = nh; for (let l = 0; l < limbs.length; l++) for (let i = 0; i < N - 1; i++) for (let a = 0; a < AR - 1; a++) { const k = L0 + (l * N + i) * AR + a; idx.push(k, k + AR, k + 1, k + 1, k + AR, k + AR + 1); }
  const S0 = nh + nl; for (let j = 0; j < SV - 1; j++) for (let i = 0; i < SU - 1; i++) { const k = S0 + j * SU + i; idx.push(k, k + 1, k + SU, k + 1, k + SU + 1, k + SU); }
  const cuts = new Set(); { let i = -1; for (const h of M.bands) cuts.add(i += h.n); }
  const solid = idx.length, F0 = S0 + ns; for (let e = 0; e < FW - 1; e++) for (let i = 0; i < FL - 1; i++) { if (cuts.has(i)) continue; const k = F0 + e * FL + i; idx.push(k, k + 1, k + FL, k + 1, k + FL + 1, k + FL); }
  // the frill's root lines, once: where each point sits, which way it stands off the hide, and which way its folds swing
  const root = new Float32Array(FL * 3), way = new Float32Array(FL * 9), rs = new Float32Array(FL * 6), arc = new Float32Array(FL), along = new Float32Array(FL), wide = new Float32Array(FL), lobe = new Float32Array(FL * 5), lane = new Float64Array(FL), pull = new Float64Array(FL * 3);
  const norm = q => { const n = Math.hypot(...q) || 1; return q.map(x => x / n); }, dotv = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  { let i0 = 0; for (const h of M.bands) {
    const at = k => { const [a, b, w] = rootOf(h, k); shell(M, limbs, a, b, o); return [...o.p, w]; };
    const go = [0]; for (let i = 1; i < 200; i++) { const p = at(i / 199), l = at((i - 1) / 199); go.push(go[i - 1] + Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) * (0.75 + 1.1 * Math.max(0, p[3]))); }
    for (let i = 0, g = 1; i < h.n; i++) { const w = go[199] * i / (h.n - 1); while (g < 199 && go[g] < w) g++; const k = (g - 1 + clamp((w - go[g - 1]) / Math.max(1e-6, go[g] - go[g - 1]))) / 199, j = i0 + i, p = at(k); wide[j] = p.pop(); root.set(p, j * 3); { const [a, b] = rootOf(h, k), w = soft(a, b); pull.set([w.gather, BREATH * w.flank * Math.cos(LATE * p[2]), -BREATH * w.flank * Math.sin(LATE * p[2])], j * 3); } rs.set(o.s, j * 6); along[j] = k; arc[j] = i ? arc[j - 1] + Math.hypot(...p.map((x, q) => x - root[j * 3 - 3 + q])) : 0; }
    // folds of clearly different size; one in five or so is long and trails back
    { const LONG = [0.42, 0.26, 0.62, 0.34, 0.86, 0.24, 0.50, 0.30, 0.74, 0.40, 0.28, 0.98], TALL = [0.70, 0.45, 1.10, 0.62, 1.30, 0.42, 0.90, 0.55, 1.45, 0.75, 0.50, 1.20], BACK = [0, 0, 0.35, 0, 1, 0, 0.2, 0, 1, 0, 0, 0.7];
      for (let i = 0, e = 0, at0 = 0; i < h.n; i++) { const j = i0 + i, small = clamp(wide[j] / 0.36, 0.85, 1); let len = LONG[e % 12] * small; if (arc[j] > at0 + len) { at0 += len; e++; len = LONG[e % 12] * small; } lobe.set([(arc[j] - at0) / len, len, TALL[e % 12], BACK[e % 12] * sm(0.20, 0.34, wide[j]), e], j * 5); } }
    for (let i = 0; i < h.n; i++) {
      const j = i0 + i, u = i0 + Math.max(0, i - 9), v2 = i0 + Math.min(h.n - 1, i + 9), k = along[j], tg = norm([0, 1, 2].map(q => root[v2 * 3 + q] - root[u * 3 + q]));
      const [a, b] = rootOf(h, k); shell(M, limbs, a, b, o); const p = [...o.p], c0 = section(M, a); let n = norm([p[0] - c0.x, (p[1] - c0.B) * 0.8 + 0.12, Math.max(0, a - 0.86) * 5]); if (n[1] < -0.2) n = n.map(x => -x);
      let w = [n[0] * h.off, n[1] * h.off + h.up, n[2] * h.off]; const c = dotv(w, tg); w = norm(w.map((x, q) => x - tg[q] * c)); way.set([...w, ...norm(cross(w, tg)), ...tg], j * 9);
    }
    i0 += h.n;
  } }
  const stoneR = new Float32Array(ns); for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) { const a = i / (SU - 1) * 6.28319, b = j / (SV - 1) * Math.PI; stoneR[j * SU + i] = 1 + 0.10 * Math.sin(2 * a + 1) * Math.sin(b) + 0.07 * Math.sin(3 * a + b * 4) * Math.sin(b) + 0.05 * Math.cos(b * 5); }

  function grid(from, w, h, out = 1) {                       // normals from the neighbours
    const W = w * F;
    for (let j = 0; j < h; j++) {
      const up = j ? W : 0, dn = j < h - 1 ? W : 0; let k = (from + j * w) * F;
      for (let i = 0; i < w; i++, k += F) {
        const l = i ? k - F : k, r = i < w - 1 ? k + F : k, u = k - up, d = k + dn;
        const ax = v[r] - v[l], ay = v[r + 1] - v[l + 1], az = v[r + 2] - v[l + 2], bx = v[d] - v[u], by = v[d + 1] - v[u + 1], bz = v[d + 2] - v[u + 2];
        const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, n = out / (Math.sqrt(x * x + y * y + z * z) || 1);
        v[k + 3] = x * n; v[k + 4] = y * n; v[k + 5] = z * n;
      }
    }
  }

  // everything about a point that never changes, worked out once: the frame only adds and multiplies
  const back = section(M, 0.42).f, front = section(M, 0.97).f, leanW = new Float64Array(nh), wob = new Float64Array(nh * 2);
  for (let k = 0; k < nh; k++) { const r = base[k * 3], f = base[k * 3 + 2], p = f * 3 + r * 2; leanW[k] = sm(back, front, f); wob[k * 2] = 0.010 * hem[k] * Math.cos(p); wob[k * 2 + 1] = 0.010 * hem[k] * Math.sin(p); }
  const tails = new Float64Array(by.length / 2); for (let j = 0; j < tails.length; j++) tails[j] = sm(front + 0.10, front - 0.55, base[by[j * 2] * 3 + 2]);
  const near8 = Int32Array.from(by), CA = new Float64Array(AR), SA = new Float64Array(AR), knot = new Float64Array(limbs.length * N * AR);
  for (let q = 0; q < AR; q++) { const A = q / (AR - 1) * 6.28319; CA[q] = Math.cos(A); SA[q] = Math.sin(A); for (let l = 0; l < limbs.length; l++) for (let i = 0; i < N; i++) knot[(l * N + i) * AR + q] = 0.05 * Math.sin(A * 3 + i / (N - 1) * 9 + l); }
  const Q9 = new Float64Array(FW), Q8 = new Float64Array(FW), leaf = new Float64Array(FL * 4);      // leaf: across the lobe, how round, how far from the ends, its small wave
  for (let e = 0; e < FW; e++) { Q9[e] = Math.pow(e / (FW - 1), 0.9); Q8[e] = Math.pow(e / (FW - 1), 0.8); }
  for (let j = 0; j < FL; j++) { const fr = clamp(lobe[j * 5]), th = Math.PI * (fr / 0.88 - 0.5), k = along[j]; leaf.set([fr < 0.88 ? Math.sin(th) : 1 - 2 * sm(0.88, 1, fr), fr < 0.88 ? Math.pow(Math.max(0, Math.cos(th)), 0.90) : 0, Math.pow(sm(0, 0.13, k) * sm(1, 0.80, k), 0.8), Math.sin(fr * 6.283 + 1)], j * 4); lane[j] = lobe[j * 5 + 4] + sm(0.88, 1, fr); }

  const heed = M.bands.map(() => ({ k: 0.15, t: -1, age: 9, amp: 0, on: false }));      // where along each band it is attending, and the rise that runs out from there

  function build(m) {
    const lag = (m.b.sag - m.b.y) / S, t = m.t, lift = m.limbs.map(l => l.walk ? 0.26 * l.lift - 0.04 * (1 - l.load) : 0.08 * l.bend);
    const cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), B = m.b;      // m.world, written out: it runs for every point
    const put = (c, r, u, f) => { const k = sm(m.back, m.front, f), R = r + B.nr * k, D = f + B.nf * k; v[c] = m.x + S * (R * cy + D * sy); v[c + 1] = S * (u + B.nu * k + f * B.pitch + r * B.roll) + B.y; v[c + 2] = m.z + S * (D * cy - R * sy); };
    const by0 = t * 1.42 + 0.5 * Math.sin(t * 0.31), deep = 0.80 + 0.20 * Math.sin(t * 0.23 + 1), sB = (Math.sin(by0) + 0.18 * Math.sin(2 * by0)) * deep, cB = (Math.cos(by0) + 0.18 * Math.cos(2 * by0)) * deep;      // in a little faster than out
    const air = 0.008 * sB, st2 = Math.sin(t * 2.1), ct2 = Math.cos(t * 2.1), [l0, l1, l2, l3, l4, l5] = lift;
    let dip = -9;
    for (let k = 0; k < nh; k++) {
      const b = k * 3, w = k * 6, c = k * F; const up = lag * hem[k] * 1.25 + wt[w] * l0 + wt[w + 1] * l1 + wt[w + 2] * l2 + wt[w + 3] * l3 + wt[w + 4] * l4 + wt[w + 5] * l5 + st2 * wob[k * 2] + ct2 * wob[k * 2 + 1];
      const r = base[b] * (1 + air) + sB * flank[k * 2] + cB * flank[k * 2 + 1], f = base[b + 2], q = leanW[k], R = r + B.nr * q, D = f + B.nf * q, y = S * (base[b + 1] + up + B.nu * q + f * B.pitch + r * B.roll) + B.y;
      v[c] = m.x + S * (R * cy + D * sy); v[c + 1] = y; v[c + 2] = m.z + S * (D * cy - R * sy);
      if (gather[k] > 0.5) { const n = (-0.012 - y) / gather[k]; if (n > dip) dip = n; }
    }
    // the front hem gathers up by what its lowest drip needs, so one drip touches the water and the rest hang clear
    const draw = 0.5 * (dip + Math.sqrt(dip * dip + 0.0036));
    for (let k = 0, c = 0; k < nh; k++, c += F) { const y = v[c + 1] += draw * gather[k]; v[c + 9] = y > 1.25 * S ? 0 : sm(1.25, 0.75, y / S); }
    // the body grows into each limb: hide swells to meet it, wherever the limb now is, and gathers in folds round the root
    for (let j = 0; j < near8.length; j += 2) {
      const k = near8[j], L = m.limbs[near8[j + 1]], P = L.at, r2 = L.rad2, c = k * F, K = S * (0.20 + L.rad * 0.85), X = v[c], Y = v[c + 1], Z = v[c + 2]; let near = K;
      for (let i = 2; i < 18; i += 2) { const x = X - P[i * 3], y = Y - P[i * 3 + 1], z = Z - P[i * 3 + 2], d2 = x * x + y * y + z * z, g = near + r2[i]; if (d2 < g * g) near = Math.sqrt(d2) - r2[i]; }
      if (near >= K) continue;
      const h = near > 0 ? (1 - near / K) ** 2 : clamp(1 + near / (L.rad * S * 0.9)), a = tails[j >> 1] * (h * K * 0.36 + (near > 0 ? 0.018 * L.rad * 4 * Math.sin(near / K * 17) * h * (1 - h) * 4 : 0)), n = k * 3, x = face[n], z = face[n + 2];
      v[c] += (x * cy + z * sy) * a; v[c + 1] += face[n + 1] * a; v[c + 2] += (z * cy - x * sy) * a;
    }
    grid(0, GA, GB, -1);
    for (let l = 0; l < m.limbs.length; l++) {
      const L = m.limbs[l], P = L.at; let ux = 0, uy = 1, uz = 0.01;
      for (let i = 0; i < N; i++) {
        const a = Math.max(0, i - 1) * 3, b = Math.min(N - 1, i + 1) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const tn = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tn; ty /= tn; tz /= tn;
        const d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; const un = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= un; uy /= un; uz /= un;
        const bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux, s = i / (N - 1), flat = L.walk ? 0 : 0.14 * sm(0.74, 0.92, s), g0 = Math.max(0, i - 2) * 3, g1 = Math.min(N - 1, i + 2) * 3, kx = P[g0] + P[g1] - 2 * P[i * 3], ky = P[g0 + 1] + P[g1 + 1] - 2 * P[i * 3 + 1], kz = P[g0 + 2] + P[g1 + 2] - 2 * P[i * 3 + 2], kl = Math.sqrt(kx * kx + ky * ky + kz * kz), bend = Math.min(1, kl / (tn * 0.5)), kn = kl || 1, ripple = Math.sin(s * L.L * 26 + l);
        const sr = i < N - 1 ? (L.rad2[i + 1] - L.rad2[Math.max(0, i - 1)]) / tn : -4, sl = 1 / Math.sqrt(1 + sr * sr), R0 = L.rad2[i], sk = clamp(0.55 + s * 3), ring = (l * N + i) * AR;
        const o = i === N - 1 ? 0.68 : 0, px = mix(P[i * 3], P[a], o), py = mix(P[i * 3 + 1], P[a + 1], o), pz = mix(P[i * 3 + 2], P[a + 2], o);      // the last ring closes early, so the end is round
        for (let q = 0; q < AR; q++) {
          const ca = CA[q], sa = SA[q], c = (L0 + ring + q) * F, nx = ux * ca + bx * sa, ny = uy * ca + by * sa, nz = uz * ca + bz * sa, inn = Math.max(0, (nx * kx + ny * ky + nz * kz) / kn) * bend, R = R0 * (1 + (0.020 + 0.11 * inn) * ripple - 0.05 * inn + knot[ring + q]), ru = R * (1 - flat), rb = R * (1 + flat * 0.7);
          v[c] = px + ux * ca * ru + bx * sa * rb; v[c + 1] = Math.max(0.004, py + uy * ca * ru + by * sa * rb); v[c + 2] = pz + uz * ca * ru + bz * sa * rb;
          v[c + 3] = (nx - tx * sr) * sl; v[c + 4] = (ny - ty * sr) * sl; v[c + 5] = (nz - tz * sr) * sl;
          v[c + 6] = s * L.L * 0.95; v[c + 7] = Math.abs(q / (AR - 1) * 2 - 1) * (L.walk ? 0.62 : 0.40) + l * 0.31;
          v[c + 8] = sk * (0.72 + 0.28 * ny) * (1 - 0.35 * inn * (0.5 - 0.5 * ripple)); v[c + 9] = clamp(sm(0.85, 0.15, v[c + 1]) + (L.walk ? 0 : 0.10 * s)); v[c + 10] = 1; v[c + 11] = L.walk ? s : 1 + s;
        }
      }
    }
    const st = m.stone, cr = Math.cos(st.roll), sr = Math.sin(st.roll);
    for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) {
      const a = i / (SU - 1) * 6.28319, b = j / (SV - 1) * Math.PI, k = j * SU + i, R = st.r * stoneR[k], c = (S0 + k) * F; let x = Math.sin(b) * Math.cos(a) * R * 1.22, y = Math.cos(b) * R * 0.80, z = Math.sin(b) * Math.sin(a) * R;
      const wx = -st.az, wz = st.ax, d = x * wx + z * wz, y0 = y; y = y0 * cr - d * sr; const e = y0 * sr + d * cr - d; x += wx * e; z += wz * e;      // it rolls the way it is pushed
      v[c] = st.x + x; v[c + 1] = Math.max(-0.05, y + st.r * 0.62); v[c + 2] = st.z + z; v[c + 6] = a * 0.12; v[c + 7] = b * 0.2; v[c + 8] = 0.45 + 0.55 * sm(-0.1, 0.2, y); v[c + 9] = sm(0.3, 0.05, v[c + 1]); v[c + 10] = 2; v[c + 11] = 0;
    }
    grid(S0, SU, SV);
    // the frill: the fold nearest the finger rises and opens like a hand, and the rise runs on along the band
    const K = m.look; let i0 = 0, best = 9;
    M.bands.forEach((h, bi) => {
      const H = heed[bi], dt = H.t < 0 ? 9 : Math.max(0, t - H.t); H.t = t; const heeds = !!m.eye && m.heed > 0; if (heeds && !H.on) H.age = 0; H.on = heeds; H.age += dt; H.amp += ((heeds ? Math.exp(-H.age * 0.45) : 0) - H.amp) * (1 - Math.exp(-dt * (heeds ? 9 : 3.5))); const age = H.age; let to = 0.12 + 0.10 * Math.sin(t * 0.23), dn = 9;
      if (m.eye && m.heed > 0) for (let i = 0; i < h.n; i += 3) { const p = m.world(root[(i0 + i) * 3], 1, root[(i0 + i) * 3 + 2]), d = Math.hypot(p[0] - m.eye[0], p[2] - m.eye[1]); if (d < dn) { dn = d; to = clamp(arc[i0 + i] / arc[i0 + h.n - 1], 0.10, 0.90); } }
      H.k += (to - H.k) * (1 - Math.exp(-dt * 5)); const len = arc[i0 + h.n - 1], Lc = H.k * len, on = clamp((K.lift - 0.45) / 0.55), rest = 1 - 0.75 * (m.finger ? 1 : on);
      for (let i = 0; i < h.n; i++) {
        const j = i0 + i, b = j * 9, L = arc[j], off = Math.abs(L - Lc), ends = leaf[j * 4 + 2];
        const run = Math.exp(-(((off - age * 1.15) / 0.30) ** 2)) * H.amp, near = Math.exp(-((off / 0.36) ** 2)) * on, tu = t * 0.19 - lane[j] * 0.072, tq = (tu - Math.floor(tu)) / 0.30, stir = tq < 1 ? rest * Math.sin(Math.PI * tq) ** 2 : 0, turn = stir * Math.cos(Math.PI * tq), rise = clamp(near + 0.75 * run + 0.30 * stir + 0.06 * (0.5 + 0.5 * Math.sin(L * 2.3 + t * 0.8)));
        let up = lag * 0.8; for (let q = 0; q < 6; q++) up += rs[j * 6 + q] * lift[q];
        // one round lobe after another, each lying over the next: y runs across a lobe, then slips back quickly underneath
        const o5 = j * 5, long = lobe[o5 + 1], back = lobe[o5 + 3], id = lobe[o5 + 4], y = leaf[j * 4], round = leaf[j * 4 + 1], curl = 0.010 * leaf[j * 4 + 3] * round, petal = Math.sqrt(round) * 1.05 - 0.12 * (1 - round), thin = clamp(wide[j] / 0.25, 0.4, 1), size = lobe[o5 + 2] * (1 + 0.55 * back);
        const wd = wide[j] * size * (0.86 + 0.80 * rise) * ends, sway = (0.030 + 0.05 * back) * Math.sin(t * 1.1 - L * 2.6 + id);
        let r = root[j * 3] + sB * pull[j * 3 + 1] + cB * pull[j * 3 + 2], u = root[j * 3 + 1] + up + draw * pull[j * 3] / S, f = root[j * 3 + 2];
        for (let e = 0; e < FW; e++) {
          const q = e / (FW - 1), ly = (0.60 * rise - (0.62 + 0.35 * back) * (1 - rise) * q); const X = way[b], Y = way[b + 1] + ly, Z = way[b + 2]; if (e) { const st = wd / (FW - 1) * mix(1, 0.08 + 1.04 * Math.pow(round, 0.88), Q8[e]) / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); r += X * st; u += Y * st; f += Z * st; }
          const a1 = ends * Q9[e], w = a1 * ((-0.060 * y + 0.055 * round * q) * thin + sway + q * q * curl), g = a1 * (y * long * 0.36 * petal + 0.17 * size * turn) + back * wide[j] * 1.1 * q * q * round * ends * (1 - 0.5 * rise) + (L - Lc) * 0.75 * near * q, c = (F0 + e * FL + j) * F;
          put(c, r + way[b + 3] * w + way[b + 6] * g, u + way[b + 4] * w + way[b + 7] * g, f + way[b + 5] * w + way[b + 8] * g);
          v[c + 6] = L; v[c + 7] = q; v[c + 8] = K.glow * clamp(near + 0.5 * run); v[c + 9] = near; v[c + 10] = 3; v[c + 11] = ends;
        }
      }
      if (dn < best) { best = dn; const c = (F0 + (FW - 1) * FL + i0 + Math.max(0, along.findIndex((_, i) => arc[i] >= Lc))) * F; m.shine = [v[c], v[c + 1], v[c + 2]]; }
      i0 += h.n;
    });
    if (!m.shine) { const c = (F0 + (FW - 1) * FL + 24) * F; m.shine = [v[c], v[c + 1], v[c + 2]]; }
    grid(F0, FL, FW);
  }
  return { v, idx: new Uint16Array(idx), solid, count: idx.length, build };
}
