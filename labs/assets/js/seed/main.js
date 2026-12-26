// Primordial Seed. One number grows a folded world; you fly through it for ever, bend it, plant a word, breed it, and read
// the rule while it runs. genome.js holds the numbers, field.js the rule, flight.js the traveller, music.js the sound.
import { stage, pass, target, chrome, line, reduced } from '../kit/stage.js';
import { fnv1a } from '../kit/rng.js';
import { GENES, genome, child, mix, lineOf, fromLine, packed, unpacked, nameOf } from './genome.js';
import { field, turn, skinAt } from './field.js';
import { flight } from './flight.js';
import { calm, melt, give, slide, ease, PACE } from './calm.js';
import { music, score } from './music.js';
import { PETALS, seal, cut, touch, valueAt, labelAt } from './seal.js';
import { clip, type } from './clip.js';
import * as FX from './shaders.js';

const $ = id => document.getElementById(id), say = line('seed-line'), still = reduced();
const q = new URLSearchParams(location.search), canvas = $('scene');
const born = fromLine(q.get('seed')) || fromLine((Math.random() * 4294967296 >>> 0).toString(36));
let seeds = born.seeds, hand = unpacked(q.get('g'));
const start = hand || born.g;
let from = start, to = start, blend = 1, over = 9, me = flight(start, seeds[0]), tab = 'fly', drift = 0, step = 0;
let P, T = {}, main = null, kids = [], open = 0, beat = 0, waves = [], jit = 0, tune = null, snap = null, frame = 0;
const bend = { x: 0, y: 0, vx: 0, vy: 0 };

// ---- pictures ---------------------------------------------------------------------------------------------------------
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
function view(gl, w, h) {                                // one eye: its picture, and the two it remembers
  const v = { w, h, s: target(gl, w, h), a: target(gl, w, h), b: target(gl, w, h), last: null };
  v.free = () => { v.s.free(); v.a.free(); v.b.free(); };
  return v;
}
function sizes(st) {
  const g = st.gl, w = st.px, h = st.py;
  if (main) main.free(); if (T.lay) { T.lay.free(); T.out.free(); T.was.free(); T.mips.forEach(m => m.free()); }
  main = view(g, w, h); T = { lay: target(g, w, h), out: target(g, w, h), was: target(g, w, h), mips: [] };
  let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { T.mips.push(target(g, a, b), target(g, a, b)); a >>= 1; b >>= 1; }
  kidViews(st);
}
// Where the six cells come to rest, as shares of the window: two rows of three lying down, three of two standing up.
const HOME = { wide: [[.17, .72], [.5, .76], [.83, .7], [.2, .27], [.52, .3], [.82, .25]], tall: [[.27, .81], [.75, .78], [.24, .52], [.74, .5], [.28, .25], [.76, .24]] };
let born6 = 0, over6 = -1;
function kidViews(st) {
  if (!kids.length) return;
  const wide = st.px > st.py, w = Math.floor(st.px * (wide ? 0.46 : 0.64)), h = Math.floor(st.py * (wide ? 0.62 : 0.42));
  kids.forEach(k => { if (k.v) k.v.free(); k.v = view(st.gl, w, h); });
  kids.size = [w, h];
}
function cells(st, t) {                                  // six cells open out of one point, each on its own side, and they never quite hold still
  const home = HOME[st.px > st.py ? 'wide' : 'tall'], out = new Float32Array(24), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const b = still ? 1 : 0.05 + 0.95 * ease(born6 / 2.4);              // spread evenly, so that a place on the screen changes cell once at most
  home.forEach(([x, y], i) => {
    const w = still ? 0 : b;
    const k = kids[i]; k.swell += ((over6 === i ? 0.05 : 0) - k.swell) * 0.12;
    out.set([(0.5 + (x - 0.5) * b + w * 0.012 * Math.sin(t * 0.5 + i * 2.1)) * st.px, (0.5 + (y - 0.5) * b + w * 0.012 * Math.cos(t * 0.43 + i * 1.7)) * st.py, k.swell, over6 === i ? 1 : 0], i * 4);
  });
  return out;
}
const cellAt = (x, y) => { const c = kids.at, m = Math.min(st.px, st.py); let w = 0, d = 1e9; for (let i = 0; i < 6; i++) { const e = Math.hypot(x * st.px - c[i * 4], (1 - y) * st.py - c[i * 4 + 1]) / m - c[i * 4 + 2]; if (e < d) { d = e; w = i; } } return w; };
function breathe(g0, t, by) {                            // slow waves whose periods share no beat: the same moment does not return
  const g = { ...g0 }, w = (a, b) => Math.sin(t * a + b);
  g.s += 0.03 * w(0.11, 1) + 0.05 * by.y; g.jx += 0.03 * w(0.073, 2); g.jy += 0.03 * w(0.059, 0); g.jz += 0.03 * w(0.047, 4);
  g.ax += 0.045 * w(0.067, 3) + 0.22 * by.y; g.ay += 0.045 * w(0.053, 5) + 0.3 * by.x; g.az += 0.045 * w(0.041, 1) + 0.12 * by.x;
  return g;
}
// ---- the skin ---------------------------------------------------------------------------------------------------------
let skin = null, drops = [];
const drop = (u, v, r = 0.03) => { if (drops.length < 12) drops.push([u, v, r]); };
// Kinds of growth, each a feed and a kill that keeps moving for ever: dividing cells, worms, coral, holes that wander.
const KINDS = [[0.0300, 0.0610], [0.0367, 0.0640], [0.0460, 0.0630], [0.0545, 0.0620], [0.0390, 0.0580]];
function living(t, dt) {
  const gl = st.gl; if (!skin) { skin = [0, 1].map(() => target(gl, 256, 256, { repeat: true })); P.life({ A: skin[1], Born: 1 + to.mode }, skin[0]); for (let i = 0; i < 260; i++) grew(to.mode, t); }
  if (!still) for (let i = 0; i < Math.round(Math.min(2, dt * 60) * 7); i++) grew(to.mode, t);
}
const NONE = new Float32Array(16);
function grew(mode, t) {
  const x = (mode + 0.04 * Math.sin(t * 0.05)) * (KINDS.length - 1), i = Math.max(0, Math.min(KINDS.length - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)), a = KINDS[i], b = KINDS[i + 1];
  let D = NONE; if (drops.length) { D = new Float32Array(16); drops.splice(0, 4).forEach((d, n) => D.set([d[0], d[1], d[2], 1], n * 4)); }
  P.life({ A: skin[0], FK: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], Drop: { v: D, n: 4 }, Born: 0 }, skin[1]); skin.reverse();
}
/** What the finger points at: a ray through the same folded space, to the wall, and from there to its place on the skin. */
function reach(x, y) {
  const [a, b, c] = me.basis, m = Math.min(st.w, st.h) / 2, F = st.w < st.h ? 1.05 : 1.25, u = (x - 0.5) * st.w / m, v = (0.5 - y) * st.h / m, l = Math.hypot(u, v, F), f = field(live);
  const d = [0, 1, 2].map(i => (a[i] * u + b[i] * v + c[i] * F) / l), at = k => me.eye.map((p, i) => p + d[i] * k); let k = 0.002;
  for (let i = 0; i < 90; i++) { const h = f(...at(k)); if (h < 0.001 * k + 1e-5) return at(k); k += h * 1.5; if (k > 6) return null; }
  return at(k);
}
function feed(x, y) { const p = reach(x, y); if (p) drop(...skinAt(live, p), 0.034); return p; }
const FLAT = new Float32Array(16);
function paint(v, g, eye, t, wave, steps) {
  const [x, y, z] = eye.basis, M = new Float32Array([...x, ...y, ...z]), F = v.w < v.h ? 1.05 : 1.25, L = v.last || { p: eye.eye, M }, G = L.g || g, Q = turn(g.ax, g.ay, g.az);
  P.scene({ Q, C: [g.cx, g.cy, g.cz], J: [g.jx, g.jy, g.jz], S: g.s, W: g.w, R: [v.w, v.h], Jit: [halton(jit + 1, 2) - 0.5, halton(jit + 1, 3) - 0.5],
    P: eye.eye, L: eye.lamp, M, F, T: t, Film: g.film, Warm: g.warm, Hue: g.hue, Beat: beat, Near: eye.view, Heart: 0.55 * eye.reach * eye.reach + 0.05, Wave: { v: wave, n: 4 }, Steps: steps, Shade: steps > 100 ? 18 : steps > 80 ? 12 : 8, Skin: skin[0], Life: skin[0].float ? 1 : 0 }, v.s);
  P.hold({ A: v.s, B: v.b, R: [v.w, v.h], P: eye.eye, P0: L.p, M, M0: L.M, F, Keep: v.last ? 0.9 : 0, Silk: silk, Bent: L.g ? 1 : 0,
    Q, C: [g.cx, g.cy, g.cz], J: [g.jx, g.jy, g.jz], S: g.s, Q0: turn(G.ax, G.ay, G.az), C0: [G.cx, G.cy, G.cz], J0: [G.jx, G.jy, G.jz], S0: G.s }, v.a);
  v.last = { p: eye.eye.slice(), M, g: { ...g } }; [v.a, v.b] = [v.b, v.a];
}
function draw(t, dt, st) {
  if (!P) { P = {}; for (const [k, f] of [['scene', FX.SCENE], ['life', FX.LIFE], ['hold', FX.HOLD], ['cells', FX.CELLS], ['melt', FX.MELT], ['down', FX.DOWN], ['up', FX.UP], ['show', FX.SHOW]]) P[k] = pass(st.gl, f); }
  for (const k in P) if (!P[k].ready()) return;
  // the words' 4.2 s before they rest count from the first frame shown, not from the load: on a slow graphics card the
  // world took 3 s to appear, and the words left about 1 s after it (2026-12-26)
  if (!document.documentElement.classList.contains('alive')) { document.documentElement.classList.add('alive'); wakeUi(); }
  const pace = still ? 0 : 1, soft = 1 - Math.exp(-dt * (st.p.held ? 5 : 1.6));
  const lim = 0.7 * dt * give(me.near), slow = v => Math.max(-lim, Math.min(lim, v));      // however fast the hand, the walls turn at their own pace
  let dx = slow((bend.vx - bend.x) * soft), dy = slow((bend.vy - bend.y) * soft);
  if (tab !== 'breed' && Math.abs(dx) + Math.abs(dy) > 1e-5) {          // and never so fast that their marks flicker past
    const m = Math.min(st.w, st.h), w = mix(from, to, blend * blend * (3 - 2 * blend)), way = slide(me.eye, me.basis, breathe(w, t, bend), breathe(w, t, { x: bend.x + dx, y: bend.y + dy }), st.w / m, st.h / m, st.w < st.h ? 1.05 : 1.25), k = Math.min(1, PACE * dt / Math.max(way, 1e-6)); dx *= k; dy *= k; bent = way * k / dt;
  } else bent = 0;
  bend.x += dx; bend.y += dy; const rush = Math.hypot(bend.x - was[0], bend.y - was[1]) / Math.max(dt, 1e-3); was = [bend.x, bend.y]; silk += (Math.min(1, rush * 2.2 + (blend < 1 && over < 4 ? 0.7 : 0)) - silk) * (1 - Math.exp(-dt * (rush * 2.2 > silk ? 14 : 3)));
  knock *= Math.exp(-dt * 1.6); beat += (knock - beat) * (1 - Math.exp(-dt * 4)); open += dt; jit = (jit + 1) % 16; frame++;
  if (tune) { tune.room(me.room); for (const h of tune.step()) { if (h.kind === 'heart') { knock = 0.7; pulse(0.34); } else if (h.kind === 'note') drop(0.5 + 0.5 * Math.sin(h.d * 2.4 + h.at), 0.5 + 0.5 * Math.cos(h.d * 1.7 - h.at * 0.6), 0.016); else note = h.b; } }
  waves = waves.filter(w => (w.r += dt * w.v) < 4);
  if (blend < 1) blend = Math.min(1, blend + dt / over);
  if (tab === 'fly' && !still && !hand && (drift += dt) > 30) { drift = 0; grow(child(to, fnv1a('drift', seeds[seeds.length - 1] + ++step), 0.8), 11); }     // left alone, the world goes on growing
  const e = blend * blend * (3 - 2 * blend), g = breathe(mix(from, to, e), t * pace, bend), steps = st.scale > 0.7 ? 110 : 84;
  living(t, dt);
  let shown;
  if (kids.length && tab === 'breed') {
    kids.forEach((k, i) => { if ((i + frame) % 2 && k.v.last) return; const kg = breathe(k.g, t * pace, bend); k.me.set(kg); k.me.step(dt * 2 * pace); paint(k.v, kg, k.me, t, FLAT, 70); });
    born6 += dt; kids.at = cells(st, t);
    P.cells({ V0: kids[0].v.b, V1: kids[1].v.b, V2: kids[2].v.b, V3: kids[3].v.b, V4: kids[4].v.b, V5: kids[5].v.b, Cell: { v: kids.at, n: 4 }, Home: { v: new Float32Array(HOME[st.px > st.py ? 'wide' : 'tall'].flatMap(([x, y]) => [x * st.px, y * st.py])), n: 2 }, R: [st.px, st.py], Size: kids.size, T: t }, T.lay);
    shown = T.lay;
  } else {
    me.set(g); me.step(dt * pace, ease(bent)); live = g;
    const W = new Float32Array(16); waves.slice(-4).forEach((w, i) => W.set([w.x, w.y, w.z, w.r], i * 4));
    paint(main, g, me, t, W, steps); shown = main.b;
  }
  P.melt({ A: shown, B: T.was, K: melts.step(dt) }, T.out); [T.out, T.was] = [T.was, T.out]; shown = T.was;
  const m = T.mips, n = m.length / 2, size = x => [x.w, x.h];
  for (let i = 0; i < n; i++) P.down({ A: i ? m[2 * i - 2] : shown, R: size(m[2 * i]), First: i ? 0 : 1 }, m[2 * i]);
  for (let i = n - 2; i >= 0; i--) P.up({ A: i === n - 2 ? m[2 * n - 2] : m[2 * i + 3], B: m[2 * i], R: size(m[2 * i]) }, m[2 * i + 1]);
  P.show({ A: shown, B: m[1], R: [st.px, st.py], T: t, Open: Math.min(1, open / 1.4), Expo: 1.35 * (dim += ((tab === 'rule' ? 0.5 : tab === 'plant' ? 0.72 : 1) - dim) * (1 - Math.exp(-dt * 3))) });
  if (snap) { const f = snap; snap = null; canvas.toBlob(f, 'image/png'); }
  if (film) film.draw();
  mark(hand || (blend < 1 ? mix(from, to, e) : to), t);
}
const melts = melt();
let silk = 0, bent = 0, was = [0, 0], knock = 0, dim = 1, live = start, note = -1, heart = null, heartOf = '', grown = 0, hot = -1;
// ---- the seal --------------------------------------------------------------------------------------------------------
const disc = $('seal'), ink = disc.getContext('2d');
function mark(g, t) {
  const box = disc.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(box.width * k), h = Math.round(box.height * k);
  if (disc.width !== w || disc.height !== h) { disc.width = w; disc.height = h; names(); }
  grown += ((tab === 'rule' ? 1 : 0) - grown) * (still ? 1 : 0.16);
  const id = packed(g); if (id !== heartOf && (frame % 4 === 0 || !heart)) { heartOf = id; heart = cut(g, tab === 'rule' ? 88 : 56); }
  const step = tune ? note : still ? -1 : Math.floor(t * score(g).bpm / 30);
  ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, w, h); ink.translate(w / 2, h / 2);
  seal(ink, g, Math.min(w, h) / 2 * (tab === 'rule' ? 0.84 : 0.97), { heart, step, open: grown, hot, beat });
}
const radius = () => disc.getBoundingClientRect().width / 2 * 0.84;
const light = calm();                                  // every wave of light asks here first, whoever sends it
const pulse = (v, at = me.lamp) => { if (light(st.t)) waves.push({ x: at[0], y: at[1], z: at[2], r: 0.001, v }); };
function grow(g, secs) { const e = blend * blend * (3 - 2 * blend); from = mix(from, to, e); to = g; blend = 0; over = secs; if (tune) tune.set(g); }

// ---- the page ---------------------------------------------------------------------------------------------------------
const st = stage({ canvas, gl: true, resize: sizes, frame: draw, start: 0 });
const link = () => { const u = new URL(location.pathname, location.href); u.searchParams.set('seed', lineOf(seeds)); if (hand) u.searchParams.set('g', packed(hand)); return u.href; };
const address = () => history.replaceState(null, '', link());
function litter() {                                      // six children of the world on screen
  kids.forEach(k => k.v && k.v.free());
  const tag = (Math.random() * 4294967296) >>> 0;
  born6 = 0; over6 = -1; melts.start();
  kids = Array.from({ length: 6 }, (_, i) => { const s = fnv1a('child' + i, tag), g = child(hand || to, s, 1.25); return { s, g, me: flight(g, s), swell: 0 }; });
  kidViews(st);
}
function choose(i) {
  const k = kids[i]; if (!k) return;
  word = ''; seeds = [...seeds.slice(0, 63), k.s]; if (hand) hand = k.g; from = to = k.g; blend = 1; bend.vx = bend.vy = bend.x = bend.y = 0; me = k.me;
  if (tune) { tune.set(k.g); tune.touch(); }
  address(); show('fly'); say(`${nameOf(seeds)} lives.`); hush(5200);
}
// ---- a clip to send -----------------------------------------------------------------------------------------------------
let film = null, word = '';
const title = () => word || nameOf(seeds);
function record() {
  if (film) return; show('fly'); say(''); let tap = null;
  if (st.ac && !st.muted()) { tap = st.ac.createMediaStreamDestination(); st.out.connect(tap); }
  const g = hand || to, core = cut(g, 88), ring = $('ring');
  film = clip({ canvas, sound: tap, tick: k => ring.style.setProperty('--k', k), mark: (x, w, h, s) => {
    const m = Math.min(w, h), R = m * 0.062, y = h - m * 0.105, a = Math.min(1, s / 1.2); x.save(); x.globalAlpha = a; x.shadowColor = 'rgba(6,8,13,.9)'; x.shadowBlur = m * 0.02;
    x.fillStyle = '#EAF0FB'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `400 ${m * 0.062}px Fraunces, Georgia, serif`; x.fillText(title(), m * 0.2, y + m * 0.005, w - m * 0.26);
    x.font = `400 ${m * 0.026}px "IBM Plex Mono", monospace`; x.fillText('luisblanco.dev/labs/seed', m * 0.2, y + m * 0.045); x.shadowBlur = 0; x.translate(m * 0.11, y); seal(x, g, R, { heart: core, step: tune ? note : -1, open: 0, beat }); x.restore();
  }, done: (blob, ext) => {
    film = null; document.documentElement.classList.remove('filming'); if (tap) st.out.disconnect(tap); if (!blob) { say('This browser could not record it.'); return hush(4000); }
    const name = `${title().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.${ext}`, file = new File([blob], name, { type: blob.type });
    last = { file, url: URL.createObjectURL(blob) }; $('clip-see').src = last.url; $('clip-send').hidden = !(navigator.canShare && navigator.canShare({ files: [file] })); $('clip').showModal();
  } });
  if (film) document.documentElement.classList.add('filming'); else { say('This browser cannot record a clip.'); hush(4000); }
}
let last = null;
let quiet = 0; const hush = ms => { clearTimeout(quiet); quiet = setTimeout(() => say(''), ms); };
const LINES = { plant: '', breed: '', rule: '' };
function show(name) {
  const cut = (name === 'breed') !== (tab === 'breed'); if (cut) { melts.start(); main.last = null; }
  tab = name; document.documentElement.dataset.tab = name; drift = 0;
  for (const b of document.querySelectorAll('[data-to]')) b.setAttribute('aria-pressed', String(b.dataset.to === name));
  $('plant').hidden = name !== 'plant'; $('rule').hidden = name !== 'rule'; $('kids').hidden = $('kin').hidden = name !== 'breed'; hot = -1;
  if (name === 'breed') { litter(); kin(); }
  if (name === 'plant' && matchMedia('(pointer:fine)').matches) $('word').focus();
  if (name === 'rule') { sliders(); $('called').textContent = title(); }
  say(LINES[name] || ''); wakeUi();
}
function wakeUi() { document.documentElement.classList.remove('rest'); clearTimeout(wakeUi.t); wakeUi.t = setTimeout(() => { if (tab === 'fly' && !document.querySelector('.seed-foot :focus-visible')) document.documentElement.classList.add('rest'); }, 4200); }

function set(k, v) {                                       // one gene pulled by hand; the space follows within half a second
  hand = { ...(hand || to), [k]: v }; from = mix(from, to, blend * blend * (3 - 2 * blend)); to = hand; blend = 0; over = 0.35;
}
function sliders() {                                     // the same petals for a keyboard and a screen reader
  const g = hand || to, box = $('knobs'); box.textContent = '';
  PETALS.forEach(([k, name], n) => {
    const [a, b] = GENES[k], i = document.createElement('input');
    Object.assign(i, { type: 'range', min: 0, max: 100, step: 1, value: Math.round((g[k] - a) / (b - a) * 100) }); i.setAttribute('aria-label', name);
    i.oninput = () => set(k, a + (b - a) * i.value / 100); i.onchange = () => { address(); if (tune) tune.set(hand); };
    i.onfocus = () => { hot = n; names(); }; i.onblur = () => { hot = -1; names(); }; box.append(i);
  });
  names();
}
function names() {
  const box = $('names'), R = radius(); if (tab !== 'rule') return;
  if (!box.children.length) PETALS.forEach(([, n]) => { const s = document.createElement('span'); s.textContent = n; box.append(s); });
  [...box.children].forEach((s, i) => { const [x, y] = labelAt(i, R); s.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`; s.classList.toggle('hot', i === hot); });
}
function kin() {                                         // the line of descent, each ancestor by its own seal; press one to go back to it
  const box = $('kin'); box.textContent = ''; const from0 = Math.max(0, seeds.length - 6);
  for (let i = from0; i < seeds.length; i++) {
    const g = fromLine(lineOf(seeds.slice(0, i + 1))).g, b = document.createElement('button'), c = document.createElement('canvas'), last = i === seeds.length - 1;
    b.type = 'button'; b.setAttribute('aria-label', last ? `Generation ${i + 1}, the parent` : `Back to generation ${i + 1}`); c.width = c.height = 88;
    const x = c.getContext('2d'); x.translate(44, 44); seal(x, last && hand ? hand : g, 42, { heart: cut(g, 32), open: 0 });
    b.onclick = () => { if (!last) { seeds = seeds.slice(0, i + 1); hand = null; from = to = g; blend = 1; me = flight(g, seeds[i]); address(); if (tune) { tune.set(g); tune.touch(); } } show('fly'); };
    b.append(c); box.append(b);
  }
}
if (st) {
  st.sound((ac, s) => { tune = music(ac, s); tune.set(to); });
  let far = 0;
  st.on('down', p => { far = 0; bend.x0 = p.x; bend.y0 = p.y; bend.sx = bend.vx; bend.sy = bend.vy; if (tab === 'fly') { const at = feed(p.x, p.y); if (at) pulse(0.42, at); } if (tab === 'breed') { over6 = kids.at ? cellAt(p.x, p.y) : -1; return; } if (tab === 'rule') return; if (tab === 'fly') { knock = 0.7; if (tune) tune.touch(); } });
  st.on('move', p => { if (tab === 'breed') { over6 = kids.at ? cellAt(p.x, p.y) : -1; return; } if (!p.held) return; if (tab === 'fly' && frame % 3 === 0) feed(p.x, p.y); far = Math.max(far, Math.hypot(p.x - bend.x0, p.y - bend.y0)); const c = v => Math.max(-1, Math.min(1, v)); bend.vx = c(bend.sx + (p.x - bend.x0) * 2.2); bend.vy = c(bend.sy + (p.y - bend.y0) * 2.2); });
  st.on('up', p => { if (tab === 'breed' && born6 > 1.4) choose(cellAt(p.x, p.y)); });
  st.on('first', () => { setTimeout(() => { if (tab === 'fly') { say('Drag to bend the whole world.'); hush(4200); } }, 900); });
  chrome(st, { name: 'Primordial Seed', about: 'One rule, eight times over, grows everything you see. Nothing is stored or modelled by hand. What you type stays on this machine; the link carries only a number.', sources: [
    { tag: 'REAL', text: 'The space: a mirror fold, a turn and an inversion in a sphere, repeated eight times. Each step keeps angles, so the distance to the surface can be estimated and a ray can be marched to it (J. C. Hart, Sphere tracing, The Visual Computer 12, 1996).', href: 'https://doi.org/10.1007/s003710050084' },
    { tag: 'REAL', text: 'The colours come from interference in a thin film, computed at three wavelengths: 640, 540 and 455 nm. The thickness is read from the folds.' },
    { tag: 'REAL', text: 'The tune is a motif of four steps added to itself at four speeds, so it is self-similar as the space is. Its intervals are ratios of whole numbers.' },
    { tag: 'ILLUSTRATIVE', text: 'The lamp, the cold light behind you, the light in the veins and the word seed are staging. No real place looks like this.' }] });
  document.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) show(b.dataset.to === tab ? 'fly' : b.dataset.to); });
  $('kids').querySelectorAll('button').forEach((b, i) => { b.onfocus = () => { over6 = i; }; b.onclick = () => choose(i); });
  let grip = -1, moved = 0;                             // the seal: a press opens it, a pull on a petal moves its gene, the heart closes it
  const mid = e => { const r = disc.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  disc.addEventListener('pointerdown', e => { moved = 0; if (tab !== 'rule') return; const [x, y] = mid(e), h = touch(x, y, radius()); if (h) { grip = hot = h.i; disc.setPointerCapture(e.pointerId); set(PETALS[h.i][0], h.v); names(); moved = 1; if (tune) tune.touch(); } });
  disc.addEventListener('pointermove', e => { if (tab !== 'rule') return; const [x, y] = mid(e); if (grip >= 0) set(PETALS[grip][0], valueAt(grip, x, y, radius())); else { const h = touch(x, y, radius()), n = h ? h.i : -1; if (n !== hot) { hot = n; names(); } } });
  const drop = () => { if (grip >= 0) { grip = hot = -1; address(); if (tune) tune.set(hand); sliders(); } };
  disc.addEventListener('pointerup', () => { if (!moved) show(tab === 'rule' ? 'fly' : 'rule'); drop(); }); disc.addEventListener('pointercancel', drop); disc.addEventListener('pointerleave', () => { if (grip < 0 && hot >= 0) { hot = -1; names(); } });
  disc.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(tab === 'rule' ? 'fly' : 'rule'); } });
  addEventListener('resize', () => names());
  $('word').oninput = e => { const w = e.target.value.trim(); if (!w) return; const s = fnv1a(w.toLowerCase().normalize('NFC')); word = w; seeds = [s]; hand = null; bend.vx = bend.vy = 0; grow(genome(s), 1.6); pulse(0.6); if (tune) tune.touch(); address(); };
  $('plant').onsubmit = e => { e.preventDefault(); $('word').blur(); show('fly'); say(`${word || 'It'} grows this. For everybody, every time.`); hush(5000); };
  const told = (b, t) => { const o = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = o; }, 1600); };
  $('copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(link()); told(b, 'Copied'); } catch { address(); told(b, 'It is in the address bar'); } };
  $('save').onclick = () => { snap = blob => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `primordial-seed-${lineOf(seeds.slice(-1))}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }; };
  $('film').hidden = !type(); $('film').onclick = record; $('ring').onclick = () => film && film.stop();
  $('clip-save').onclick = () => { const a = document.createElement('a'); a.href = last.url; a.download = last.file.name; a.click(); };
  $('clip-send').onclick = () => navigator.share({ files: [last.file], url: link() }).catch(() => {});
  $('clip').addEventListener('close', () => { $('clip-see').removeAttribute('src'); URL.revokeObjectURL(last.url); });
  $('other').onclick = () => { word = ''; seeds = [(Math.random() * 4294967296) >>> 0]; hand = null; $('word').value = ''; grow(genome(seeds[0]), 3); address(); if (tab === 'rule') sliders(); };
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], c = v => Math.max(-1, Math.min(1, v)); if (d) { bend.vx = c(bend.vx + d[0] * 0.15); bend.vy = c(bend.vy + d[1] * 0.15); e.preventDefault(); } else if (e.key === ' ' || e.key === 'Enter') { pulse(0.5); knock = 0.7; if (tune) tune.touch(); e.preventDefault(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && tab !== 'fly' && !document.querySelector('dialog[open]')) show('fly'); wakeUi(); });
  addEventListener('pointermove', wakeUi); addEventListener('pointerdown', wakeUi);
  document.documentElement.dataset.tab = 'fly'; address(); say('Touch it.'); hush(6500); wakeUi();
}
window.lab = { st, show, choose, record, get clip() { return last && { type: last.file.type, bytes: last.file.size, name: last.file.name }; }, get me() { return me; }, get live() { return live; }, get kids() { return kids.length; },
  set(s) { const l = fromLine(s); seeds = l.seeds; hand = null; from = to = l.g; blend = 1; me = flight(l.g, seeds[0]); main.last = null; open = 1.4; bend.vx = bend.vy = bend.x = bend.y = 0; } };
