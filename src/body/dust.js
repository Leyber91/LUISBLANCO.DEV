/* dust.js: draws a cloud of dust lit from its middle, for any scene. LB_DUST.open(canvas, scene) returns null when
   the browser cannot do it. A scene gives: grain (GLSL), uniforms(gl, u), view() { D, mx, my }, angle() [yaw, pitch],
   look() { pick, light, core, deep, far, gold }, step(dt), and may give frame(), up() (the first picture is drawn) and
   lost(). Shaders compile in the background; stop() gives the card its memory back. World axes: right, away, up. */
(function(){
  'use strict';
  let settled = 0;   // the number of grains this machine keeps up with, kept from one scene to the next
  function open(cv, scene){
    const gl = cv.getContext('webgl2', { antialias:false, alpha:false, powerPreference:'high-performance' });
    if(!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
    const G = window.LB_DUST_GLSL(scene.grain), small = Math.min(innerWidth, innerHeight) < 560, q = new URLSearchParams(location.search);
    let N = +(q.get('n') || settled || (small ? 220000 : 520000)), slow = 0, seenFrames = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduced-motion');
    function prog(v, f){
      const p = gl.createProgram();
      for(const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
      gl.linkProgram(p);
      const loc = {}; return { p, u: n => n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)) };
    }
    const shade = prog(G.shadeV, G.shadeF), sum = prog(G.quadV, G.sumF), dust = prog(G.dustV, G.dustF), over = prog(G.quadV, G.overF), blur = prog(G.quadV, G.blurF), last = prog(G.quadV, G.lastF), all = [shade, sum, dust, over, blur, last], later = gl.getExtension('KHR_parallel_shader_compile');
    let ready = false;
    function begin(){
      if(!live) return; if(later && !all.every(P => gl.getProgramParameter(P.p, later.COMPLETION_STATUS_KHR))){ setTimeout(begin, 30); return; }
      const bad = all.find(P => !gl.getProgramParameter(P.p, gl.LINK_STATUS));
      if(bad){ console.warn('dust: ' + gl.getProgramInfoLog(bad.p) + gl.getAttachedShaders(bad.p).map(s => gl.getShaderInfoLog(s)).join(' ')); live = false; if(scene.lost) scene.lost(); return; }
      ready = true; scene.step(.001); draw(); if(scene.up) scene.up(); wake();
    }
    gl.bindVertexArray(gl.createVertexArray());
    function tex(w, h){
      const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, fb, w, h, free(){ gl.deleteTexture(t); gl.deleteFramebuffer(fb); } };
    }
    const sh = tex(1024, 256), cum = tex(1024, 256); let size = [];
    let W = 0, H = 0, tw = 0, tth = 0, atlas, hdr, a1, a2, b1, b2;
    function fit(){
      const w = cv.clientWidth, h = cv.clientHeight; if(w === W && h === H || !w || !h) return; W = w; H = h;
      const dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const lim = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192), s = Math.min(1, Math.sqrt(1.15e6 / (cv.width * cv.height)), lim / 4 / cv.width, lim / 3 / cv.height);
      tw = Math.round(cv.width * s); tth = Math.round(cv.height * s); size.forEach(t => t.free());
      const c = 4; size = [atlas = tex(tw * 4, tth * 3), hdr = tex(tw, tth), a1 = tex(tw / c | 0, tth / c | 0), a2 = tex(tw / c | 0, tth / c | 0), b1 = tex(tw / 12 | 0, tth / 12 | 0), b2 = tex(tw / 12 | 0, tth / 12 | 0)];
    }
    const F = 1.15, view = scene.view; let prev = 0, raf = 0, seen = true, live = true;
    function cam(){ const [yaw, pitch] = scene.angle(), c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return [[c, -s, 0], [s * sp, c * sp, cp], [s * cp, c * cp, -sp]]; }   // right, up, away
    function toWindow(P){ const R = cam(), v = view(), c = R.map(r => r[0] * P[0] + r[1] * P[1] + r[2] * P[2]), d = v.D + c[2]; return [W * v.mx + c[0] / d * F * H, H * (1 - v.my) - c[1] / d * F * H, d]; }
    function toWorld(x, y, z){ const R = cam(), v = view(), d = v.D + z, a = (x - W * v.mx) / (F * H) * d, b = (H * (1 - v.my) - y) / (F * H) * d; return [0, 1, 2].map(i => a * R[0][i] + b * R[1][i] + z * R[2][i]); }
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : cv.width, t ? t.h : cv.height); };
    const bind = (P, n, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(P.u(n), i); };
    const quad = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    function draw(){
      if(!ready || !live) return; fit(); if(!W) return; const v = view(), R = cam(), L = scene.look();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
      gl.useProgram(shade.p); scene.uniforms(gl, shade.u); into(sh); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N >> 2);
      gl.disable(gl.BLEND); gl.useProgram(sum.p); into(cum); bind(sum, 'uT', sh, 0); gl.uniform1f(sum.u('uNorm'), 128 * 64 / (N >> 2)); quad();
      gl.enable(gl.BLEND); gl.useProgram(dust.p); scene.uniforms(gl, dust.u); into(atlas); gl.clear(gl.COLOR_BUFFER_BIT); bind(dust, 'uSum', cum, 0);
      gl.uniformMatrix3fv(dust.u('uCam'), false, R.flat()); gl.uniform4f(dust.u('uView'), v.D, F, v.mx, v.my); gl.uniform2f(dust.u('uTile'), tw, tth); gl.uniform1f(dust.u('uPick'), L.pick); gl.uniform1f(dust.u('uFar'), L.far || 0); gl.uniform1f(dust.u('uLight'), L.light); gl.uniform1f(dust.u('uGold'), L.gold || 0); gl.uniform3fv(dust.u('uDeep'), L.deep); gl.uniform1f(dust.u('uSize'), Math.max(1.6, 2.6 * tth / 900));
      gl.drawArrays(gl.POINTS, 0, N);
      gl.disable(gl.BLEND); gl.useProgram(over.p); into(hdr); bind(over, 'uT', atlas, 0);
      gl.uniform1f(over.u('uK'), .5 * (tw * tth / 1.6e6) * (3e6 / N)); gl.uniform1f(over.u('uAsp'), tw / tth); gl.uniform2f(over.u('uMid'), v.mx, v.my); gl.uniform1f(over.u('uCore'), L.core); quad();
      gl.useProgram(blur.p);
      for(const [s, d, x, y] of [[hdr, a1, 1 / a1.w, 0], [a1, a2, 0, 1 / a1.h], [a2, b1, 1 / b1.w, 0], [b1, b2, 0, 1 / b1.h]]){ into(d); bind(blur, 'uT', s, 0); gl.uniform2f(blur.u('uD'), x, y); quad(); }
      gl.useProgram(last.p); into(null); bind(last, 'uT', hdr, 0); bind(last, 'uA', a2, 1); bind(last, 'uB', b2, 2); gl.uniform1f(last.u('uEx'), .92); gl.uniform1f(last.u('uTime'), still ? 0 : (performance.now() / 1000) % 10); quad();
      if(scene.frame) scene.frame();
    }
    function loop(now){ raf = 0; if(!live || !seen || document.hidden) return; const ms = now - prev, dt = Math.min(.05, ms / 1000 || .016); prev = now;
      // a slow card draws fewer grains; it never draws fewer pixels
      if(ms < 400 && ++seenFrames > 20){ slow += ((ms > 26 ? 1 : 0) - slow) * .05; if(slow > .7 && N > 90000 && !q.get('n')){ N = settled = Math.round(N * .6); slow = 0; seenFrames = 0; } } scene.step(dt); draw(); if(!still) raf = requestAnimationFrame(loop); }
    function wake(){ if(!raf && live && ready){ raf = requestAnimationFrame(loop); } }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(cv); document.addEventListener('visibilitychange', wake); addEventListener('resize', wake);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if(!live) return; live = false; cv.style.visibility = 'hidden';   /* a canvas without its context shows white */ if(scene.lost) scene.lost(); });
    return { still, at, toWindow, toWorld, wake, draw, start: begin, size: () => [W, H], stop(){ if(!live) return; live = false; cv.style.visibility = 'hidden'; io.disconnect(); document.removeEventListener('visibilitychange', wake); removeEventListener('resize', wake); size.forEach(t => t.free()); const x = gl.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); }, error: () => gl.getError(), advance(s){ for(let i = 0; i < s * 30; i++) scene.step(1 / 30); draw(); } };
  }
  window.LB_DUST = { open };
})();
