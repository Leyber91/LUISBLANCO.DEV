// The stage: what a lab that fills the whole window needs before its own idea starts.
// One canvas sized to the frame time, one pointer for finger and mouse, sound that waits for the first touch,
// a page that sleeps when nobody sees it, and one sheet of sources. A lab writes its scene and nothing below.
//
//   const st = stage({ canvas, gl: true, frame(t, dt, st) {...}, resize(st) {...} });
//   st.on('down' | 'move' | 'up' | 'cancel', p => ...)   p: {x, y, dx, dy, speed, held, id}; x and y are 0..1, y grows downward
//   st.sound(ctx => { ...build nodes, connect to st.out... })  runs once, after the first touch
//   st.pause() st.resume() st.destroy()

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function stage({ canvas, gl = false, frame, resize, scales = [1, 0.8, 0.62, 0.5, 0.4], start = 1, target = 19, maxDpr = 2, still = false, glOptions = {} }) {
  const st = { canvas, w: 0, h: 0, px: 0, py: 0, dpr: 1, t: 0, scale: scales[start], reduced: reduced(), gl: null, g2: null, frames: 0 };
  if (gl) {
    st.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', ...glOptions });
    if (!st.gl) { document.documentElement.classList.add('no-gl'); return null; }
  } else st.g2 = canvas.getContext('2d');

  // ---- size -------------------------------------------------------------------------------------------------------
  let rung = start;
  function fit() {
    const r = canvas.getBoundingClientRect();
    st.w = r.width; st.h = r.height;
    st.dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    st.scale = scales[rung];
    const k = st.dpr * (gl ? st.scale : 1);
    const px = Math.max(2, Math.round(st.w * k)), py = Math.max(2, Math.round(st.h * k));
    if (px === st.px && py === st.py) return;
    st.px = canvas.width = px; st.py = canvas.height = py;
    if (gl) st.gl.viewport(0, 0, px, py); else st.g2.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    if (resize) resize(st);
  }
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  // ---- frame time decides the size of the picture ----------------------------------------------------------------
  let bucket = [], took = 0, calm = 0, floor = 0;
  function measure(ms) {
    if (!gl || ms > 2000) return;
    bucket.push(ms); took += ms;
    if (bucket.length < 40 && (took < 2000 || bucket.length < 6)) return;      // a phone that needs a quarter of a second a frame is not asked for forty of them
    const mid = bucket.sort((a, b) => a - b)[bucket.length >> 1];
    bucket = []; took = 0;
    if (mid > target && rung < scales.length - 1) { rung++; floor = rung; calm = 0; fit(); }
    else if (mid < target * 0.6 && rung > 0 && ++calm > 5 && rung - 1 >= floor) { rung--; calm = 0; fit(); }
  }

  // ---- clock ------------------------------------------------------------------------------------------------------
  let raf = 0, last = 0, run = false, dead = false, asked = true;
  function tick(now) {
    raf = 0;
    if (!run || dead) return;
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.05, ms / 1000);
    st.t += dt;
    st.frames++;
    if (st.w) frame(st.t, dt, st);
    measure(ms);
    if (!still || asked) { asked = false; raf = requestAnimationFrame(tick); }
  }
  const go = () => { if (run && !dead && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  st.ask = () => { asked = true; go(); };        // for a page that draws only when something changed (still: true)
  st.resume = () => { run = true; if (ac && !muted) ac.resume(); go(); };
  st.pause = () => { run = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (ac) ac.suspend(); };

  // ---- pointer ----------------------------------------------------------------------------------------------------
  const subs = { down: [], move: [], up: [], first: [], cancel: [] };
  st.on = (k, f) => { subs[k].push(f); return st; };
  st.p = { x: 0.5, y: 0.5, dx: 0, dy: 0, speed: 0, held: false, id: -1 };
  let first = true, tl = 0;
  const say = k => { for (const f of subs[k]) f(st.p, st); };
  function read(e, k) {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const now = performance.now(), d = Math.max(1, now - tl);
    st.p.dx = k === 'down' ? 0 : x - st.p.x; st.p.dy = k === 'down' ? 0 : y - st.p.y;
    st.p.speed = Math.hypot(st.p.dx * r.width, st.p.dy * r.height) / d;      // CSS pixels per millisecond
    st.p.x = x; st.p.y = y; st.p.id = e.pointerId; tl = now;
  }
  const L = [];
  const add = (el, ev, f, o) => { el.addEventListener(ev, f, o); L.push(() => el.removeEventListener(ev, f, o)); };
  canvas.style.touchAction = 'none';
  add(canvas, 'pointerdown', e => {
    if (st.p.held) return;                       // one finger at a time: the second one waits
    read(e, 'down'); st.p.held = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer left already */ }
    wake(); say('down');
  });
  add(canvas, 'pointermove', e => { if (st.p.held && e.pointerId !== st.p.id) return; read(e, 'move'); say('move'); });
  const up = e => { if (!st.p.held || e.pointerId !== st.p.id) return; read(e, 'up'); st.p.held = false; wake(); say('up'); };   // a phone counts the lift as the touch that allows sound
  add(canvas, 'pointerup', up);
  add(canvas, 'pointercancel', e => { if (!subs.cancel.length) return up(e); if (st.p.held && e.pointerId === st.p.id) { st.p.held = false; say('cancel'); } });      // the system took the touch: a page that decides on the lift can put things back
  add(canvas, 'contextmenu', e => e.preventDefault());
  add(window, 'keydown', () => wake());

  // ---- sound: silent until the first touch, one mark to switch it off, the choice is kept ------------------------
  let ac = null, build = [], muted = false;
  try { muted = localStorage.getItem('labs.sound') === 'off'; } catch { /* storage is closed */ }
  st.sound = f => { build.push(f); if (ac) f(ac, st); };
  function wake() {
    if (first) { first = false; say('first'); document.documentElement.classList.add('touched'); }
    if (ac) { if (!muted && run && ac.state === 'suspended') ac.resume(); return; }
    if (!build.length || muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = st.ac = new AC();
    st.out = ac.createGain(); st.out.gain.value = 0.8;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12;
    st.out.connect(lim).connect(ac.destination);
    for (const f of build) f(ac, st);
  }
  st.mute = v => {
    muted = v;
    try { localStorage.setItem('labs.sound', v ? 'off' : 'on'); } catch { /* storage is closed */ }
    if (v) { if (ac) ac.suspend(); } else { wake(); if (ac) ac.resume(); }
  };
  st.muted = () => muted;

  if (gl) {                                      // the system may take the graphics card away; when it gives it back, the page starts again
    add(canvas, 'webglcontextlost', e => { e.preventDefault(); st.pause(); });
    add(canvas, 'webglcontextrestored', () => location.reload());
  }

  // ---- sleep when hidden ------------------------------------------------------------------------------------------
  add(document, 'visibilitychange', () => { if (document.hidden) st.pause(); else st.resume(); });
  st.destroy = () => { st.pause(); dead = true; ro.disconnect(); for (const f of L) f(); if (ac) ac.close(); };
  fit();
  st.resume();
  return st;
}

// ---- WebGL2, the short way ------------------------------------------------------------------------------------------
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

/** A full-screen program. pass(fs)(uniforms, target) draws it. A uniform is a number, a list of 2, 3, 4, 9 or 16 numbers, a texture made by target() or image(), or {v: Float32Array, n: numbers in each}. */
export function pass(gl, fs, vs = VS) {
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs), p = gl.createProgram();
  gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  let ok = false;
  const loc = new Map(), kind = new Map();
  function check() {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error('shader: ' + (gl.getShaderInfoLog(b) || gl.getShaderInfoLog(a) || gl.getProgramInfoLog(p)));
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const u = gl.getActiveUniform(p, i), name = u.name.replace(/\[0\]$/, '');
      loc.set(name, gl.getUniformLocation(p, u.name)); kind.set(name, u.type);
    }
    ok = true;
  }
  const draw = (u = {}, to = null, mode = gl.TRIANGLES, count = 3) => {
    if (!ok) check();
    gl.useProgram(p);
    let unit = 0;
    for (const k in u) {
      const l = loc.get(k), v = u[k];
      if (!l || v == null) continue;
      if (v.cube) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_CUBE_MAP, v.cube); gl.uniform1i(l, unit++); }
      else if (v.vol) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, v.vol); gl.uniform1i(l, unit++); }
      else if (v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); }
      else if (v.v) gl[`uniform${v.n}fv`](l, v.v);
      else if (typeof v === 'number') { const t = kind.get(k); if (t === gl.INT || t === gl.BOOL) gl.uniform1i(l, v); else gl.uniform1f(l, v); }
      else if (v.length === 9) gl.uniformMatrix3fv(l, false, v);
      else if (v.length === 16) gl.uniformMatrix4fv(l, false, v);
      else gl[`uniform${v.length}fv`](l, v);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    gl.viewport(0, 0, to ? to.w : gl.drawingBufferWidth, to ? to.h : gl.drawingBufferHeight);
    gl.drawArrays(mode, 0, count);
  };
  /** False while the driver is still compiling: draw the opening picture until it turns true. */
  draw.ready = () => ok || !ext || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR);
  draw.free = () => gl.deleteProgram(p);
  return draw;
}

/** A picture the shader can write: half float when the machine allows it, else 8 bits. */
export function target(gl, w, h, { float = true, linear = true, repeat = false } = {}) {
  const f = float && gl.getExtension('EXT_color_buffer_float');
  const t = { w, h, tex: gl.createTexture(), fb: gl.createFramebuffer(), float: !!f };
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, f ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, f ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  const q = linear ? gl.LINEAR : gl.NEAREST, r = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, q], [gl.TEXTURE_MAG_FILTER, q], [gl.TEXTURE_WRAP_S, r], [gl.TEXTURE_WRAP_T, r]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  t.free = () => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };
  return t;
}

/** Six square pictures that close into a globe, each written by a pass: pass(u, c.face[i]); read in a shader as a samplerCube. c.mips() after the six are written. */
export function cube(gl, n, { mip = false, full = false } = {}) {   // full: 32 bits a channel, read texel by texel
  const f = gl.getExtension('EXT_color_buffer_float'), t = { n, cube: gl.createTexture(), face: [], float: !!f }, C = gl.TEXTURE_CUBE_MAP;
  gl.bindTexture(C, t.cube);
  gl.texStorage2D(C, mip ? Math.floor(Math.log2(n)) + 1 : 1, f ? (full ? gl.RGBA32F : gl.RGBA16F) : gl.RGBA8, n, n);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, full ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, full ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(C, k, v);
  for (let i = 0; i < 6; i++) {
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t.cube, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    t.face.push({ fb, w: n, h: n });
  }
  t.mips = () => { gl.bindTexture(C, t.cube); gl.generateMipmap(C); };
  t.free = () => { gl.deleteTexture(t.cube); t.face.forEach(x => gl.deleteFramebuffer(x.fb)); };
  return t;
}

/** A cube of tiled noise or any other volume, 8 bits a channel, written slice by slice by a pass: pass(u, v.slice[k]); read in a shader as a sampler3D. v.mips() after the last. */
export function volume(gl, n) {
  const t = { n, vol: gl.createTexture(), slice: [] }, V = gl.TEXTURE_3D; gl.bindTexture(V, t.vol);
  gl.texStorage3D(V, Math.floor(Math.log2(n)) + 1, gl.RGBA8, n, n, n);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(V, k, v);
  for (let i = 0; i < n; i++) { const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t.vol, 0, i); t.slice.push({ fb, w: n, h: n }); }
  t.mips = () => { gl.bindTexture(V, t.vol); gl.generateMipmap(V); t.slice.forEach(x => gl.deleteFramebuffer(x.fb)); t.slice = []; };
  t.free = () => { gl.deleteTexture(t.vol); t.slice.forEach(x => gl.deleteFramebuffer(x.fb)); };
  return t;
}

/** A canvas, an image or raw bytes as a texture. image(gl, src).set(src) refreshes it. */
export function image(gl, src, { linear = true, repeat = false, mip = false } = {}) {
  const t = { tex: gl.createTexture() };
  t.set = s => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  };
  t.set(src);
  const q = linear ? gl.LINEAR : gl.NEAREST, r = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : q], [gl.TEXTURE_MAG_FILTER, q], [gl.TEXTURE_WRAP_S, r], [gl.TEXTURE_WRAP_T, r]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  t.free = () => gl.deleteTexture(t.tex);
  return t;
}

// ---- the edge of the page: the way back, the sound mark, the sources ----------------------------------------------
/** chrome(st, {name, sources}) writes the three marks. sources: [{tag: 'REAL' | 'ILLUSTRATIVE', text, href?}] */
export function chrome(st, { name, sources = [], about = '' }) {
  const mk = (tag, cls, text, attrs = {}) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  const top = mk('nav', 'st-top', '', { 'aria-label': 'Lab' });
  top.append(mk('a', 'st-mark', 'Labs', { href: 'index.html' }), mk('h1', 'st-name', name));
  const right = mk('div', 'st-right');
  const snd = mk('button', 'st-mark', '', { type: 'button' });
  const label = () => { snd.textContent = st && st.muted() ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-pressed', String(!(st && st.muted()))); };
  snd.onclick = () => { if (st) st.mute(!st.muted()); label(); };
  label();
  const src = mk('button', 'st-mark', 'Sources', { type: 'button', 'aria-haspopup': 'dialog' });
  right.append(snd, src);
  top.append(right);
  const box = mk('dialog', 'st-sheet', '', { 'aria-label': 'Sources' });
  if (about) box.append(mk('p', 'st-about', about));
  const list = mk('ul');
  for (const s of sources) {
    const li = mk('li');
    li.append(mk('b', '', `[${s.tag}]`), document.createTextNode(' '));
    li.append(s.href ? mk('a', '', s.text, { href: s.href, rel: 'noopener', target: '_blank' }) : document.createTextNode(s.text));
    list.append(li);
  }
  const x = mk('button', 'st-mark', 'Close', { type: 'button' });
  x.onclick = () => box.close();
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.append(list, x);
  src.onclick = () => { box.showModal(); box.scrollTop = 0; };   // the focus goes to Close at the end, and pulled the list with it
  document.body.append(top, box);
  return { top, sheet: box, soundButton: snd };
}

/** One line of words over the scene. say('text') or say('') to clear. A screen reader hears it once it has stood still for a moment. */
export function line(cls = '') {
  const e = document.createElement('p'), r = document.createElement('p');
  e.className = `st-line ${cls}`.trim(); e.setAttribute('aria-hidden', 'true');
  r.setAttribute('role', 'status'); r.style.cssText = 'position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  document.body.append(e, r);
  let now = '', wait = 0;
  return text => {
    if (text === now) return;
    now = text;
    e.classList.toggle('on', !!text);
    if (text) e.textContent = text;
    clearTimeout(wait); wait = setTimeout(() => { r.textContent = now; }, 700);
  };
}
