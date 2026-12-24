// The traveller. It keeps to open space: it looks down a fan of rays with the same rule the picture uses, turns
// toward the longest one that lies ahead, and moves at a pace set by how much room there is. When the world folds
// itself anew, the traveller is pushed out of the way before the walls arrive.
import { field } from './field.js';
import { mulberry32 as rng } from '../kit/rng.js';

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FAN = [[0, 0]];
for (const [r, n] of [[0.22, 5], [0.5, 8], [0.95, 8]]) for (let i = 0; i < n; i++) FAN.push([r * Math.cos(6.2832 * i / n + r), r * Math.sin(6.2832 * i / n + r)]);

export function flight(g, seed) {
  const r = rng(seed ^ 0x5bd1e995);
  let f = field(g);
  const me = { p: [0, 0, 0], d: [0, 0, 1], up: [0, 1, 0], room: 0.1, speed: 0, lamp: [0, 0, 1], view: 1, slip: [0, 0, 0], eye: [0, 0, 0] };
  let best = -1;                                        // start in the widest of many places tried
  for (let i = 0; i < 500; i++) { const q = [r() * 4 - 2, r() * 4 - 2, r() * 4 - 2], v = f(q[0], q[1], q[2]); if (v > best) { best = v; me.p = q; } }
  let goal = norm([r() - 0.5, r() - 0.5, r() - 0.5]), wait = 0;
  const cast = (d, far = 4) => { let t = 0.001; for (let i = 0; i < 26; i++) { const h = f(me.p[0] + d[0] * t, me.p[1] + d[1] * t, me.p[2] + d[2] * t); if (h < 0.0015 * t + 2e-5) break; t += h * 1.6; if (t > far) return far; } return t; };
  me.d = goal; me.basis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function look() {
    const x = norm(cross(me.up, me.d)), y = cross(me.d, x); let win = -1;
    for (const [a, b] of FAN) {
      const d = norm([me.d[0] + x[0] * a + y[0] * b, me.d[1] + x[1] * a + y[1] * b, me.d[2] + x[2] * a + y[2] * b]);
      const far = cast(d), v = Math.min(far, 2.2) * (1 - 0.32 * Math.hypot(a, b)) * (0.94 + 0.12 * r());
      if (v > win) { win = v; goal = d; me.ahead = far; }
    }
    if (win < me.room * 5) { let w = -1; for (let i = 0; i < 24; i++) { const d = norm([r() - 0.5, r() - 0.5, r() - 0.5]), v = cast(d); if (v > w) { w = v; goal = d; } } }
  }
  me.set = n => { f = field(n); };
  me.room = f(me.p[0], me.p[1], me.p[2]);
  look(); me.d = goal;
  me.step = (dt, drive = 1) => {
    wait -= dt; if (wait <= 0) { look(); wait = 0.12; }
    let room = f(me.p[0], me.p[1], me.p[2]);
    const least = 0.02;
    // close to a surface the slope of the distance is ragged, so the way out is found by trying: the widest of many near places
    // that can be reached without crossing a wall, from near to far
    for (let s = 0.008; s < 0.2 && room < least; s *= 1.6) {
      let top = room, to = null;
      for (let i = 0; i < 28; i++) {
        const n = norm([r() - 0.5, r() - 0.5, r() - 0.5]), at = k => f(me.p[0] + n[0] * s * k, me.p[1] + n[1] * s * k, me.p[2] + n[2] * s * k), v = at(1);
        if (v > top && at(0.33) >= room * 0.8 && at(0.66) >= room * 0.8) { top = v; to = n; }
      }
      if (to) { me.p = [0, 1, 2].map(i => me.p[i] + to[i] * s); me.slip = me.slip.map((v, i) => v - to[i] * s); room = top; }
    }
    me.room = room; me.view += (Math.min(0.5, room * 3.3) - me.view) * (1 - Math.exp(-dt * 0.8));
    const turn = 1 - Math.exp(-dt * 0.75 * drive);      // slower on its way, slower in its turns: the path stays the same
    me.d = norm([0, 1, 2].map(i => me.d[i] + (goal[i] - me.d[i]) * turn));
    const want = Math.min(0.13, room * 1.6) * drive;
    me.speed += (want - me.speed) * (1 - Math.exp(-dt * (want < me.speed ? 6 : 0.7)));
    me.p = [0, 1, 2].map(i => me.p[i] + me.d[i] * me.speed * dt);
    me.slip = me.slip.map(v => v * Math.exp(-dt * 5)); me.eye = me.p.map((v, i) => v + me.slip[i]);      // the eye follows an escape instead of jumping with it
    me.near = Math.min(room, f(me.eye[0], me.eye[1], me.eye[2]));
    const z = me.d, side = cross(me.up, z); me.up = norm([0, 1, 2].map(i => me.up[i] - z[i] * (me.up[0] * z[0] + me.up[1] * z[1] + me.up[2] * z[2])));
    const roll = 0.05 * dt; me.up = norm([0, 1, 2].map(i => me.up[i] + side[i] * roll));
    const x = norm(cross(me.up, z)), y = cross(z, x); me.basis = [x, y, z];
    const far = Math.min(1.1, Math.max(0.05, cast(z) * 0.62)), k = 1 - Math.exp(-dt * 1.4);       // the lamp goes ahead, where there is room for it
    me.reach = (me.reach || far) + (far - (me.reach || far)) * k;
    me.lamp = [0, 1, 2].map(i => me.eye[i] + z[i] * me.reach + y[i] * me.reach * 0.16 + x[i] * me.reach * 0.1);
  };
  me.step(0.016);
  return me;
}
