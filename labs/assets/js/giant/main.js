// Exomania, the worlds. One world fills the window and the eye goes round it. Cloud is carried along a wind written on a
// globe, a little at a time; ground is written once, with its slopes. giant.js and rock.js turn the catalogue's numbers
// into wind, ground, colour, air and exposure.
import { stage, pass, target, cube, chrome, line, reduced } from '../kit/stage.js';
import { JUPITER, WIDTH, COMMON, giantOf, night, bead } from './giant.js';
import { FIRST, START, STEP, what, drawn, meter, rooms } from './words.js';
import { rockOf, rockBead, seaLevel, OURS } from './rock.js';
import { NEAR, FAR, HIGH, unpacked, linkTo, starFrom } from './view.js';
import { GLOBE, easing } from './size.js';
import * as FX from './shaders.js';

const $ = id => document.getElementById(id), still = reduced(), q = new URLSearchParams(location.search), say = line('giant-line');
const canvas = $('scene'), F = 2.2, WARM = 90, L = [1, 0, 0], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let P = null, w = null, next = null, band = null, dye = [], flow = [], jobs = 0, f = 0, n = 0, warm = 0, age = 0, open = 0, T = {}, raw = 0, bake = 1, same = false, spin = 0.6, expo = 1, shown = 0;
const G = {}, SMALL = 96; let mat = null, slope = null, tiny = null, low = -1, wait = {};   // the programs of each ground, and the ground of this world
const cam = { yaw: 1, pitch: 0, r: 1, y: 1, p: 0, k: 1, vy: 0 };
const asked = (q.get('p') || FIRST).toLowerCase(); let aim = unpacked(q.get('at')), snap = null;       // the world and the view a link asked for, the view used once; what to do with the next frame drawn
const aimed = name => !!aim && name.toLowerCase() === asked;

// The canvas and film stay at full resolution. Only the light and its glow use fewer pixels.
let ease = easing({ probe: true }), rung = 0, forced = null, last = 0, from = null, early = null;
function sizes(st, scale = T.scale || 1) {
  const g = st.gl; if (T.hdr) { T.hdr.free(); T.mips.forEach(m => m.free()); }
  const width = Math.max(2, Math.round(st.px * scale)), height = Math.max(2, Math.round(st.py * scale));
  T = { scale, hdr: target(g, width, height), mips: [] };
  for (let a = width >> 1, b = height >> 1, i = 0; i < 7 && Math.min(a, b) > 5; i++, a >>= 1, b >>= 1) T.mips.push(target(g, a, b), target(g, a, b));
}
function resolution(st) {
  const now = performance.now(), blocked = !w || next || todo.length || warm < WARM || open < 1 || waits() || ship || snap || st.p.held;
  const ms = last ? now - last : 0;
  last = blocked ? 0 : now;
  if (forced === null) rung = ease(ms, blocked || !ms);
  // A dive has its own budget. A shared picture gets a full-resolution frame.
  const scale = ship || snap ? 1 : GLOBE[forced ?? rung];
  if (!st.p.held && scale !== T.scale) sizes(st, scale);
}
function table(gl) {                                     // the bands and the winds, two rows
  if (!band) { band = { tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, band.tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.bindTexture(gl.TEXTURE_2D, band.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, WIDTH, 2, 0, gl.RGBA, gl.FLOAT, w.table);
}
// ---- the ground: a list of small jobs, run a few a frame until the world is made ---------------------------------------------
const needs = v => v.kind !== 'rock' ? [] : v.deck ? [['rock6', () => FX.DECK], ['cells', () => FX.CELLS]] : [['ground' + v.ground, () => FX.ground(v.ground)], ['rock' + v.ground, () => FX.rock(v.ground)], ['slope', () => FX.SLOPE],
  ...(v.cratered < 0.02 ? [] : [['pits', () => FX.PITS], ['rays', () => FX.RAYS]]), ...(v.look === 'temperate' || v.cloud ? [['cells', () => FX.CELLS]] : []), ...(v.cracks.length ? [['linea', () => FX.LINEA]] : []), ...(v.rivers ? [['plates', () => FX.PLATES], ['runs', () => FX.RUNS], ['carve', () => FX.CARVE], ['copy', () => FX.COPY]] : [])];
function compiled(gl, v) {                               // true once the graphics card has the programs this world needs
  let all = true;
  for (const [k, src] of needs(v)) { if (!G[k]) { wait[k] = -performance.now(); G[k] = pass(gl, src()); } if (!G[k].ready()) all = false; else if (wait[k] < 0) wait[k] += performance.now(); }
  return all;
}
const flat = a => ({ v: new Float32Array(a.flat()), n: 4 }), six = f => { for (let i = 0; i < 6; i++) f(i); };
function dig(gl, i) {                                    // one face of the ground, then what is added to it
  const to = mat.face[i], N = mat.n; G['ground' + w.ground]({ N, Face: i, From: w.from, ...(w.rivers ? { Land: soft, LN: soft.n } : {}) }, to);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  if (w.cratered >= 0.02) for (let o = 0; o < 14; o++) { const s = 2.1 * 1.31 ** o; if (s * 9 > N) break; G.pits({ N, Face: i, From: w.from, Pits: w.cratered * (o < 4 ? 0.6 : 0.95), S: s, O_: o, Plains: w.look === 'airless' ? 1 : 0 }, to); }
  if (w.cratered > 0.3) w.young.forEach((y, k) => G.rays({ N, Face: i, Young: y, I: k, Bright: w.look === 'airless' ? 1 : 0.25 }, to));
  w.cracks.forEach((c, k) => G.linea({ N, Face: i, Way: c.way, Span: c.span, I: k * 7.3 }, to));
  gl.disable(gl.BLEND);
}
let fine = null;
function cells(gl) {                                     // billows of cloud and floes of ice, drawn once for every world
  fine = cube(gl, st.w > 700 ? 1024 : 512, { mip: true });
  return [0, 1, 2, 3, 4, 5].map(i => [0.7, () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (const [S, W] of [[21, [0.42, 0, 0]], [47, [0.40, 0.45, 0]], [104, [0.34, 0.55, 1]], [230, [0.22, 0, 0]]]) if (S * 4 < fine.n) G.cells({ N: fine.n, Face: i, S, W }, fine.face[i]); gl.disable(gl.BLEND); }]).concat([[0.5, () => fine.mips()]]);
}
let todo = [], lands = null, soft = null;
function rivers(gl) {                                    // plates, then rain: coarse first, so that far water arrives, then finer
  const big = st.w > 700 ? 512 : 256;
  if (!lands) { lands = [big / 2, big].map(n => ({ n, a: cube(gl, n, { full: true }), b: cube(gl, n, { full: true }), r: cube(gl, n, { full: true }) })); soft = cube(gl, big); }
  const jobs = [], plate = { From: w.from, Plate: flat(w.plates), Pole: flat(w.poles) };
  jobs.push([1, () => {
    const all = tiny.face.map((f, i) => { G.plates({ ...plate, N: SMALL, Face: i, Level: 0 }, f); const px = new Float32Array(SMALL * SMALL * 4); gl.readPixels(0, 0, SMALL, SMALL, gl.RGBA, gl.FLOAT, px); return px; });
    w.level = seaLevel(all, SMALL, w.under); six(i => G.plates({ ...plate, N: lands[0].n, Face: i, Level: w.level }, lands[0].a.face[i]));
  }]);
  const rain = (l, times, Dt, cost) => { for (let k = 0; k < times; k++) jobs.push([cost, () => { six(i => G.runs({ N: l.n, Face: i, Land: l.a }, l.r.face[i])); six(i => G.carve({ N: l.n, Face: i, Land: l.a, Runs: l.r, Dt }, l.b.face[i])); [l.a, l.b] = [l.b, l.a]; }]); };
  rain(lands[0], 260, 0.035, 0.06);
  jobs.push([0.5, () => { six(i => G.copy({ N: lands[0].n, Face: i, Land: lands[0].a }, soft.n === lands[0].n ? soft.face[i] : half(gl).face[i])); six(i => G.copy({ N: lands[1].n, Face: i, Land: half(gl) }, lands[1].a.face[i])); }]);
  rain(lands[1], 130, 0.02, 0.16);
  jobs.push([0.5, () => six(i => G.copy({ N: soft.n, Face: i, Land: lands[1].a }, soft.face[i]))]);
  return jobs;
}
let halfway = null; const half = gl => (halfway ||= cube(gl, lands[0].n));
function plan(gl) {
  if (w.deck) { todo = fine ? [] : cells(gl); return; }
  low = w.share ? 0 : -1;
  todo = [...(!fine && (w.cloud || w.share || w.veil) ? cells(gl) : []), ...(w.rivers ? rivers(gl) : []), ...[0, 1, 2, 3, 4, 5].map(i => [1, () => dig(gl, i)]), [0.5, () => mat.mips()], ...[0, 1, 2, 3, 4, 5].map(i => [0.5, () => G.slope({ N: slope.n, Face: i, Mat: mat, Sea: low, Steep: w.steep }, slope.face[i])]), [0.5, () => slope.mips()]];
}
function make() { for (let b = 1; b > 0 && todo.length;) { const [cost, run] = todo.shift(); run(); b -= cost; } return !todo.length; }
function begin(st) {
  ease = easing({ probe: true }); rung = 0; last = 0;
  w = next; next = null; const gl = st.gl; table(gl);
  if (!dye.length) { const N = Math.max(st.px, st.py) > 1100 ? 1024 : 512; dye = [0, 1].map(() => cube(gl, N, { mip: true })); flow = [0, 1].map(() => cube(gl, N / 4)); }
  age = 0; warm = 0; jobs = 0; f = 0; open = 0; expo = 1; spin = w.storms.length ? w.storms[0].lon - w.view.yaw * 0.62 : w.from[0];
  if (w.kind === 'rock') { if (!mat && !w.deck) { const N = st.w > 700 ? 1536 : 768; mat = cube(gl, N, { mip: true }); slope = cube(gl, N, { mip: true }); tiny = cube(gl, SMALL, { full: true }); } plan(gl); }
  else todo = [];
  if (cloudy()) { flows(flow[0]); for (let i = 0; i < 6; i++) carry(i, 1); swapDye(); } else warm = WARM;
  place(true); if (aimed(w.name)) { Object.assign(cam, { yaw: aim.yaw, y: aim.yaw, pitch: aim.pitch, p: aim.pitch, r: aim.r, k: aim.r }); spin = aim.spin; aim = null; }
  // Rebase a drag begun while the opening view was still loading on the requested camera.
  if (early) { from[2] = cam.yaw; from[3] = cam.pitch; drag(early); early = null; }
  words();
}
const cloudy = () => w.kind !== 'rock' || w.deck || w.cloud > 0 || w.veil > 0;
const S4 = new Float32Array(48), A4 = new Float32Array(48), W4 = new Float32Array(12);
function weather() {                                     // where the storms are now
  w.storms.forEach((s, i) => { const c = Math.cos(s.lat); S4.set([c * Math.cos(s.lon), Math.sin(s.lat), c * Math.sin(s.lon), s.spin * w.pace * Math.min(s.a, s.b) * 1.25], i * 4); A4.set([s.a, s.b, s.tint, 0], i * 4); });
  if (w.real) W4.set([0.128, 13, 0.030, 0.00034, -0.128, 17, 0.026, 0.0002, 0, 0, 1, 0]);      // the row of plumes at 7 degrees north
  else if (w.deck) W4.set([0, 1, 0.42, 0.0042, 0.1, 2, 0.5, 0.0016, 0, 0, 1, 0]);                 // the slow planet-wide wave that bends the streaks into a sideways Y
  else if (w.jets < 2.5) W4.set([0.36, 4, 0.16, 0.0011, -0.36, 4, 0.16, 0.0011, 0, 0, 1, 0]); else W4.fill(0);
  return { Storm: { v: S4, n: 4 }, Shape: { v: A4, n: 4 }, Wave: { v: W4, n: 4 }, Count: w.storms.length, Band: band, Seed: (w.seed % 997) * 0.37, T: age * STEP };
}
const blow = (to, i) => P.flow({ ...weather(), N: to.n, Face: i, Fine: w.jets < 2.5 ? 3.2 : 7.5 }, to.face[i]);
const flows = to => { for (let i = 0; i < 6; i++) blow(to, i); };
const carry = (i, fresh = 0) => P.carry({ ...weather(), Flow: flow[0], Dye: dye[0], N: dye[1].n, Face: i, Relax: w.kind === 'rock' ? 0.014 : 0.03, Grain: w.kind === 'rock' ? 0.32 : 1, Fresh: fresh }, dye[1].face[i]);
const swapDye = () => { dye[1].mips(); dye.reverse(); };
function drift() { age++; for (const s of w.storms) s.lon -= 0.0011 * Math.cos(s.lat * 7); }
function job(i) { if (i < 6) carry(i); else blow(flow[1], i - 6); }
function turn(st, dt) {                                  // the weather: twelve small jobs a step, spread over its frames
  if (warm < WARM) { for (let k = 0; k < 6 && warm < WARM; k++, warm++) { for (let i = 0; i < 12; i++) job(i); swapDye(); flow.reverse(); drift(); } return; }
  if (still || !cloudy()) return;
  f += dt / STEP;
  while (jobs < 12 && jobs / 12 < f) job(jobs++);
  if (f >= 1) { while (jobs < 12) job(jobs++); swapDye(); flow.reverse(); drift(); jobs = 0; f = Math.min(f - 1, 0.5); }
}
// ---- the eye ----------------------------------------------------------------------------------------------------------
const wide = () => st.w > st.h, home = () => (wide() ? 1.2 : 1.24);
const first = w => ({ yaw: wide() ? w.view.yaw : Math.min(w.view.yaw, w.deck ? 1.75 : 9), pitch: w.view.pitch, r: home() });
const offset = (k, w) => { const out = clamp((k - 0.35) / 0.8, 0, 1); return wide() ? [(w.own ? 0.58 : 0.36) * out, 0.02] : [0.10 * out, 0.24 * out]; };   // where the planet lies in the window
function place(now) { Object.assign(cam, first(w), { vy: 0 }); if (now) Object.assign(cam, { y: cam.yaw - (still || waits() ? 0 : 0.22), p: cam.pitch, k: cam.r }); }
function eye(st) {
  const far = Math.sqrt(1 + (F / cam.k) ** 2), a = cam.y, c = Math.cos(cam.p), e = [c * Math.cos(a), Math.sin(cam.p), c * Math.sin(a)];
  const z = e.map(x => -x), rl = Math.hypot(z[0], z[2]) || 1, x = [-z[2] / rl, 0, z[0] / rl], y = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
  const off = offset(cam.k, w);
  // the star is ahead when the planet does not hide it
  const dot = z[0] * L[0] + z[1] * L[1] + z[2] * L[2], ang = Math.acos(clamp(dot, -1, 1)), lim = Math.asin(1 / far), sun = Math.max(w.starAngle, 0.004);
  return { at: e.map(v => v * far), M: new Float32Array([...x, ...y, ...z]), off, seen: clamp((ang - lim + sun) / (2 * sun), 0, 1) };
}
function globe() {                                       // local to world: spun about its axis, then leaned
  const s = Math.sin(spin), c = Math.cos(spin), a = Math.sin(w.tilt), b = Math.cos(w.tilt);
  return new Float32Array([b * c, a * c, -s, -a, b, 0, b * s, a * s, c]);
}
// ---- the ship: it takes the window over from the globe, and gives it back (ship.js, loaded when somebody goes in) -------------------
let ship = null;
function print(full, light) {                            // the light in T.hdr, spread and developed onto the screen
  const m = T.mips, c = m.length / 2, size = x => [x.w, x.h];
  for (let i = 0; i < c; i++) P.down({ A: i ? m[2 * i - 2] : T.hdr, R: size(m[2 * i]), First: i ? 0 : 1, Expo: full }, m[2 * i]);
  for (let i = c - 2; i >= 0; i--) P.up({ A: i === c - 2 ? m[2 * c - 2] : m[2 * i + 3], B: m[2 * i], R: size(m[2 * i]) }, m[2 * i + 1]);
  P.film({ A: T.hdr, B: m[1], R: [st.px, st.py], Expo: full, Open: light, Raw: raw, T: n++ % 64 });
}
async function enter() {
  if (ship) return; const s = ship = { flying: false, out: false };
  try { Object.assign(ship, (await import('./ship.js')).board(st, { home() { s.out = true; } })); } catch { ship = null; when('The ship did not load.'); }
}
function flown(dt) {                                     // true while the ship has the window
  if (!ship || !ship.make) return false;
  if (!ship.flying) { if (!ship.make()) return false; open -= dt * 1.6; if (open <= 0) { open = 0; ship.flying = true; ship.start(); } return false; }
  open = clamp(open + dt * (ship.out ? -1.6 : 0.7), 0, 1);
  if (ship.out && open <= 0) { ship.stop(); ship = null; return false; }
  ship.draw(dt, T.hdr); print(1, open ** 1.5); return true;
}
function draw(t, dt, st) {
  if (!P) { P = {}; for (const [k, s] of [['flow', FX.FLOW], ['carry', FX.CARRY], ['space', FX.SPACE], ['down', FX.DOWN], ['up', FX.UP], ['film', FX.FILM]]) P[k] = pass(st.gl, s); }
  for (const k in P) if (!P[k].ready()) return;
  if (next && compiled(st.gl, next) && (!w || (open -= dt * 3) <= 0)) begin(st);
  if (!w) return;
  resolution(st);
  if (flown(dt)) return;
  const done = make(); turn(st, dt);
  if (done && warm >= WARM && !next && !(ship && ship.done && ship.done())) { open = waits() ? 1 : Math.min(1, open + dt / (still ? 0.01 : 1.1)); if (waits() && shown++ > 1) reveal(); }
  spin += still || waits() || bake < 1 ? 0 : w.turn * dt;
  if (!st.p.held) { cam.yaw += cam.vy * dt; cam.vy *= Math.exp(-dt * 2.2); }
  const soft = still ? 1 : 1 - Math.exp(-dt * (st.p.held ? 14 : 2.4)); cam.y += (cam.yaw - cam.y) * soft; cam.p += (cam.pitch - cam.p) * soft; cam.k += (cam.r - cam.k) * soft;
  expo += ((same ? COMMON : w.exposure) / w.exposure - expo) * (still ? 1 : 1 - Math.exp(-dt * 2.5));
  const v = eye(st), full = raw ? 1 : w.exposure * expo * (same ? 1 : 2 ** night(w, cam.y));
  if (n % 20 === 0) meterWords();
  document.documentElement.classList.toggle('near', cam.r > 1.36);
  if (!done) { P.film({ A: T.hdr, B: T.mips[1], R: [st.px, st.py], Expo: 1, Open: 0, Raw: 0, T: n++ % 64 }); return; }
  const rock = w.kind === 'rock', body = rock ? G['rock' + w.ground] : P.space, own = w.deck ? { A: w.colA, B: w.colB, C: w.colC, Cover: w.cloud, Fine: fine, Clock: age + f } : rock ? { Mat: mat, Nrm: slope, A: w.colA, B: w.colB, C: w.colC, Steep: w.steep, Ice: w.ice, Cover: w.cloud, Life: w.life, Locked: w.locked ? 1 : 0, Low: low, Fine: fine, Clock: age + f, Veil: w.veil } : { Sil: w.clouds.silicate, Mns: w.clouds.sulphide };
  body({ ...own, R: [T.hdr.w, T.hdr.h], Off: raw || bake < 1 ? [0, 0] : v.off, Eye: v.at, M: v.M, Turn: globe(), L, Light: raw ? [1, 1, 1] : w.light, Star: w.star, StormC: w.colC, Air: w.air, Glow: raw ? [0, 0, 0] : w.glow,
    F: F * bake, Flat: w.flat, K: f, H: w.H, Tau: w.tau, Sun: Math.max(w.starAngle, 0.004), Hot: w.hottest, Cold: w.coldest, Shift: w.shift, Seen: v.seen, Haze: w.haze, Raw: raw, Relief: 0.55, Swing: w.own ? 0.045 : 0.085, Dim: 0.5 / full, N: rock && !w.deck ? mat.n : dye[0].n, Band: band, Flow: flow[0], Dye: dye[0] }, T.hdr);
  print(full, Math.max(0, open) ** 1.5);
  if (open >= 1 && !waits()) { if (snap && T.scale === 1) { const f = snap; snap = null; f(); } if (!settled) { settled = true; setTimeout(recall, 400); } }
}
// ---- the page ---------------------------------------------------------------------------------------------------------
const SHOWN = { rocks: [FIRST, 'K2-141 b', 'LHS 1140 b', 'TOI-2095 c', 'LHS 3844 b', 'HD 219134 c', 'Kepler-186 f', 'K2-316 c', 'TRAPPIST-1 e', 'HD 260655 c'], giants: ['Jupiter', 'WASP-121 b', 'GJ 1214 b', 'HD 189733 b', 'K2-18 b', 'bet Pic b', 'Kepler-51 d', 'HAT-P-11 b', 'HD 80606 b'] };
const BEAD = { rocks: 13, giants: 27 / 21, now: 27 / 21, log: 27 / 21 };   // CSS pixels of radius for one Earth radius: each strip is a ruler, the rocks' ten times finer
let kind = 'rocks';
const worldOf = p => giantOf(p) || rockOf(p), kindOf = g => g.kind === 'rock' ? 'rocks' : 'giants';
function pick(k) { if (k !== kind) { kind = k; $('foot').querySelectorAll('[data-world]').forEach(b => b.remove()); strip(); $('foot').scrollLeft = 0; } document.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === k))); }
function fill(k, names) { SHOWN[k] = names; if (k === kind) { const x = $('foot').scrollLeft; kind = ''; pick(k); $('foot').scrollLeft = x; } }          // the strip again, with other worlds in it
function strip() {                                       // the worlds themselves, side by side at one scale
  const box = $('foot'), had = new Set([...box.querySelectorAll('[data-world]')].map(b => b.dataset.world)), other = $('other');
  for (const name of SHOWN[kind]) {
    const p = name === 'Jupiter' ? JUPITER : list && list.find(x => x.name === name), g = p && !had.has(name) && worldOf(p); if (!g) continue;
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), k = 2, d = 58;
    b.type = 'button'; b.dataset.world = name; b.setAttribute('aria-pressed', String(!!(next || w) && (next || w).name === name)); b.setAttribute('aria-label', name); s.textContent = name; s.setAttribute('aria-hidden', 'true');
    c.width = c.height = d * k; c.getContext('2d').putImageData(new ImageData((kind === 'rocks' ? rockBead : bead)(g, d * k, Math.max(2.5, g.R * BEAD[kind]) * k), d * k), 0, 0);
    b.style.setProperty('--r', `${Math.max(2.5, g.R * BEAD[kind]) * 2 + 8}px`); b.append(c, s); b.onclick = () => show(name); box.insertBefore(b, other);
  }
}
let list = null, reading = null;
const catalogue = () => (reading ||= import('../exoplanet/catalog.js').then(c => c.loadCatalogue()));
async function rows() {
  const cat = await catalogue();
  await cat.roster;
  return (list = cat.list);
}
async function named(name) {
  if (name === 'Jupiter') return JUPITER;
  if (!list && name.toLowerCase() === FIRST.toLowerCase()) return START;
  const cat = await catalogue();
  list = cat.list;
  const matches = x => x.name.toLowerCase() === name.toLowerCase();
  return list.find(matches) || (await rows()).find(matches);
}
async function show(name) {
  try {
    const p = await named(name), g = p && worldOf(p);
    if (!g) { say(p ? `This view cannot draw ${p.name}.` : `The catalogue has no world called ${name}.`); if (!w) show('Jupiter'); return; }
    next = g; g.row = p; say(''); if (!(kind === 'now' ? crossing : SHOWN[kind]).includes(p.name)) pick(kindOf(g)); if (waits() && (p.name !== FIRST || aimed(p.name) || !$('far').hidden)) afar(g, aimed(p.name) ? aim : first(g));
    const to = rooms(p.name); for (const k in to) if (p !== JUPITER) document.querySelector(`[data-room="${k}"]`).href = to[k];
    const u = new URL(location.href); u.searchParams.set('p', p.name); if (!aimed(p.name)) u.searchParams.delete('at'); history.replaceState(null, '', u);
    document.querySelectorAll('[data-world]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.world === p.name)));
    const on = $('foot').querySelector('[aria-pressed="true"][data-world]'), foot = $('foot'); if (on) { const a = on.getBoundingClientRect(), f = foot.getBoundingClientRect(); if (a.right > f.right || a.left < f.left) foot.scrollLeft += a.left - f.left - f.width / 2; }
  } catch { say('The catalogue did not load. Jupiter is still here.'); if (!w) show('Jupiter'); }
}
function words() {
  $('name').textContent = w.name; $('what').textContent = what(w); $('fast').textContent = drawn(w); meterWords(); mine();
}
function meterWords() { $('meter').setAttribute('aria-pressed', String(same)); $('meter').textContent = meter(w, cam.y, same); }
// ---- the worlds that are yours, and the worlds crossing their stars now (keep.js, loaded after the first planet) --------------------
let settled = false, K = null, crossing = [], minute = 0; SHOWN.now = []; SHOWN.log = [];
const keep = () => (K ||= import('./keep.js').catch(e => { K = null; throw e; })), known = name => !!list && list.some(p => p.name === name), draws = name => { const p = list.find(x => x.name === name); return !!(p && worldOf(p)); };
function when(text = '', live = false) { const e = $('when'); if (e.textContent !== text) e.textContent = text; e.classList.toggle('live', live); }
async function mine() {                                  // the button and the line that belong to the world on screen
  const name = w.name, had = SHOWN.log.includes(name); $('into').hidden = !w.real; $('keep').hidden = !known(name); $('keep').textContent = had ? 'In your log' : 'Add to log'; $('keep').setAttribute('aria-pressed', String(had));
  if (kind !== 'now' && kind !== 'log') return when();
  if (!known(name)) return when('Ours: it crosses the Sun only for somebody further out.');
  try { const k = await keep(), cat = await k.loadClocks(), t = Date.now(), s = k.crossingWords(k.nextCrossing(cat, name, t), t); if (w.name === name) when(s.text, s.live); } catch { when('The transit times did not load.'); }
}
function logged(names) { $('kinds').querySelector('[data-kind="log"]').hidden = !names.length; if (kind === 'log' && !names.length) pick(kindOf(w)); fill('log', names.filter(draws)); }
async function recall() { try { await rows(); logged(await (await keep()).log(known)); mine(); } catch { /* the page works without a log */ } }
async function crossers(first) {                         // who is in front of a star at this minute; asked again every minute while the strip shows it
  clearTimeout(minute);
  try {
    const k = await keep(), cat = await k.loadClocks(); await rows(); const all = k.crossingNow(cat, Date.now()); crossing = all.map(r => r.planet.name).filter(draws);
    const near = crossing.slice(0, 16); if (first) { pick('now'); when(k.countWords(all.length, near.length)); } if (near.join() !== SHOWN.now.join()) fill('now', near);
    if (kind === 'now') { if (!first) mine(); minute = setTimeout(crossers, 60000 - Date.now() % 60000); }
  } catch { when('The transit times did not load.'); }
}
async function send() {
  const { picture, sendBox } = await import('../kit/share.js'); send.box ||= sendBox();
  snap = async () => {
    const name = w.name, link = linkTo(location.href, name, { yaw: cam.y, pitch: cam.p, r: cam.k, spin }), words = [what(w), `${drawn(w)}.`], blob = await picture({ canvas, name, words, foot: 'luisblanco.dev/labs' }); if (blob) send.box.open({ blob, file: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`, title: name, link });
  };
}
// The first world has a saved picture, seen while the real one is made. It lies where the real one will be, and gives way to it.
// Any other world that a link opens is seen out of focus first, from the same few numbers as its bead in the strip.
function afar(g, v) {
  const c = $('far'), n = c.width = c.height = 128, [x, y] = offset(v.r, g); $('still').querySelector('img').hidden = true;
  c.getContext('2d').putImageData(new ImageData((g.kind === 'rock' ? rockBead : bead)(g, n, n * 0.42, starFrom(v)), n), 0, 0);
  c.style.cssText = `left: calc(50cqw + ${x * 50}cqmin); top: calc(50cqh - ${y * 50}cqmin); width: ${100 / v.r / 0.84}cqmin`; c.hidden = false;
}
const saved = $('still'), waits = () => !!saved && !saved.hidden;
function reveal(now) { if (!waits()) return; if (now || still) { saved.hidden = true; return; } saved.classList.add('gone'); setTimeout(() => { saved.hidden = true; }, 1000); }
function drag(p) { const k = Math.min(st.w, st.h); cam.yaw = from[2] + (p.x - from[0]) * st.w / k * 2.6 / Math.max(1, cam.r); cam.pitch = clamp(from[3] + (p.y - from[1]) * st.h / k * 1.8 / Math.max(1, cam.r), -HIGH, HIGH); cam.vy = clamp(p.dx * st.w / k * 40, -1.2, 1.2); }
const st = stage({ canvas, gl: true, resize: sizes, frame: draw, start: 0, scales: [1] , maxDpr: 1.5 });
if (st) {
  st.on('down', p => {
    if (ship && ship.flying) { from = null; ship.hold(p); return; }
    from = [p.x, p.y, cam.yaw, cam.pitch]; cam.vy = 0;
    early = w ? null : { x: p.x, y: p.y, dx: 0 };
  });
  st.on('move', p => {
    if (ship && ship.flying) { ship.turn(p, st); return; }
    if (!p.held || !from) return;
    if (w) drag(p); else early = { x: p.x, y: p.y, dx: 0 };
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.r = clamp(cam.r * Math.exp(-e.deltaY * 0.0012), NEAR, FAR); }, { passive: false });
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (d) { cam.yaw += d[0]; cam.pitch = clamp(cam.pitch + d[1], -HIGH, HIGH); e.preventDefault(); } else if (e.key === '+' || e.key === '=') cam.r = Math.min(FAR, cam.r * 1.15); else if (e.key === '-') cam.r = Math.max(NEAR, cam.r / 1.15); });
  const c = chrome(st, { name: 'Exomania, the worlds', about: 'Rocky and giant worlds, drawn from the numbers in the NASA Exoplanet Archive. The size, the temperature and the light of the star are the catalogue\'s. Nobody has seen the ground or the clouds of any world outside the Solar System.', sources: [
    { tag: 'REAL', text: 'Radius, temperature, orbit and star: NASA Exoplanet Archive, the survey\'s snapshot and weekly roster.', href: 'https://exoplanetarchive.ipac.caltech.edu' },
    { tag: 'REAL', text: 'The number of jets follows from size, spin and wind speed (Showman, Cho and Menou 2010, eq. 39).', href: 'https://arxiv.org/abs/0911.3170' },
    { tag: 'REAL', text: 'The glow of a hot world is black-body light at three wavelengths, 610, 550 and 465 nm, at the temperatures of its day and its night.' },
    { tag: 'ILLUSTRATIVE', text: 'Where each band, eddy and storm lies, the wind speed, and the length of the day of a world not locked to its star. They grow from the name, so each world keeps its face. Jupiter\'s bands and winds are rounded by hand from the known pattern.' },
    { tag: 'ILLUSTRATIVE', text: 'Whether a rocky world is bare, dry, frozen, molten or wet follows the survey\'s rules from its size, heat and star. Its craters, mountains, cracks, coasts and clouds are invented, and its heights are drawn taller than real ones.' },
    { tag: 'REAL', text: 'Craters keep the known shapes: deep bowls when small, shallow floors with a peak when large. The glitter on a sea follows its slopes in a light wind (Cox and Munk 1954).' },
    { tag: 'REAL', text: 'Rock is drawn liquid where the ground passes 1,673 K, so a hotter world has a wider lake (Kite and others 2016). A world that never gets there has no lake.', href: 'https://arxiv.org/abs/1606.06740' },
    { tag: 'ILLUSTRATIVE', text: 'The bright cloud of rock vapour on the hottest lava worlds, and the nights of hot giants, follow rules of our own fitted to measured worlds: eight lava worlds and 27 hot Jupiters. The rules miss some of them; TOI-2431 b is bare and dark where ours would make it bright.' },
    { tag: 'ILLUSTRATIVE', text: 'Hot giants carry pale silicate cloud where their air is under 1,550 K. How bright the cloud is drawn is a choice. Seven worlds are as bright as measured; the others take a value from the spread of measured ones (Jones, Morris and Heng 2026).', href: 'https://arxiv.org/abs/2603.02409' },
    { tag: 'ILLUSTRATIVE', text: 'The clouds of cool giants are worked out from the temperature and the pull of each world: ammonia on the coldest, then ammonium sulphide, then water, then none (Ackerman and Marley 2001; Visscher and others 2006). Jupiter set the scale. How much of the heavier elements the air holds is a guess from the mass, and the colours are drawn.', href: 'https://arxiv.org/abs/astro-ph/0103423' },
    { tag: 'REAL', text: 'At the same pressure, twice the gravity leaves half the mass of air above you. The Galileo probe measured how pressure changes with depth on Jupiter (Seiff and others 1998, Journal of Geophysical Research).', href: 'https://doi.org/10.1029/98JE01766' },
    { tag: 'ILLUSTRATIVE', text: 'On cool giants, bright zones and dark belts show different cloud layers. We draw the gas down to the first cloud base, or to one bar in clear air. We use the survey’s Saturn and Jupiter colours for ammonia clouds. Blue light scatters more than red. The colours are uncertain because the gases and hazes are largely unknown (Sudarsky, Burrows and Pinto 2000, Astrophysical Journal 538, 885).' },
    { tag: 'ILLUSTRATIVE', text: 'Hot rocky worlds under thick air: clouds of sulphuric acid where the air is cold enough for it to condense (vapour pressure of Ayers and others 1980, read in Gao and others 2014), a broken deck near the limit and deep clear air past it. The limit is worked out from the cold top of the air and has been checked against Venus alone; the blue of the clear air is a choice.' },
    { tag: 'REAL', text: 'With the star behind you, rings of colour stand on a deck of acid cloud. Venus Express photographed this glory on Venus; its droplets measure 1.2 micrometres. The rings are drawn stronger than they would look.', href: 'https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/Venus_glory' },
    { tag: 'REAL', text: 'When a world crosses its star is worked out from its published clock, corrected to the time it is seen from Earth, and shown in your own time. Give or take is one standard error. Worlds whose clocks are too worn or disputed are left out, so the count is the least it can be. Transit times: NASA Exoplanet Archive, retrieved 14 November 2026.', href: 'https://exoplanetarchive.ipac.caltech.edu' },
    { tag: 'REAL', text: 'Going into Jupiter: pressure, temperature and the speed of sound follow a dry adiabat from 166 K at 1 bar. At 22 bar it gives 416 K and 132 km; the Galileo probe measured 429 K and 133 km (Seiff and others 1998). The blue of the gas is the scattering of hydrogen.', href: 'https://doi.org/10.1029/98JE01766' },
    { tag: 'REAL', text: 'What you hear on the way down: the note of the wind is a fifth of the speed of the ship over the width of its rails, and the hollow note is the speed of sound over twice the length of a hollow in the hull. Thunder follows its lightning by the distance over the speed of sound there. A fifth of the true change in loudness is played.' },
    { tag: 'ILLUSTRATIVE', text: 'The ship, its sizes, its hum and its groans are invented, and so are the shapes and colours of the clouds, how fast daylight fades, and where lightning strikes. Lightning itself is real there: spacecraft have seen it in the water clouds. The clouds lie where standard models put them, near 0.7, 2 and 5 bar. The fall runs about six times faster than it would.' },
    { tag: 'ILLUSTRATIVE', text: 'Exposure is set for each world, as a camera would set it. The line at the foot says by how much, and switches it off.' },
    { tag: 'ILLUSTRATIVE', text: 'The air above the clouds is drawn thicker than it is, and the stars of the sky are invented.' }] });
 c.soundButton.remove();                                // nothing here makes a sound
  strip(); rows().then(() => { strip(); if (w) mine(); }, () => {});
  $('other').onclick = async () => { const own = kind === 'now' ? crossing : kind === 'log' ? SHOWN.log : null; if (own) { const rest = own.filter(x => x !== w.name); if (rest.length) show(rest[Math.floor(Math.random() * rest.length)]); return; }
    const all = (await rows()).filter(p => p.pl_rade && p.pl_eqt); for (let i = 0; i < 400; i++) { const p = all[Math.floor(Math.random() * all.length)], g = worldOf(p); if (g && kindOf(g) === kind) return show(p.name); } };
  $('meter').onclick = () => { same = !same; meterWords(); };
  document.querySelectorAll('[data-kind]').forEach(b => { b.onclick = () => { const k = b.dataset.kind; if (k === 'now') { crossers(true); return; } pick(k); if (w) mine(); }; });
  $('keep').onclick = async () => { const name = w.name; try { const r = await (await keep()).toggle(name, !SHOWN.log.includes(name), known); logged(r.names); await mine(); when(r.text); } catch { when('The log did not open in this browser.'); } };
  $('send').onclick = send; $('into').onclick = enter;
  document.addEventListener('visibilitychange', () => { if (document.hidden || !settled) return; recall(); if (kind === 'now') crossers(); });
  show(q.get('p') || FIRST);
}
window.lab = { st, cam, show, wait, enter,
  get detail() { return { scale: T.scale, age, jobs: todo.length, width: T.hdr?.w, height: T.hdr?.h }; },
  size(i) { if (i === null || Number.isInteger(i) && GLOBE[i]) forced = i; },
  get ship() { return ship; }, ours(name) { next = rockOf(OURS[name]); }, get ready() { return !!w && !next && !todo.length && warm >= WARM && open >= 1; }, get w() { return w; }, raw(v) { raw = v ? 1 : 0; }, bake(v) { bake = v; Object.assign(cam, { r: 1.2, k: 1.2, y: cam.yaw, p: cam.pitch, vy: 0 }); spin = w.from ? w.from[0] : spin; }, same(v) { same = v; meterWords(); },
  look(yaw, pitch, r) { cam.yaw = cam.y = yaw * Math.PI / 180; cam.pitch = cam.p = pitch; cam.vy = 0; if (r) cam.r = cam.k = r; } };
