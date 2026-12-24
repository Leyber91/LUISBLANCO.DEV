// node labs/assets/js/marl/marl.test.mjs: the animal stands, walks, reaches and never comes apart
import assert from 'node:assert/strict';
import { marl, step, touch, N, HZ } from './sim.js';
import { MARL } from './form.js';
import { view } from './view.js';
import { body, COUNT, F } from './body.js';
const layout = view(16 / 9), phone = view(390 / 844);
const run = (m, s, each) => { for (let i = 0; i < s * HZ; i++) { step(m); if (each) each(m); } };
const ok = (name, f) => { f(); console.log('ok  ' + name); };

ok('six limbs, never seven, roots spread along the body', () => { assert.equal(MARL.limbs.length, 6); assert.equal(new Set(MARL.limbs.map(l => l.a)).size, 6); });
ok('it arrives, on at least two feet, and no foot slides while it stands', () => {
  const m = marl(layout), was = new Map(); let lands = 0, slide = 0, least = 4;
  run(m, 16, () => {
    const w = m.limbs.filter(l => l.walk); least = Math.min(least, w.filter(l => !l.swing).length);
    for (const l of w) { const o = was.get(l.i); if (!l.swing && o?.down) slide = Math.max(slide, Math.hypot(l.tip[0] - o.x, l.tip[2] - o.z)); was.set(l.i, { down: !l.swing, x: l.tip[0], z: l.tip[2] }); }
    lands += m.events.filter(e => e.k === 'land').length; m.events.length = 0;
  });
  assert.ok(m.arrived, 'arrived, z ' + m.z); assert.ok(lands >= 8, lands + ' steps'); assert.ok(least >= 2, least + ' feet down'); assert.ok(slide < 1e-9, 'slide ' + slide);
});
ok('a limb keeps its length within bounds and stays above the mud', () => {
  const m = marl(layout); let lo = 9, hi = 0, low = 9;
  run(m, 30, () => { for (const l of m.limbs) { let d = 0; for (let i = 1; i < N; i++) d += Math.hypot(l.at[i * 3] - l.at[i * 3 - 3], l.at[i * 3 + 1] - l.at[i * 3 - 2], l.at[i * 3 + 2] - l.at[i * 3 - 1]); lo = Math.min(lo, d / l.L); hi = Math.max(hi, d / l.L); for (let i = 0; i < N; i++) low = Math.min(low, l.at[i * 3 + 1]); } });
  console.log(`    length ${lo.toFixed(2)} to ${hi.toFixed(2)} of rest`); assert.ok(lo > 0.5 && hi < 1.7); assert.ok(low >= 0);
});
ok('a finger is answered: frill, then the front of the back, then the limb from its base, and its end arrives', () => {
  const m = marl(layout); run(m, 13, () => { m.act = null; m.idle = 0; });
  const p = [-0.9, layout.pool.z]; touch(m, p, true); const l = m.act.l, L0 = m.look.lift; const n0 = m.b.nu; let tl = 0, tb = 0, tm = 0, tt = 0;
  for (let i = 1; i < 2.4 * HZ; i++) { step(m); if (!tl && m.look.lift - L0 > 0.03) tl = i; if (!tb && Math.abs(m.b.nu - n0) > 0.02) tb = i; if (!tm && l.bend > 0) tm = i; if (!tt && l.bend > 0.99) tt = i; }
  let d = 9; for (let i = N - 10; i < N; i++) d = Math.min(d, Math.hypot(l.at[i * 3] - p[0], l.at[i * 3 + 2] - p[1])); console.log(`    frill ${(tl / HZ).toFixed(2)} s, lean ${(tb / HZ).toFixed(2)} s, limb ${(tm / HZ).toFixed(2)} s, there ${(tt / HZ).toFixed(2)} s, off by ${(d * 100).toFixed(0)} cm`);
  assert.ok(tl < tb && tb < tm && tm < tt); assert.ok(d < 0.15);
});
ok('left alone it taps, then pushes the stone', () => {
  const m = marl(layout), x = m.stone.x; let taps = 0; run(m, 34, () => { taps += m.events.filter(e => e.k === 'touch').length; m.events.length = 0; });
  console.log(`    ${taps} taps, stone moved ${Math.abs(m.stone.x - x).toFixed(2)} m`); assert.ok(taps >= 2); assert.ok(Math.abs(m.stone.x - x) > 0.25);
});
ok('every point of the drawn animal is a number, in budget', () => {
  const m = marl(layout), b = body(); let ms = performance.now(); for (let i = 0; i < 120; i++) { step(m); b.build(m); } ms = (performance.now() - ms) / 120;
  assert.ok(b.v.every(Number.isFinite)); assert.equal(b.v.length, COUNT * F); assert.ok(COUNT < 20000, COUNT + ' points'); console.log(`    ${COUNT} points, ${b.count / 3} triangles, ${ms.toFixed(2)} ms to move and build`);
});
ok('leaning, the hem hangs clear and one drip touches the water', () => {
  const m = marl(layout), b = body(); run(m, 13); touch(m, [0.9, layout.pool.z], true); let lo = 9, hi = -9;
  for (let i = 0; i < 4 * HZ; i++) { step(m); b.build(m); if (i < 2 * HZ) continue; let h = 9; for (let k = 0; k < 116 * 90; k++) if (k % 116 >= 90) h = Math.min(h, b.v[k * F + 1]); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  console.log(`    lowest drip ${(lo * 100).toFixed(0)} to ${(hi * 100).toFixed(0)} cm`); assert.ok(lo > -0.08 && hi < 0.06);
});
ok('left alone it breathes, shifts its weight and stirs its gills, and no gill ever snaps', () => {
  const m = marl(layout), b = body(), f0 = COUNT - 300; let was = null, top = 0; run(m, 11); const bears = new Set(), roll = [9, -9];
  for (let i = 0; i < 20 * HZ; i++) {
    if (i < 8 * HZ) { m.act = null; m.idle = 0; if (m.bear !== undefined) bears.add(m.bear); roll[0] = Math.min(roll[0], m.b.roll); roll[1] = Math.max(roll[1], m.b.roll); }
    step(m); b.build(m); const g = b.v.slice(f0 * F); if (was) for (let k = 0; k < g.length; k += F) top = Math.max(top, Math.hypot(g[k] - was[k], g[k + 1] - was[k + 1], g[k + 2] - was[k + 2]) * HZ); was = g;
  }
  console.log(`    weight over ${bears.size} feet in 8 s, fastest gill ${top.toFixed(1)} m/s`); assert.ok(bears.size >= 3 && roll[1] - roll[0] > 0.02); assert.ok(top < 4);
});
ok('on a phone the whole animal stands inside the picture', () => {
  const m = marl({ ...phone, start: phone.goal }), b = body(); run(m, 2, () => { m.act = null; m.idle = 0; }); b.build(m); let lo = 9, hi = -9, top = -9;
  for (let i = 0; i < b.v.length; i += F) { const d = -b.v[i + 2]; lo = Math.min(lo, b.v[i] / (phone.asp * phone.t * d)); hi = Math.max(hi, b.v[i] / (phone.asp * phone.t * d)); top = Math.max(top, (b.v[i + 1] - phone.h) / (phone.t * d) + phone.shift); }
  console.log(`    ${lo.toFixed(2)} to ${hi.toFixed(2)} of the width, top ${top.toFixed(2)}`); assert.ok(lo > -0.96 && hi < 0.96 && top < 0.9);
});
