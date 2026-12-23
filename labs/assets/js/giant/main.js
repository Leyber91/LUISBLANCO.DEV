// Exomania, the giants. One world fills the window. Its wind is written on a globe, its cloud is carried along that wind a
// little at a time, and the eye goes round it. giant.js turns the catalogue's numbers into wind, colour, air and exposure.
import { stage, pass, target, cube, chrome, line, reduced } from '../kit/stage.js';
import { JUPITER, WIDTH, COMMON, giantOf, hurry, night, bead } from './giant.js';
import * as FX from './shaders.js';

const $ = id => document.getElementById(id), still = reduced(), q = new URLSearchParams(location.search), say = line('giant-line');
const canvas = $('scene'), F = 2.2, STEP = 0.6, WARM = 90, L = [1, 0, 0], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let P = null, w = null, next = null, band = null, dye = [], flow = [], jobs = 0, f = 0, n = 0, warm = 0, age = 0, open = 0, T = {}, raw = 0, same = false, spin = 0.6, expo = 1;
const cam = { yaw: 1, pitch: 0, r: 1, y: 1, p: 0, k: 1, vy: 0 };

function sizes(st) {
  const g = st.gl; if (T.hdr) { T.hdr.free(); T.mips.forEach(m => m.free()); }
  T = { hdr: target(g, st.px, st.py), mips: [] };
  for (let a = st.px >> 1, b = st.py >> 1, i = 0; i < 7 && Math.min(a, b) > 5; i++, a >>= 1, b >>= 1) T.mips.push(target(g, a, b), target(g, a, b));
}
function table(gl) {                                     // the bands and the winds, two rows
  if (!band) { band = { tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, band.tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.bindTexture(gl.TEXTURE_2D, band.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, WIDTH, 2, 0, gl.RGBA, gl.FLOAT, w.table);
}
function begin(st) {
  w = next; next = null; const gl = st.gl; table(gl);
  if (!dye.length) { const N = Math.max(st.px, st.py) > 1100 ? 1024 : 512; dye = [0, 1].map(() => cube(gl, N, { mip: true })); flow = [0, 1].map(() => cube(gl, N / 4)); }
  age = 0; warm = 0; jobs = 0; f = 0; open = 0; expo = 1; spin = w.storms[0].lon - w.view.yaw * 0.62;
  flows(flow[0]); for (let i = 0; i < 6; i++) carry(i, 1); swapDye();
  place(true); words();
}
const S4 = new Float32Array(48), A4 = new Float32Array(48), W4 = new Float32Array(12);
function weather() {                                     // where the storms are now
  w.storms.forEach((s, i) => { const c = Math.cos(s.lat); S4.set([c * Math.cos(s.lon), Math.sin(s.lat), c * Math.sin(s.lon), s.spin * w.pace * Math.min(s.a, s.b) * 1.25], i * 4); A4.set([s.a, s.b, s.tint, 0], i * 4); });
  if (w.real) W4.set([0.128, 13, 0.030, 0.00034, -0.128, 17, 0.026, 0.0002, 0, 0, 1, 0]);      // the row of plumes at 7 degrees north
  else if (w.jets < 2.5) W4.set([0.36, 4, 0.16, 0.0011, -0.36, 4, 0.16, 0.0011, 0, 0, 1, 0]); else W4.fill(0);
  return { Storm: { v: S4, n: 4 }, Shape: { v: A4, n: 4 }, Wave: { v: W4, n: 4 }, Count: w.storms.length, Band: band, Seed: (w.seed % 997) * 0.37, T: age * STEP };
}
const blow = (to, i) => P.flow({ ...weather(), N: to.n, Face: i, Fine: w.jets < 2.5 ? 3.2 : 7.5 }, to.face[i]);
const flows = to => { for (let i = 0; i < 6; i++) blow(to, i); };
const carry = (i, fresh = 0) => P.carry({ ...weather(), Flow: flow[0], Dye: dye[0], N: dye[1].n, Face: i, Relax: 0.03, Fresh: fresh }, dye[1].face[i]);
const swapDye = () => { dye[1].mips(); dye.reverse(); };
function drift() { age++; for (const s of w.storms) s.lon -= 0.0011 * Math.cos(s.lat * 7); }
function job(i) { if (i < 6) carry(i); else blow(flow[1], i - 6); }
function turn(st, dt) {                                  // the weather: twelve small jobs a step, spread over its frames
  if (warm < WARM) { for (let k = 0; k < 6 && warm < WARM; k++, warm++) { for (let i = 0; i < 12; i++) job(i); swapDye(); flow.reverse(); drift(); } return; }
  if (still) return;
  f += dt / STEP;
  while (jobs < 12 && jobs / 12 < f) job(jobs++);
  if (f >= 1) { while (jobs < 12) job(jobs++); swapDye(); flow.reverse(); drift(); jobs = 0; f = Math.min(f - 1, 0.5); }
}
// ---- the eye ----------------------------------------------------------------------------------------------------------
const wide = () => st.w > st.h, home = () => (wide() ? 1.2 : 1.24);
function place(now) { Object.assign(cam, { yaw: w.view.yaw, pitch: w.view.pitch, r: home(), vy: 0 }); if (now) Object.assign(cam, { y: cam.yaw - (still ? 0 : 0.22), p: cam.pitch, k: cam.r }); }
function eye(st) {
  const far = Math.sqrt(1 + (F / cam.k) ** 2), a = cam.y, c = Math.cos(cam.p), e = [c * Math.cos(a), Math.sin(cam.p), c * Math.sin(a)];
  const z = e.map(x => -x), rl = Math.hypot(z[0], z[2]) || 1, x = [-z[2] / rl, 0, z[0] / rl], y = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
  const out = clamp((cam.k - 0.35) / 0.8, 0, 1), off = wide() ? [(w.own ? 0.58 : 0.36) * out, 0.02] : [0.10 * out, 0.24 * out];
  // the star is ahead when the planet does not hide it
  const dot = z[0] * L[0] + z[1] * L[1] + z[2] * L[2], ang = Math.acos(clamp(dot, -1, 1)), lim = Math.asin(1 / far), sun = Math.max(w.starAngle, 0.004);
  return { at: e.map(v => v * far), M: new Float32Array([...x, ...y, ...z]), off, seen: clamp((ang - lim + sun) / (2 * sun), 0, 1) };
}
function globe() {                                       // local to world: spun about its axis, then leaned
  const s = Math.sin(spin), c = Math.cos(spin), a = Math.sin(w.tilt), b = Math.cos(w.tilt);
  return new Float32Array([b * c, a * c, -s, -a, b, 0, b * s, a * s, c]);
}
function draw(t, dt, st) {
  if (!P) { P = {}; for (const [k, s] of [['flow', FX.FLOW], ['carry', FX.CARRY], ['space', FX.SPACE], ['down', FX.DOWN], ['up', FX.UP], ['film', FX.FILM]]) P[k] = pass(st.gl, s); }
  for (const k in P) if (!P[k].ready()) return;
  if (next && (!w || (open -= dt * 3) <= 0)) begin(st);
  if (!w) return;
  turn(st, dt);
  if (warm >= WARM && !next) open = Math.min(1, open + dt / (still ? 0.01 : 1.1));
  spin += still ? 0 : w.turn * dt;
  if (!st.p.held) { cam.yaw += cam.vy * dt; cam.vy *= Math.exp(-dt * 2.2); }
  const soft = still ? 1 : 1 - Math.exp(-dt * (st.p.held ? 14 : 2.4)); cam.y += (cam.yaw - cam.y) * soft; cam.p += (cam.pitch - cam.p) * soft; cam.k += (cam.r - cam.k) * soft;
  expo += ((same ? COMMON : w.exposure) / w.exposure - expo) * (still ? 1 : 1 - Math.exp(-dt * 2.5));
  const v = eye(st), full = raw ? 1 : w.exposure * expo * (same ? 1 : 2 ** night(w, cam.y));
  if (n % 20 === 0) meterWords();
  document.documentElement.classList.toggle('near', cam.r > 1.36);
  P.space({ R: [st.px, st.py], Off: raw ? [0, 0] : v.off, Eye: v.at, M: v.M, Turn: globe(), L, Light: raw ? [1, 1, 1] : w.light, Star: w.star, StormC: w.colC, Air: w.air, Glow: raw ? [0, 0, 0] : w.glow,
    F, Flat: w.flat, K: f, H: w.H, Tau: w.tau, Sun: Math.max(w.starAngle, 0.004), Hot: w.hottest, Cold: w.coldest, Shift: w.shift, Seen: v.seen, Haze: w.haze, Raw: raw, Relief: 0.55, Swing: w.own ? 0.045 : 0.085, Dim: 0.5 / full, N: dye[0].n, Band: band, Flow: flow[0], Dye: dye[0] }, T.hdr);
  const m = T.mips, c = m.length / 2, size = x => [x.w, x.h];
  for (let i = 0; i < c; i++) P.down({ A: i ? m[2 * i - 2] : T.hdr, R: size(m[2 * i]), First: i ? 0 : 1, Expo: full }, m[2 * i]);
  for (let i = c - 2; i >= 0; i--) P.up({ A: i === c - 2 ? m[2 * c - 2] : m[2 * i + 3], B: m[2 * i], R: size(m[2 * i]) }, m[2 * i + 1]);
  P.film({ A: T.hdr, B: m[1], R: [st.px, st.py], Expo: full, Open: Math.max(0, open) ** 1.5, Raw: raw, T: n++ % 64 });
}
// ---- the page ---------------------------------------------------------------------------------------------------------
const SHOWN = ['Jupiter', 'WASP-121 b', 'GJ 1214 b', 'HD 189733 b', 'K2-18 b', 'bet Pic b', 'Kepler-51 d', 'HAT-P-11 b', 'HD 80606 b'];
const BEAD = 27 / 21;                                    // CSS pixels of radius for one Earth radius, so the strip is a ruler too
function strip() {                                       // the worlds themselves, side by side at one scale
  const box = $('foot'), had = new Set([...box.querySelectorAll('[data-world]')].map(b => b.dataset.world)), other = $('other');
  for (const name of SHOWN) {
    const p = name === 'Jupiter' ? JUPITER : list && list.find(x => x.name === name), g = p && !had.has(name) && giantOf(p); if (!g) continue;
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), k = 2, d = 58;
    b.type = 'button'; b.dataset.world = name; b.setAttribute('aria-pressed', String(!!(next || w) && (next || w).name === name)); b.setAttribute('aria-label', name); s.textContent = name; s.setAttribute('aria-hidden', 'true');
    c.width = c.height = d * k; c.getContext('2d').putImageData(new ImageData(bead(g, d * k, Math.max(2.5, g.R * BEAD) * k), d * k), 0, 0);
    b.style.setProperty('--r', `${Math.max(2.5, g.R * BEAD) * 2 + 8}px`); b.append(c, s); b.onclick = () => show(name); box.insertBefore(b, other);
  }
}
let list = null, reading = null;
const rows = () => (reading ||= import('../exoplanet/catalog.js').then(c => c.loadSnapshot()).then(r => (list = r.list)));
async function show(name) {
  try {
    const p = name === 'Jupiter' ? JUPITER : (await rows()).find(x => x.name.toLowerCase() === name.toLowerCase()), g = p && giantOf(p);
    if (!g) { say(p ? `${p.name} has a surface, and this view draws only worlds without one.` : `The catalogue has no world called ${name}.`); if (!w) show('Jupiter'); return; }
    next = g; g.row = p; say('');
    const u = new URL(location.href); u.searchParams.set('p', p.name); history.replaceState(null, '', u);
    document.querySelectorAll('[data-world]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.world === p.name)));
  } catch { say('The catalogue did not load. Jupiter is still here.'); if (!w) show('Jupiter'); }
}
const fmt = x => Math.round(x).toLocaleString('en-US');
function words() {
  $('name').textContent = w.name;
  const size = `${w.R.toFixed(1)} times as wide as Earth`, temp = `${fmt(w.Teq)} K`;
  $('what').textContent = w.real ? `Ours, to check the others by. ${size}.` : w.own ? `${size}, ${temp}. Far from its star, and still hot from its birth.` : w.swings ? `${size}. A stretched orbit takes it from heat to cold and back.` : w.locked ? `${size}, ${temp}, one face always to its star.` : `${size}, ${temp}.`;
  $('fast').textContent = `Winds ${fmt(Number(hurry(w, STEP).toPrecision(2)))} times faster than nature`;
  meterWords();
}
function meterWords() {
  const s = w.stops + night(w, cam.y), a = Math.abs(s).toFixed(1); $('meter').setAttribute('aria-pressed', String(same));
  $('meter').textContent = same ? 'One exposure for every world' : a === '0.0' ? 'Exposure unchanged' : `Exposure ${s > 0 ? 'opened' : 'closed'} ${a} stops`;
}
const st = stage({ canvas, gl: true, resize: sizes, frame: draw, start: 0, scales: [1] , maxDpr: 1.5 });
if (st) {
  let from = null;
  st.on('down', p => { from = [p.x, p.y, cam.yaw, cam.pitch]; cam.vy = 0; });
  st.on('move', p => { if (!p.held || !from) return; const k = Math.min(st.w, st.h); cam.yaw = from[2] + (p.x - from[0]) * st.w / k * 2.6 / Math.max(1, cam.r); cam.pitch = clamp(from[3] + (p.y - from[1]) * st.h / k * 1.8 / Math.max(1, cam.r), -1.35, 1.35); cam.vy = clamp(p.dx * st.w / k * 40, -1.2, 1.2); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.r = clamp(cam.r * Math.exp(-e.deltaY * 0.0012), 0.35, 2.6); }, { passive: false });
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (d) { cam.yaw += d[0]; cam.pitch = clamp(cam.pitch + d[1], -1.35, 1.35); e.preventDefault(); } else if (e.key === '+' || e.key === '=') cam.r = Math.min(2.6, cam.r * 1.15); else if (e.key === '-') cam.r = Math.max(0.35, cam.r / 1.15); });
  const c = chrome(st, { name: 'Exomania, the giants', about: 'Worlds without a surface, drawn from the numbers in the NASA Exoplanet Archive. The size, the temperature and the light of the star are the catalogue\'s. Nobody has seen the clouds of any world outside the Solar System.', sources: [
    { tag: 'REAL', text: 'Radius, temperature, orbit and star: NASA Exoplanet Archive, composite parameters, the snapshot of the survey page.', href: 'https://exoplanetarchive.ipac.caltech.edu' },
    { tag: 'REAL', text: 'The number of jets follows from size, spin and wind speed (Showman, Cho and Menou 2010, eq. 39).', href: 'https://arxiv.org/abs/0911.3170' },
    { tag: 'REAL', text: 'The glow of a hot world is black-body light at three wavelengths, 610, 550 and 465 nm, at the temperatures of its day and its night.' },
    { tag: 'ILLUSTRATIVE', text: 'Where each band, eddy and storm lies, the wind speed, and the length of the day of a world not locked to its star. They grow from the name, so each world keeps its face. Jupiter\'s bands and winds are rounded by hand from the known pattern.' },
    { tag: 'ILLUSTRATIVE', text: 'Exposure is set for each world, as a camera would set it. The line at the foot says by how much, and switches it off.' },
    { tag: 'ILLUSTRATIVE', text: 'The air above the clouds is drawn thicker than it is, and the stars of the sky are invented.' }] });
  c.soundButton.remove();                                // nothing here makes a sound
  strip(); rows().then(strip, () => {});
  $('other').onclick = async () => { const all = (await rows()).filter(p => p.pl_rade > 1.9 && p.pl_eqt); for (let i = 0; i < 60; i++) { const p = all[Math.floor(Math.random() * all.length)]; if (giantOf(p)) return show(p.name); } };
  $('meter').onclick = () => { same = !same; meterWords(); };
  show(q.get('p') || SHOWN[0]);
}
window.lab = { st, cam, show, get ready() { return !!w && !next && warm >= WARM && open >= 1; }, get w() { return w; }, raw(v) { raw = v ? 1 : 0; }, same(v) { same = v; meterWords(); },
  look(yaw, pitch, r) { cam.yaw = cam.y = yaw * Math.PI / 180; cam.pitch = cam.p = pitch; cam.vy = 0; if (r) cam.r = cam.k = r; } };
