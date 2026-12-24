// Marl's movement. No drawing here. Metres and seconds; y is up, the visitor sits at z = 0 and looks towards -z.
// Six limbs: four that walk, two long ones in front that handle. Never seven, and never a ring around a centre.
import { mulberry32 } from '../kit/rng.js';
import { MARL, limbsOf, section, smooth } from './form.js';

export const N = 44;                 // points along a limb
export const S = 1.28;               // size of the animal
export const HZ = 60;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const spring = (o, k, to, w, z, dt) => { const v = 'v' + k; o[v] = (o[v] || 0) + (w * w * (to - o[k]) - 2 * z * w * (o[v] || 0)) * dt; o[k] += o[v] * dt; };

/** layout: {x, goal: where it stops, start: z where it begins, yaw: how it stands, pool: {x, z, rx, rz}} */
export function marl(layout, seed = 7, form = MARL) {
  const rnd = mulberry32(seed);
  const m = {
    t: 0, form, x: layout.x - Math.tan(layout.yaw) * (layout.goal - layout.start) * 0.55, z: layout.start, yaw: layout.yaw, vx: 0, vz: 0, layout,
    b: { y: 0, roll: 0, pitch: 0, sag: 0, lx: 0, lz: 0, nr: 0, nf: 0, nu: 0 },      // height, lean, and the hide that arrives after the body
    look: { a: 0, lift: 0.35, glow: 0.35 }, want: { a: 0, lift: 0.35, glow: 0.35 },
    surge: 0, idle: 0, act: null, acts: 0, startle: 0, taps: [], finger: null, events: [], lastLift: -1,
    stone: { x: layout.pool.rx * 0.22, z: layout.pool.z - layout.pool.rz * 0.55, r: 0.27, vx: 0, vz: 0, roll: 0, ax: 1, az: 0 },
  };
  // the front of the back can lean by itself: with no face, that is how it says where it looks
  const c0 = section(form, 0.42).f, c1 = section(form, 0.97).f;
  m.world = (r, u, f) => {
    const c = Math.cos(m.yaw), s = Math.sin(m.yaw), k = smooth(c0, c1, f) * (u < 0.05 ? 0 : 1), R = r + m.b.nr * k, D = f + m.b.nf * k;
    return [m.x + S * (R * c + D * s), S * (u + m.b.nu * k + f * m.b.pitch + r * m.b.roll) + m.b.y, m.z + S * (D * c - R * s)];
  };
  m.front = c1; m.back = c0;
  m.local = (x, z) => {
    const c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = (x - m.x) / S, dz = (z - m.z) / S;
    return [dx * c - dz * s, dx * s + dz * c];
  };
  m.limbs = limbsOf(form).map(d => { const k = layout.stance || 1; return { ...d, hr: d.hr * k, hf: d.walk ? d.hf : d.hf * mix(1, k, 0.55) }; }).map((d, i) => {
    const h = m.world(d.hr, 0, d.hf), k = d.walk ? (rnd() - 0.5) * 0.7 : 0;
    return { ...d, i, L: 1, tip: [h[0], 0, h[2] + k], from: null, p: 1, swing: false, lift: 0, load: 1, bend: 0, goal: null,
      at: new Float32Array(N * 3), v: new Float32Array(N * 3), rad2: new Float32Array(N), stretch: 1, phase: rnd() * 6.28 };
  });
  for (const l of m.limbs) { curve(m, l); l.L = l.stretch * (l.walk ? 1.04 : 1.12); l.at.set(curve(m, l)); radii(l); }
  return m;
}

const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

/** Even steps along a rough path. Fills N points and returns the length. */
function even(path, out) {
  const n = path.length / 3, acc = [0];
  for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(path[i * 3] - path[i * 3 - 3], path[i * 3 + 1] - path[i * 3 - 2], path[i * 3 + 2] - path[i * 3 - 1]));
  const L = acc[n - 1];
  for (let i = 0, j = 1; i < N; i++) {
    const s = L * i / (N - 1);
    while (j < n - 1 && acc[j] < s) j++;
    const t = clamp((s - acc[j - 1]) / Math.max(1e-6, acc[j] - acc[j - 1]));
    for (let k = 0; k < 3; k++) out[i * 3 + k] = mix(path[j * 3 - 3 + k], path[j * 3 + k], t);
  }
  return L;
}

/** Takes the corners out of a limb without moving its ends, and returns its new length. */
function ease(p, n) {
  for (; n > 0; n--) for (let k = 0; k < 3; k++) { let was = p[k]; for (let i = 1; i < N - 1; i++) { const j = i * 3 + k, now = p[j]; p[j] = now * 0.5 + (was + p[j + 3]) * 0.25; was = now; } }
  let L = 0; for (let i = 1; i < N; i++) L += Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]);
  return L;
}

const buf = new Float32Array(N * 3), buf2 = new Float32Array(N * 3);
/** The shape a limb would take if it had no mass. */
function curve(m, l) {
  const R = m.world(l.r, l.u, l.f), side = l.s, out = m.world(l.r + side, l.u, l.f);
  const ox = (out[0] - R[0]) / S, oz = (out[2] - R[2]) / S, path = [];
  if (l.walk) {
    // out from under the hem, down in one sweep like a mangrove root, and the last part lies along the mud
    const T = l.tip, y = T[1] + l.rad * S * 0.42;
    let dx = T[0] - R[0], dz = T[2] - R[2]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const tx = mix(dx, ox, 0.4), tz = mix(dz, oz, 0.4), up = l.lift;
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      path.push(bez(R[0], R[0] + ox * l.out * S, T[0] - tx * l.sweep * S, T[0], t), bez(R[1], R[1] + (l.knee + 0.40 * up) * S, y + (0.95 - 0.62 * l.sweep + 0.25 * up) * S, y, t), bez(R[2], R[2] + oz * l.out * S, T[2] - tz * l.sweep * S, T[2], t));
    }
    const tail = (0.45 + 0.75 * l.sweep) * S, w = 0.9 * Math.sin(l.phase);
    for (let i = 1; i <= 9; i++) {
      const q = i / 9, a = w * q * 1.3, c = Math.cos(a), s = Math.sin(a), k = path.length;
      path.push(path[k - 3] + (tx * c - tz * s) * tail / 9 * (1 - 0.6 * up), Math.max(l.rad * 0.12, path[k - 2] - (0.012 + 0.10 * up * (1 - q)) * S), path[k - 1] + (tz * c + tx * s) * tail / 9 * (1 - 0.6 * up));
    }
    l.stretch = even(path, buf) / l.L;
    return buf;
  }
  // at rest a long limb hangs forward and lies on the mud; a reach unrolls it from the base outwards
  const sway = Math.sin(m.t * 0.7 + l.phase) * 0.06, fw = m.world(l.r, l.u, l.f + 1), fx = (fw[0] - R[0]) / S, fz = (fw[2] - R[2]) / S;
  const T = m.world(l.hr + sway, 0.12, l.hf), K = m.world(l.hr * 1.15, 0.10, l.hf - 0.85);
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    path.push(bez(R[0], R[0] + (fx * 0.35 + ox * 0.55) * S, K[0], T[0], t), bez(R[1], R[1] + 0.10 * S, K[1] + 0.16 * S, T[1], t), bez(R[2], R[2] + (fz * 0.35 + oz * 0.55) * S, K[2], T[2], t));
  }
  // the end lies on the mud with its weight, in one lazy bend, and only the last hand's breadth is off the ground
  let x = T[0], y = T[1], z = T[2];
  for (let i = 1; i <= 20; i++) {
    const q = i / 20, w = 0.75 - 1.9 * q * (l.s < 0 ? -0.55 : 1) + 0.10 * Math.sin(m.t * 0.6 + l.phase) * q, st = 0.042 * S; x += (fx * Math.cos(w) + fz * Math.sin(w)) * st; z += (fz * Math.cos(w) - fx * Math.sin(w)) * st;
    y += (l.rad * 0.55 * S + 0.07 * S * smooth(0.80, 1, q) - y) * 0.45; path.push(x, y, z);
  }
  let La = even(path, buf); La = ease(buf, 10);
  if (l.bend <= 0 || !l.goal) { l.stretch = La / l.L; return buf; }
  const G = l.goal, p2 = [], dx = G[0] - R[0], dz = G[2] - R[2], d = Math.hypot(dx, dz) || 1, hx = dx / d, hz = dz / d, bow = l.s * 0.42 * S;
  // the weight hangs in the bend: out from the hide, down in one sag, then the last part lies along the water and its end curls and feels
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    p2.push(bez(R[0], R[0] + hx * d * 0.20 + ox * 0.62 * S, G[0] - hx * d * 0.30 - hz * bow, G[0], t), bez(R[1], R[1] + 0.22 * S, G[1] + 0.34 * S, G[1], t), bez(R[2], R[2] + hz * d * 0.20 + oz * 0.62 * S, G[2] - hz * d * 0.30 + hx * bow, G[2], t));
  }
  for (let i = 1, a = -0.10, x = G[0], y = G[1], z = G[2]; i <= 12; i++) {
    const q = i / 12; a += (0.02 + 0.13 * q) * (1 + 0.45 * Math.sin(m.t * 2.3 + l.phase)); const w = 0.5 * Math.sin(m.t * 1.4 + l.phase * 2) * q, h = 0.052 * S;
    x += (hx * Math.cos(w) - hz * Math.sin(w)) * Math.cos(a) * h; z += (hz * Math.cos(w) + hx * Math.sin(w)) * Math.cos(a) * h; y += Math.sin(a) * h; p2.push(x, Math.max(0.03, y), z);
  }
  even(p2, buf2); const Lb = ease(buf2, 5), la = La / (N - 1), lb = Lb / (N - 1);
  let px = R[0], py = R[1], pz = R[2], total = 0, qx = px, qy = py, qz = pz, sx = buf2[0], sy = buf2[1], sz = buf2[2];
  for (let i = 1; i < N; i++) {
    const s = i / (N - 1), w = smooth(0, 1, (l.bend * 1.4 - s) / 0.4), j = i * 3;
    const ax = (buf[j] - qx) / la, ay = (buf[j + 1] - qy) / la, az = (buf[j + 2] - qz) / la; qx = buf[j]; qy = buf[j + 1]; qz = buf[j + 2];
    const bx = (buf2[j] - sx) / lb, by = (buf2[j + 1] - sy) / lb, bz = (buf2[j + 2] - sz) / lb; sx = buf2[j]; sy = buf2[j + 1]; sz = buf2[j + 2];
    let ux = mix(ax, bx, w), uy = mix(ay, by, w), uz = mix(az, bz, w); const n = Math.hypot(ux, uy, uz) || 1, len = mix(la, lb, w);
    if (w < 1) { ux /= n; uy /= n; uz /= n; }
    px += ux * len; py += uy * len; pz += uz * len; total += len;
    buf[j] = px; buf[j + 1] = Math.max(py, 0.02); buf[j + 2] = pz;
  }
  l.stretch = total / l.L;
  return buf;
}

/** A longer limb is a thinner one: its volume holds. A walking limb is thick at the hide, lean in the middle and spreads where it stands. */
function radii(l) {
  const k = 1 / Math.sqrt(clamp(l.stretch, 0.6, 1.7));
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1), cap = i === N - 1 ? 0 : i === N - 2 ? 0.76 : i === N - 3 ? 0.95 : 1;
    const w = (l.walk ? mix(0.74, 1, smooth(0, 0.16, s)) : 1) * (l.walk ? 1.15 - 0.55 * smooth(0, 0.60, s) + 0.10 * smooth(0.55, 0.75, s) - 0.30 * smooth(0.72, 1, s) : 1.25 - 0.80 * Math.pow(s, 0.55) + 0.16 * smooth(0.74, 0.97, s));
    l.rad2[i] = l.rad * S * k * w * cap;
  }
}

export const tipOf = l => [l.at[N * 3 - 3], l.at[N * 3 - 2], l.at[N * 3 - 1]];
const away = (l, p) => { const t = tipOf(l); return Math.hypot(t[0] - p[0], t[2] - p[1]); };
const nearest = (m, p) => m.limbs.filter(l => !l.walk).sort((a, b) => away(a, p) - away(b, p))[0];

/** The visitor's finger on the water. p = [x, z] on the ground, or null when it leaves. */
export function touch(m, p, down = false) {
  if (!p) { m.finger = null; return; }
  if (down) {
    m.taps = m.taps.filter(t => m.t - t < 1.1); m.taps.push(m.t);
    m.events.push({ k: 'ripple', x: p[0], z: p[1], a: 1 });
    if (m.taps.length >= 4) { m.startle = 1; m.taps = []; }
    m.act = { k: 'finger', l: nearest(m, p), t: 0, wait: m.startle ? 1.6 : 0.40, p };
  }
  m.finger = p; m.idle = 0;
}

/** What it does by itself: tap the near edge, then push the stone, then tap again. */
function decide(m, calm) {
  const P = m.layout.pool;
  if (m.act || m.idle < (m.acts ? 4 : 2.2) || !m.arrived || calm) return;
  const n = m.acts++;
  m.idle = 0;
  if (n % 2 === 0) {
    const p = [P.x + (n % 4 ? -0.55 : 0.4), P.z + P.rz * 0.30];
    m.act = { k: 'tap', p, l: nearest(m, p), t: 0, wait: 0.75, hits: 0 };
  } else m.act = { k: 'push', l: nearest(m, [m.stone.x, m.stone.z]), t: 0, wait: 0.75, d: m.stone.x > P.rx * 0.42 ? -1 : 1, x0: m.stone.x, z0: m.stone.z };
}

function handle(m, dt) {
  const a = m.act;
  for (const l of m.limbs) if (!l.walk && (!a || a.l !== l)) { l.bend = Math.max(0, l.bend - dt * 0.75); if (l.bend === 0) l.goal = null; }
  if (!a) return;
  a.t += dt;
  const l = a.l, t = a.t - a.wait; let g = null, done = false, dip = 0.16;
  if (a.k === 'finger') {
    if (m.finger) a.p = m.finger; else { a.free = (a.free || 0) + dt; if (a.free > 1.3 && (a.hit || a.free > 3)) done = true; }
    g = a.p; dip = l.bend > 0.96 ? 0.03 : 0.42;
    if (l.bend > 0.97 && !a.hit) { a.hit = true; m.events.push({ k: 'ripple', x: g[0], z: g[1], a: 0.8 }, { k: 'touch', x: g[0], z: g[1] }); }
  } else if (a.k === 'tap') {
    g = a.p; const q = (t - 1.25) / 0.85, hit = Math.floor(q);
    dip = q < 0 ? 0.42 : 0.03 + 0.36 * Math.pow(Math.abs(Math.sin(Math.PI * clamp(q, 0, 2))), 0.8);
    if (q >= 0 && hit >= a.hits && a.hits < 3) { a.hits++; m.events.push({ k: 'ripple', x: g[0], z: g[1], a: 0.9 }, { k: 'touch', x: g[0], z: g[1] }); }
    if (q > 2.25) done = true;
  } else {
    const lead = smooth(1.2, 1.7, t), go = smooth(1.7, 3.9, t);
    g = [a.x0 - a.d * (0.85 - 0.40 * lead) + a.d * 0.95 * go, a.z0 - 0.02]; dip = mix(0.40, 0.13, lead); if (t > 4.3) done = true;
  }
  if (t > 0) l.bend = Math.min(1, l.bend + dt * 0.95);
  const G = [g[0], dip, g[1]], R = m.world(l.r, l.u, l.f), dx = G[0] - R[0], dz = G[2] - R[2], d = Math.hypot(dx, dz), far = l.L * 1.18;
  if (d > far) { G[0] = R[0] + dx / d * far; G[2] = R[2] + dz / d * far; }
  if (!l.goal) l.goal = G; else { const k = 1 - Math.exp(-dt * (a.k === 'finger' ? 9 : 12)); for (let i = 0; i < 3; i++) l.goal[i] += (G[i] - l.goal[i]) * k; }
  if (done) { m.act = null; m.idle = 0; }
}

const whim = (m, l) => { const x = Math.sin(l.i * 91.7 + Math.floor(m.t * 1.7) * 37.3) * 43758.5; return x - Math.floor(x); };

export function step(m, dt = 1 / HZ, { calm = false } = {}) {
  m.t += dt; m.idle += dt;
  const P = m.layout.pool, w = m.want, a = m.act;
  // ---- frill: it looks before anything else moves
  let at = null;
  if (m.finger) at = m.finger; else if (a) at = a.k === 'push' ? [m.stone.x, m.stone.z] : a.p;
  if (at) { const q = m.local(at[0], at[1]); w.a = clamp(Math.atan2(q[0], Math.max(0.2, q[1] - m.front + 0.9)), -1.2, 1.2); w.lift = 1; w.glow = 1; }
  else { w.a += (0.7 * Math.sin(m.t * 0.23) - w.a) * (m.arrived ? 1 - Math.exp(-dt * 0.35) : 1);      // it lets go of what it was looking at slowly
    w.lift = m.arrived ? 0.45 : 0.62; w.glow = m.arrived ? 0.42 : 0.55; }
  if (m.startle > 0) { m.startle = Math.max(0, m.startle - dt * 0.45); w.lift = 0; w.glow = 0.12; }
  spring(m.look, 'a', w.a, 4.2, 0.8, dt); spring(m.look, 'lift', w.lift, m.startle > 0.5 ? 9 : 4.6, 0.72, dt); spring(m.look, 'glow', w.glow, 2.6, 1, dt);

  // the front of the back leans next, towards the same place, and only then does a limb go
  m.heed = at ? (m.heed || 0) + dt : 0; if (at) m.eye = [at[0], at[1]];
  const on = m.heed > 0.12 && !(m.startle > 0) ? 1 : 0;
  spring(m.b, 'nr', on * 1.30 * Math.sin(m.look.a), 3.4, 0.85, dt); spring(m.b, 'nf', on * 0.50 - 0.45 * m.startle, 3.4, 0.85, dt); spring(m.b, 'nu', on * -0.50 + 0.16 * m.startle + 0.03 * Math.sin(m.t * 0.6), 3.4, 0.85, dt);

  // ---- where it is going
  const rem = m.layout.goal - m.z, gx = m.layout.x - m.x, far = Math.hypot(rem, gx);
  if (far < 0.16) m.arrived = true;
  const dirx = gx / (far || 1), dirz = rem / (far || 1), pace = m.arrived ? 0 : 0.92 * clamp(far / 1.4, 0.3, 1);
  const walkers = m.limbs.filter(l => l.walk), up = walkers.filter(l => l.swing);
  m.surge *= Math.exp(-dt * 1.9);
  const push = pace * (0.62 + 0.75 * m.surge) * (up.length > 1 ? 0.6 : 1), k = 1 - Math.exp(-dt * 3.2);
  m.vx += (dirx * push - m.vx) * k; m.vz += (dirz * push - m.vz) * k;
  let lean = 0, ln = 0;
  if (a && a.t > a.wait + 0.7 && at) { lean = 0.16; ln = clamp((at[0] - m.x) * 0.10, -0.2, 0.2); }
  // standing, it is never evenly on all fours: the weight goes over one foot, waits, and goes to another
  let bear = null; const still = m.arrived && !up.length && !calm && !(m.startle > 0) ? (m.finger ? 0.35 : a ? 0.6 : 1) : 0;
  if (still) {
    if (m.t > (m.shift || 0)) { m.shift = m.t + 1.9 + 1.3 * whim(m, walkers[0]); const last = m.bear ?? 3; m.bear = (last + (whim(m, walkers[1]) < 0.72 ? 1 : 2)) % 4; }
    bear = walkers[m.bear]; const dx = bear.tip[0] - m.x, dz = bear.tip[2] - m.z, d = Math.hypot(dx, dz) || 1; ln += 0.13 * still * dx / d; lean += 0.10 * still * dz / d;
  }
  if (m.startle > 0) lean = -0.32 * m.startle;
  const bx = m.b.lx, bz = m.b.lz; spring(m.b, 'lx', ln, 2.1, 0.9, dt); spring(m.b, 'lz', lean, m.startle > 0.4 ? 5 : 2.1, 0.9, dt);
  m.x += m.vx * dt + m.b.lx - bx; m.z += m.vz * dt + m.b.lz - bz;
  m.yaw += (m.layout.yaw + (m.arrived ? 0 : 0.10 * Math.sin(m.t * 0.5)) + 0.30 * m.look.a - m.yaw) * dt * 1.1;

  // ---- feet: the limb whose step serves the travel best goes next, with chance in it; there is no gait cycle
  let roll = 0, pitch = 0;
  if (up.length < 2 && m.t - m.lastLift > 0.40 && !(up.length && up[0].p < 0.62)) {
    let best = null, bs = 0.30;
    for (const l of walkers) if (!l.swing) {
      const h = m.world(l.hr, 0, l.hf), ex = h[0] + m.vx * 0.75 - l.tip[0], ez = h[2] + m.vz * 0.75 - l.tip[2], e = Math.hypot(ex, ez) + (whim(m, l) - 0.5) * 0.24;
      if (e > bs && !(up.length && up[0].s === l.s)) { bs = e; best = l; }
    }
    if (best) { best.swing = true; best.p = 0; best.from = [...best.tip]; m.lastLift = m.t; best.phase += 1.3; }
  }
  for (const l of walkers) {
    if (l.swing) {
      l.p = Math.min(1, l.p + dt / 0.92);
      const h = m.world(l.hr, 0, l.hf), e = smooth(0.16, 0.90, l.p), tx = h[0] + m.vx * 0.55, tz = h[2] + m.vz * 0.55;
      l.lift = Math.pow(Math.max(0, Math.sin(Math.PI * clamp(l.p))), 0.8);
      l.tip[0] = mix(l.from[0], tx, e); l.tip[2] = mix(l.from[2], tz, e); l.tip[1] = 0.40 * S * l.lift * (1 - 0.35 * smooth(0.6, 1, l.p));
      if (l.p >= 1) { l.swing = false; l.lift = 0; l.tip[1] = 0; m.surge = 1; m.b.vy = (m.b.vy || 0) - 0.55; m.events.push({ k: 'land', x: l.tip[0], z: l.tip[2], a: 1 }); }
      roll -= l.s * 0.050 * l.lift; pitch += (l.a > 0.4 ? -1 : 1) * 0.034 * l.lift;      // the body drops towards the missing limb
    }
    // the foot across from the loaded one comes light: it arches a little and the hide above it slackens
    const light = bear && l.s !== bear.s && (l.a > 0.4) !== (bear.a > 0.4) ? still : 0;
    if (bear === l) { roll += l.s * 0.030 * still; pitch += (l.a > 0.4 ? 1 : -1) * 0.014 * still; }
    if (!l.swing) l.lift += (0.17 * light - l.lift) * (1 - Math.exp(-dt * 2.4));
    l.load += ((l.swing ? 0 : 1 - 0.6 * light) - l.load) * (1 - Math.exp(-dt * (l.swing || !light ? 6 : 2.4)));
  }
  handle(m, dt); decide(m, calm);

  // ---- weight: the body sinks when a limb lifts, and the hide comes after
  spring(m.b, 'y', (up.length ? -0.13 : 0) + 0.018 * Math.sin(m.t * 1.15) - 0.12 * m.startle, 5.2, 0.42, dt);
  spring(m.b, 'roll', roll, 4.2, 0.45, dt); spring(m.b, 'pitch', pitch - 0.02, 4.2, 0.5, dt);
  spring(m.b, 'sag', m.b.y, 6.5, 0.16, dt);

  // ---- the limbs have mass: each point follows the massless shape
  for (const l of m.limbs) {
    const c = curve(m, l); radii(l);
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), hold = i < 2 || (l.walk && !l.swing && s > 0.70), wk = l.walk ? 15 : mix(26, 15, s), z = l.walk ? 0.72 : 0.80;
      for (let q = 0; q < 3; q++) {
        const j = i * 3 + q;
        if (hold) { const o = l.at[j]; l.at[j] += (c[j] - o) * (i < 2 ? 1 : 0.35); l.v[j] = (l.at[j] - o) / dt * 0.5; continue; }
        l.v[j] += (wk * wk * (c[j] - l.at[j]) - 2 * z * wk * l.v[j]) * dt; l.at[j] += l.v[j] * dt;
      }
      l.at[i * 3 + 1] = Math.max(l.at[i * 3 + 1], l.rad2[i] * 0.45);
    }
  }
  // ---- the stone gives way to what touches it, and stays off the still water where the ring gathers
  const s = m.stone;
  { const P = m.layout.pool, k = Math.min(P.rz * 0.46, P.rx * 0.30) * 1.12 + s.r, dx = s.x, dz = s.z - P.z - 0.15, d = Math.hypot(dx, dz) || 1; if (d < k) { s.x = dx / d * k; s.z = P.z + 0.15 + dz / d * k; } }
  for (const l of m.limbs) for (let i = N - 20; i < N; i++) {
    const dx = s.x - l.at[i * 3], dz = s.z - l.at[i * 3 + 2], d = Math.hypot(dx, dz) || 1e-3, R = s.r + l.rad2[i] * 0.8;
    if (d < R && l.at[i * 3 + 1] < s.r * 2.2) { const f = (R - d) / d; s.x += dx * f; s.z += dz * f; s.vx = dx * f / dt * 0.4; s.vz = dz * f / dt * 0.4; if (!s.wet || m.t - s.wet > 0.8) { s.wet = m.t; m.events.push({ k: 'ripple', x: s.x, z: s.z, a: 0.35 }); } }
  }
  const sp = Math.hypot(s.vx, s.vz); s.x += s.vx * dt; s.z += s.vz * dt; if (sp > 0.01) { s.ax = s.vz / sp; s.az = -s.vx / sp; s.roll += Math.min(sp, 2) * dt / s.r * 0.35; }
  const fr = Math.exp(-dt * 7); s.vx *= fr; s.vz *= fr;
  s.x = clamp(s.x, P.x - P.rx * 0.8, P.x + P.rx * 0.8); s.z = clamp(s.z, P.z - P.rz * 1.05, P.z + P.rz * 0.7);
}
