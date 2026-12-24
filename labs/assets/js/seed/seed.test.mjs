// What the page promises, held by numbers. Run: node labs/assets/js/seed/seed.test.mjs
import assert from 'node:assert/strict';
import { GENES, NAMES, genome, child, mix, lineOf, fromLine, packed, unpacked, nameOf } from './genome.js';
import { field, turn, skinAt, carried, FOLDS } from './field.js';
import { flight } from './flight.js';
import { score, MODES } from './music.js';
import { SCENE, HOLD } from './shaders.js';
import { calm, melt, give, slide, SECS, GAP } from './calm.js';
import { shape } from './clip.js';
import { fnv1a, mulberry32 as rng } from '../kit/rng.js';

let n = 0; const test = (name, f) => { f(); n++; console.log('ok', name); };
const inside = g => NAMES.every(k => g[k] >= GENES[k][0] - 1e-9 && g[k] <= GENES[k][1] + 1e-9);

test('the same seed is the same genome, and another seed is not', () => { assert.deepEqual(genome(7), genome(7)); assert.notEqual(genome(7).s, genome(8).s); });
test('a link carries the whole family line', () => {
  const seeds = [5, 99, 4294967295]; let g = genome(5); g = child(g, 99); g = child(g, 4294967295);
  const back = fromLine(lineOf(seeds)); assert.deepEqual(back.seeds, seeds); assert.deepEqual(back.g, g);
});
test('a broken link gives no world, and never an error', () => { assert.equal(fromLine(''), null); assert.equal(fromLine('!!'), null); assert.equal(unpacked('zz'), null); assert.equal(unpacked(null), null); });
test('genes stay in their ranges over 400 generations', () => { let g = genome(3); for (let i = 0; i < 400; i++) { g = child(g, i, 1.25); assert.ok(inside(g), `generation ${i}`); } });
test('genes set by hand survive the address to one part in 1,295', () => { const g = genome(11), b = unpacked(packed(g)); for (const k of NAMES) assert.ok(Math.abs(b[k] - g[k]) <= (GENES[k][1] - GENES[k][0]) / 2590 + 1e-9, k); });
test('the turn is a rotation: rows of length one, square to each other', () => { const q = turn(0.3, -0.2, 0.25), d = (a, b) => q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2]; for (const a of [0, 3, 6]) for (const b of [0, 3, 6]) assert.ok(Math.abs(d(a, b) - (a === b ? 1 : 0)) < 1e-6); });
test('the picture and the traveller read one rule', () => { assert.ok(SCENE.includes(`i<${FOLDS}`)); assert.ok(SCENE.includes('abs(mod(x+c,4.*c)-2.*c)-c')); assert.ok(SCENE.includes('max(dot(p,p),.02)')); assert.ok(SCENE.includes('-.12,W)/k')); });
test('the space has no seam: it repeats after four half rooms, mirrored', () => { const g = genome(4), f = field(g); for (let i = 0; i < 50; i++) { const p = [i * 0.07 - 1.6, i * 0.031, 0.4 - i * 0.05], a = f(...p), b = f(p[0] + 4 * g.cx, p[1], p[2]); assert.ok(Math.abs(a - b) < 1e-6 + a * 1e-6); } });
test('the traveller never touches a wall while the world refolds: 24 seeds, two minutes each', () => {
  let least = 9;
  for (let s = 1; s <= 24; s++) {
    let a = genome(s), b = a, e = 1; const me = flight(a, s);
    for (let i = 0; i < 3600; i++) {
      if (i % 900 === 600) { a = b; b = child(b, fnv1a('drift', s + i), 0.8); e = 0; }
      e = Math.min(1, e + 1 / 330); const g = mix(a, b, e * e * (3 - 2 * e)); g.ay += 0.3 * Math.sin(i / 200); g.s += 0.05 * Math.sin(i / 170);
      me.set(g); me.step(1 / 30); least = Math.min(least, me.room); assert.ok(me.p.every(Number.isFinite));
    }
  }
  console.log('   least room', least.toFixed(5)); assert.ok(least > 0.002);
});
test('no wall passes through the eye while a wild hand bends the world: 24 seeds, one minute each', () => {
  const run = rule => { let least = 9, bent = 0; for (let s = 1; s <= 24; s++) {
    const g0 = genome(s), me = flight(g0, s), r = rng(s * 77), b = [0, 0], to = [0, 0], dt = 1 / 60, soft = 1 - Math.exp(-dt * 5);
    for (let i = 0; i < 3600; i++) {
      if (i % 12 === 0) { to[0] = r() * 2 - 1; to[1] = r() * 2 - 1; }
      const lim = 0.7 * dt * rule(me.near); for (const j of [0, 1]) { const d = Math.max(-lim, Math.min(lim, (to[j] - b[j]) * soft)); b[j] += d; bent += Math.abs(d); }
      const g = { ...g0 }; g.s += 0.05 * b[1]; g.ax += 0.22 * b[1]; g.ay += 0.3 * b[0]; g.az += 0.12 * b[0]; me.set(g); me.step(dt); least = Math.min(least, field(g)(...me.eye));
    } } return [least, bent]; };
  const [a, x] = run(give), [b, y] = run(() => 1); console.log('   nearest wall', a.toFixed(5), 'and without the rule', b.toFixed(5), '; bend kept', (x / y).toFixed(2));
  assert.ok(a > 0.004); assert.ok(b < 0.001); assert.ok(x / y > 0.8);
});
test('a piece of wall is found where it stood one picture ago, however the world was bent: 24 seeds', () => {
  let seen = 0, off = 0, gone = [];
  for (let s = 1; s <= 24; s++) {
    const g0 = genome(s), g = { ...g0 }, me = flight(g0, s), r = rng(s * 31); g.s += 0.0006; g.ax += 0.0026; g.ay += 0.0035; g.az += 0.0014;
    const f = field(g), f0 = field(g0), back = carried(g, g0), same = carried(g, g);
    for (let i = 0; i < 100; i++) {
      const d = [r() - 0.5, r() - 0.5, r() - 0.5], l = Math.hypot(...d), at = k => me.eye.map((p, j) => p + d[j] / l * k); let k = 0.002, h = 1;
      for (let j = 0; j < 400 && h > 1e-7 && k < 6; j++) { h = f(...at(k)); k += h; }
      if (h > 1e-6) continue;
      const p = at(k), q = back(p), e = f0(...q), stay = same(p); seen++; if (e > 1e-5) off++; gone.push(Math.hypot(...q.map((x, j) => x - p[j])));
      assert.ok(stay.every((x, j) => Math.abs(x - p[j]) < 1e-6));
    }
  }
  gone.sort((a, b) => a - b); console.log('   walls', seen, 'off the old wall', off, 'median way', gone[seen >> 1].toFixed(5), 'longest', gone.at(-1).toFixed(3));
  assert.ok(seen > 1000 && off < 0.02 * seen, 'only where a mirror has just passed over the wall'); assert.ok(gone[seen >> 1] > 1e-4); assert.ok(HOLD.includes('z[i]*(Q0*p-J0+C0)+C0+4.*C0*n[i]'));
});
test('the slide of the walls grows with the bend, and a world that stays has none: 24 seeds', () => { for (let s = 1; s <= 24; s++) {
  const g = genome(s), me = flight(g, s), by = k => ({ ...g, ay: g.ay + 0.001 * k }), a = slide(me.eye, me.basis, g, by(1)), b = slide(me.eye, me.basis, g, by(2));
  assert.ok(slide(me.eye, me.basis, g, g) < 1e-6); assert.ok(a > 1e-5 && b > a * 1.3 && b < a * 3, `${s} ${a} ${b}`); } });
test('the tune is folded: a note is the motif read at four speeds', () => { const s = score(genome(9)), m = s.motif; for (let i = 0; i < 256; i++) assert.equal(s.degree(i), m[i & 3] + m[i >> 2 & 3] + m[i >> 4 & 3] + m[i >> 6 & 3]); assert.equal(m[0], 0); });
test('pitches stay where they can be heard, and rise with the degree', () => { for (let k = 1; k < 200; k++) { const s = score(genome(k)); for (let i = 0; i < 256; i++) { const f = s.pitch(s.degree(i) + 14); assert.ok(f > 40 && f < 5000, `${k} ${f}`); } assert.ok(s.pitch(6) > s.pitch(5) && s.pitch(5) > s.pitch(4)); } for (const m of MODES) assert.ok(m.every((v, i) => !i || v > m[i - 1])); });
test('heartbeats stay under three a second, the limit for flashes', () => { for (let k = 0; k < 100; k++) assert.ok(score(genome(k)).bpm * 2 / 8 / 60 < 1); });
test('the skin has no seam: a step across any mirror moves it by no more than the step', () => { const g = genome(4); for (let i = 0; i < 4000; i++) { const p = [Math.sin(i) * 3, Math.cos(i * 1.3) * 3, Math.sin(i * 0.7) * 3], a = skinAt(g, p), b = skinAt(g, [p[0] + 1e-5, p[1], p[2]]); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5 * 400 && a.every(v => v >= -1e-9 && v <= 1 + 1e-9)); } });
test('a world keeps its name, and few worlds share one', () => { assert.equal(nameOf([77]), nameOf([77])); assert.ok(nameOf([1, 77]).endsWith(' 2')); assert.ok(new Set(Array.from({ length: 2000 }, (_, i) => nameOf([fnv1a('n' + i)]))).size > 1900); });
test('a clip has even sides within 1080 by 1920, and keeps the shape of the window', () => { for (const [w, h] of [[390, 844], [1280, 800], [2560, 1080], [900, 900]]) { const [a, b] = shape(w, h); assert.ok(a % 2 === 0 && b % 2 === 0 && Math.min(a, b) <= 1080 && Math.max(a, b) <= 1920); assert.ok(Math.abs(a / b - w / h) < 0.01); } });
test('twenty taps a second send no more than two waves of light in any second', () => { const ask = calm(), sent = []; for (let i = 0; i < 400; i++) if (ask(i / 20)) sent.push(i / 20); assert.ok(sent.length > 20 && sent.every((t, i) => sent.filter(u => u >= t && u < t + 1).length <= 2)); assert.ok(GAP > 1 / 3); });
test('one world melts into the next: evenly, whole at the end, and the same at 30 and at 120 frames a second', () => {
  const run = fps => { const m = melt(), out = []; m.start(); let x = 0; for (let i = 0; i < fps * SECS; i++) { x += (1 - x) * m.step(1 / fps); out.push(x); } return out; };
  const a = run(30), b = run(120); assert.ok(Math.abs(a[14] - 0.5) < 0.01 && Math.abs(b[59] - 0.5) < 0.01); assert.ok(a.at(-1) > 0.999 && b.at(-1) > 0.999);
  assert.ok(a.every((v, i) => v - (a[i - 1] || 0) <= 0.051 && v >= (a[i - 1] || 0))); assert.equal(melt().step(1 / 60), 1); });
console.log(`${n} checks passed`);
