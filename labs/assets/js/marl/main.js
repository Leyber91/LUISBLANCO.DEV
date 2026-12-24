// The page: one animal, one pool, one finger. The movement is in sim.js, the shape in body.js, the light in shaders.js.
import { stage, pass, target, chrome, reduced } from '../kit/stage.js';
import { marl, step, touch, HZ, N } from './sim.js';
import { body, F } from './body.js';
import { view, clip, ground } from './view.js';
import * as X from './shaders.js';

const canvas = document.getElementById('scene'), calm = reduced();
const beast = body(), V = Float32Array;
let P, rt, vao, shadow, m, cam, late = 0, last = null;
const rips = [], prints = []; let rip = new V(32), prn = new V(64), foot = new V(24), ring = null, frames = [];

function boot(gl) {
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  P = { skin: pass(gl, X.SKIN), norm: pass(gl, X.NORM), noise: pass(gl, X.NOISE), depth: pass(gl, X.DEPTH, X.VS), body: pass(gl, X.BODY, X.VS), frill: pass(gl, X.FRILL, X.VS), veil: pass(gl, X.VEIL, X.VS), ground: pass(gl, X.GROUND), sky: pass(gl, X.SKY), down: pass(gl, X.DOWN), up: pass(gl, X.UP), post: pass(gl, X.POST) };
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  const mips = t => { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  const o = { float: false, repeat: true }, a = target(gl, 1024, 1024, { repeat: true }), s = target(gl, 1024, 1024, o), n = target(gl, 512, 512, o);
  P.skin({ uR: [1024, 1024] }, a); P.norm({ uR: [1024, 1024], uA: a }, s); P.noise({ uR: [512, 512] }, n); a.free();
  P.S = mips(s); P.N = mips(n);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  vao.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vao.b); gl.bufferData(gl.ARRAY_BUFFER, beast.v.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, c, at] of [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 4, 8]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, F * 4, at * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, beast.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const q = 1024; shadow = { w: q, h: q, tex: gl.createTexture(), fb: gl.createFramebuffer() };
  gl.bindTexture(gl.TEXTURE_2D, shadow.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, q, q, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
}

const buffer = (gl, w, h, n, f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (n) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); return r; };
function resize(st) {
  const gl = st.gl; if (!P) boot(gl);
  if (rt) { for (const t of [rt.main, rt.re, ...rt.b, ...rt.u]) t.free(); gl.deleteFramebuffer(rt.ms.fb); for (const r of [rt.ms.c, rt.ms.d, rt.rd]) gl.deleteRenderbuffer(r); }
  const w = st.px, h = st.py, hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1), main = target(gl, w, h), re = target(gl, hw, hh), rd = buffer(gl, hw, hh, 0, gl.DEPTH_COMPONENT24);
  gl.bindFramebuffer(gl.FRAMEBUFFER, re.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
  const cf = main.float ? gl.RGBA16F : gl.RGBA8, most = gl.getInternalformatParameter(gl.RENDERBUFFER, cf, gl.SAMPLES), n = Math.min(4, (most && most[0]) || 0);
  const ms = { w, h, fb: gl.createFramebuffer(), c: buffer(gl, w, h, n, cf), d: buffer(gl, w, h, n, gl.DEPTH_COMPONENT24) };
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
  const b = [], u = []; for (let i = 0, x = hw, y = hh; i < 5; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); b.push(target(gl, x, y)); if (i < 4) u.push(target(gl, x, y)); }
  rt = { main, re, rd, ms, b, u };
  const c = view(st.w / st.h);
  if (!m) { cam = c; m = marl({ ...c, start: calm ? c.goal : c.start }); if (calm) for (let i = 0; i < 90; i++) step(m, 1 / HZ, { calm }); else for (let i = 0; i < 30; i++) step(m); m.events.length = 0; }
  else if (Math.abs(c.asp - cam.asp) > 0.02) { cam = c; m.arrived = false; Object.assign(m.layout, { goal: c.goal, x: c.x, yaw: c.yaw, pool: c.pool }); } else cam = c;
}

/** The sun's own view of the animal, for the shadow. */
function sunMatrix() {
  const L = X.LIGHT, n = Math.hypot(...L), f = L.map(v => v / n), r0 = [f[2], 0, -f[0]], rn = Math.hypot(...r0), r = r0.map(v => v / rn), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], c = [m.x, 0.9, m.z + 0.5], k = 4.6, d = 9, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return [r[0] / k, u[0] / k * 1.5, -f[0] / d, 0, r[1] / k, u[1] / k * 1.5, -f[1] / d, 0, r[2] / k, u[2] / k * 1.5, -f[2] / d, 0, -dot(r, c) / k, -dot(u, c) / k * 1.5, dot(f, c) / d, 1];
}

function events(t) {
  for (const e of m.events) {
    if (e.k === 'ripple' || e.k === 'land') { rips.unshift({ x: e.x, z: e.z, t, a: e.k === 'land' ? 0.45 : e.a }); rips.length = Math.min(8, rips.length); }
    if (e.k === 'land') { prints.unshift({ x: e.x, z: e.z, t }); prints.length = Math.min(16, prints.length); }
    if (e.k === 'touch' && !ring) ring = { x: Math.max(-cam.pool.rx * 0.05, Math.min(cam.pool.rx * 0.05, e.x)), z: cam.pool.z + 0.15, t: t + 0.5 };
    if (sound) sound(e);
  }
  m.events.length = 0;
  rip.fill(0); rips.forEach((r, i) => rip.set([r.x, r.z, t - r.t, r.a], i * 4));
  prn.fill(0); prints.forEach((p, i) => prn.set([p.x, p.z, 0, Math.min(1, (t - p.t) * 6) * (i > 11 ? (16 - i) / 5 : 1)], i * 4));
}

let acc = 0;
function frame(t, dt, st) {
  const gl = st.gl; if (!rt) return;
  frames.push(dt * 1000); if (frames.length > 240) frames.shift();
  acc = Math.min(acc + dt, 0.1); while (acc >= 1 / HZ) { step(m, 1 / HZ, { calm }); acc -= 1 / HZ; }
  events(t); beast.build(m);
  gl.bindBuffer(gl.ARRAY_BUFFER, vao.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, beast.v);
  m.limbs.forEach((l, i) => { const k = Math.round(N * (l.walk ? 0.78 : 0.86)) * 3, y = l.at[k + 1]; foot.set([l.at[k], l.at[k + 2], l.rad * 1.1, Math.max(0, 1 - y * 2.2)], i * 4); });
  const M = clip(cam), LM = sunMatrix(), C = [0, cam.h, 0], g = m.shine, T = calm ? 0 : t;
  const all = { uL: X.LIGHT, uT: T, uC: C, uV: [cam.asp, cam.t, cam.shift, 0], uNo: P.N, uSh: shadow, uLM: LM, uGlow: [...g, Math.max(0, m.look.glow) * 0.4] };
  const draw = (p, u, to, from, n) => { p(u, to, gl.TRIANGLES, 0); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2); gl.bindVertexArray(null); };
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb); gl.viewport(0, 0, shadow.w, shadow.h); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); draw(P.depth, { uM: LM, uFlip: 1 }, shadow, 0, beast.solid); gl.disable(gl.POLYGON_OFFSET_FILL);
  const scene = (to, flip) => {
    gl.disable(gl.DEPTH_TEST);
    if (flip < 0) { P.sky({ ...all, uR: [to.w, to.h] }, to); } else P.ground({ ...all, uR: [st.px, st.py], uRe: rt.re, uPool: [cam.pool.x, cam.pool.z, cam.pool.rx, cam.pool.rz], uRip: { v: rip, n: 4 }, uPrint: { v: prn, n: 4 }, uFoot: { v: foot, n: 4 }, uBody: [m.x, m.z, m.yaw, 0.42], uStone: [m.stone.x, m.stone.z, m.stone.r, 0], uRing: ring ? [ring.x, ring.z, Math.min(cam.pool.rz * 0.46, cam.pool.rx * 0.30), Math.max(0, Math.min(1, (t - ring.t) / 5))] : [0, 0, 1, 0] }, to);
    gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    draw(P.body, { ...all, uM: M, uFlip: flip, uSkin: P.S, uLow: flip < 0 ? 1 : 0 }, to, 0, beast.solid);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    draw(P.frill, { ...all, uM: M, uFlip: flip, uLow: flip < 0 ? 1 : 0 }, to, beast.solid, beast.count - beast.solid);
    gl.disable(gl.BLEND);
    if (flip > 0) { gl.colorMask(false, false, false, true); draw(P.veil, { ...all, uM: M, uFlip: flip }, to, beast.solid, beast.count - beast.solid); gl.colorMask(true, true, true, true); }
    gl.depthMask(true);
  };
  scene(rt.re, -1); scene(rt.ms, 1);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.main.fb); gl.blitFramebuffer(0, 0, st.px, st.py, 0, 0, st.px, st.py, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);
  rt.b.forEach((b, i) => P.down({ uR: [b.w, b.h], uA: i ? rt.b[i - 1] : rt.main, uFirst: i ? 0 : 1 }, b));
  for (let i = 3; i >= 0; i--) P.up({ uR: [rt.u[i].w, rt.u[i].h], uA: rt.b[i], uB: i === 3 ? rt.b[4] : rt.u[i + 1] }, rt.u[i]);
  late = Math.min(1, late + dt * 1.3);
  P.post({ ...all, uR: [st.px, st.py], uA: rt.main, uB: rt.u[0], uIn: calm ? 1 : late * late * (3 - 2 * late), uMist: 1 }, null);
}

// ---- sound: water close by, mist as a low hush, a wet thud for each foot ------------------------------------------------------------
let sound = null;
function hear(ac, st) {
  const len = ac.sampleRate * 3, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < len; i++) { y = y * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = y; }
  const bed = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); bed.buffer = b; bed.loop = true; lp.frequency.value = 420; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.10, ac.currentTime + 3); bed.connect(lp).connect(g).connect(st.out); bed.start();
  const hit = (f0, f1, s, v, cut, x) => { const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(), n = ac.createBufferSource(), q = ac.createBiquadFilter(), na = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, x / 5)); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + s); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + s); n.buffer = b; q.type = 'bandpass'; q.frequency.value = cut; na.gain.setValueAtTime(v * 1.1, t); na.gain.exponentialRampToValueAtTime(0.0001, t + s * 0.8); o.connect(a).connect(p); n.connect(q).connect(na).connect(p); p.connect(st.out); o.start(t); n.start(t, Math.random() * 2, s); o.stop(t + s); };
  sound = e => { if (e.k === 'land') hit(74, 34, 0.55, 0.42, 260, e.x); else if (e.k === 'ripple' && e.a > 0.5) hit(420, 210, 0.38, 0.05, 900, e.x); };
}

const st = stage({ canvas, gl: true, frame: (t, dt, s) => frame(t, dt, s), resize, scales: [1, 0.85, 0.7, 0.55, 0.42], start: 1, target: 20, maxDpr: 1.5 });
if (st) {
  st.on('down', p => { const g = ground(cam, p.x, p.y); last = g; if (g) touch(m, g, true); });
  let drip = 0;
  st.on('move', p => { if (!p.held) return; const g = ground(cam, p.x, p.y); if (!g) return; touch(m, g, !last); if (last && Math.hypot(g[0] - last[0], g[1] - last[1]) > 0.35 && st.t - drip > 0.22) { drip = st.t; last = g; m.events.push({ k: 'ripple', x: g[0], z: g[1], a: 0.4 }); } last ||= g; });
  st.on('up', () => { touch(m, null); last = null; });
  st.sound(hear);
  let key = null; canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3], Enter: [0, 0], ' ': [0, 0] }[e.key]; if (!d) return; e.preventDefault(); const c = cam.pool, was = key; key = [Math.max(-c.rx * 0.8, Math.min(c.rx * 0.8, (key ? key[0] : 0) + d[0])), Math.max(c.z - c.rz * 0.8, Math.min(c.z + c.rz * 0.8, (key ? key[1] : c.z) + d[1]))]; touch(m, key, !was || !d[0] && !d[1]); });
  canvas.addEventListener('keyup', () => { touch(m, null); }); canvas.addEventListener('blur', () => { key = null; touch(m, null); });
}
chrome(st, { name: 'Low Water', about: 'An animal called Marl works a tidal flat at dusk. Touch the water and it answers.', sources: [
  { tag: 'ILLUSTRATIVE', text: 'Marl, its shore and its frill are invented for this lab.' },
  { tag: 'REAL', text: 'A long limb reaches as an octopus arm does: a bend travels from the base to the tip. Levy and Hochner 2017, Frontiers in Physiology.', href: 'https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full' },
  { tag: 'REAL', text: 'No fixed gait: the next limb is the one whose push serves the travel, as reported for octopus crawling in the same review.', href: 'https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2017.00164/full' },
  { tag: 'REAL', text: 'The skin is bumps with cracks in the troughs between them, the pattern described for African elephant skin. Martins and others 2018, Nature Communications.', href: 'https://www.nature.com/articles/s41467-018-06257-3' },
] });
window.marl = { get m() { return m; }, get st() { return st; }, frames, go(z) { m.z = z; } };
