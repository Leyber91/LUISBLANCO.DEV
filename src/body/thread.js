/* thread.js: the series as one thread of dust with a knot for each piece, pulled through the light. The knot at the
   light opens. Its petals are the questions the piece is about, one to five of them; a piece that is off the map has
   none and stays loose dust. Pieces that are out are gold and dense, the others are thin.
   LB_THREAD.start(canvas, pieces, { out, first, pick, hover, up, lost }) returns { go(i) }. World axes: right, away, up. */
(function(){
  'use strict';
  const GRAIN = `
uniform float uTime, uCur, uDone, uReach; uniform int uAx[26]; uniform vec3 uPt;
vec3 arm(float s,out vec3 d){ float r=1.30*s/(1.+.30*abs(s)), t=abs(s)*.60; vec3 P=vec3(cos(t)*r,sin(t)*r,.09*sin(s*1.1)); float e=.05, r2=1.30*(s+e)/(1.+.30*abs(s+e)), t2=abs(s+e)*.60;
  d=normalize(vec3(cos(t2)*r2,sin(t2)*r2,.09*sin((s+e)*1.1))-P); return P; }
vec3 grain(uint id, out int ring, out float here, out float glow, out float jit){
  S=pcg(id+71u); float a1=rnd(), a2=rnd(), a3=rnd(), a4=rnd(), g1=nrm(), g2=nrm(), g3=nrm(), fine=step(rnd(),.82), few=rnd(), ls=pow(rnd(),8.); jit=rnd(); float sp=mix(.045,.008,fine);
  ring=0; vec3 P, d; float s, k; here=1.; glow=0.;
  if(a1<.20){
    float g=a2*18.; g+=18.*ceil((uCur-6.-g)/18.); s=g-uCur; k=floor(g+.5); P=arm(s,d); float m=floor(a3*5.); vec3 n=normalize(vec3(-d.y,d.x,0.)+1e-5); float w=.032*(1.+.5*sin(s*2.3)), an=s*4.+m*1.2566+uTime*.2;
    P+=n*(cos(an)*w+g1*sp*.6)+vec3(0.,0.,sin(an)*w+g2*sp*.6); here=step(0.,g)*step(g,25.); if(g>uDone-.5) here*=step(few,.5);
  } else {
    float j=floor(a2*18.); k=j+18.*ceil((uCur-6.-j)/18.); s=k-uCur; P=arm(s,d); here=step(0.,k)*step(k,25.5); int bits=uAx[int(clamp(k,0.,25.))];
    float near=exp(-s*s*2.2), z=.19+.72*near, u=fract(a2*18.), ro=floor(a4*8.)/8., sc=z*(.42+.58*ro); int m=int(a3*5.); for(int i=0;i<5;i++) if((bits>>m&1)==0) m=(m+1)%5;
    if(bits==0){ P+=vec3(g1,g2,g3)*z*.55; }
    else { float al=.5-.5*cos(u*TAU), ac=.40*sin(u*TAU)*pow(al,.35), an=float(m)*1.2566+k*.7+uTime*.04; vec2 c=vec2(cos(an),sin(an)); P+=vec3(c*al+vec2(-c.y,c.x)*ac,al*al*.55-.06)*sc+vec3(g1,g2,g3)*sp*(.5+.6*near); }
    if(k>uDone-.5){ here*=step(few,.42); P+=swirl(P,3.,uTime*.05)*.05; }
  }
  if(k<uDone-.5) glow=.20*(1.-.7*exp(-s*s*1.3));
  here*=smoothstep(-6.,-5.,s)*(1.-smoothstep(10.5,12.,s));
  P+=(swirl(P,1.7,5.-uTime*.05)*.22+swirl(P,4.1,1.)*.08)*ls;
  vec3 e=P-uPt; P+=normalize(e+1e-4)*exp(-dot(e,e)*9.)*.16*uReach; return P;
}
`;
  const BIT = { P: 1, M: 2, A: 4, R: 8, S: 16 };
  function start(cv, pieces, opt){
    const bits = pieces.map(p => [...p.ax].reduce((s, c) => s | (BIT[c] || 0), 0)); let cur = opt.first, want = cur, time = 0, yaw = .1, pitch = .92, hand = null, moved = -9, reach = 0, hover = -1, dust = null, down = null;
    const wide = { D: 5.0, mx: .5, my: .47 }, phone = { D: 7.0, mx: .5, my: .5 };
    const view = () => innerWidth <= 760 ? phone : wide;
    const arm = s => { const r = 1.30 * s / (1 + .30 * Math.abs(s)), t = Math.abs(s) * .60; return [Math.cos(t) * r, Math.sin(t) * r, .09 * Math.sin(s * 1.1)]; };
    function pick(x, y){ let best = 46, k = -1; for(let i = 0; i < pieces.length; i++){ const s = i - cur; if(s < -5.5 || s > 11) continue; const p = dust.toWindow(arm(s)), d = Math.hypot(p[0] - x, p[1] - y) - (Math.abs(s) < .5 ? 60 : 0); if(d < best){ best = d; k = i; } } return k; }
    cv.addEventListener('pointermove', e => { hand = dust.at(e); moved = time; const h = e.pointerType === 'touch' ? -1 : pick(hand[0], hand[1]); if(h !== hover){ hover = h; cv.style.cursor = h < 0 ? '' : 'pointer'; if(opt.hover) opt.hover(h); } dust.wake(); });
    cv.addEventListener('pointerleave', () => { hand = null; hover = -1; if(opt.hover) opt.hover(-1); });
    cv.addEventListener('pointerdown', e => { down = dust.at(e); });
    cv.addEventListener('pointerup', e => { const p = dust.at(e); if(down && Math.hypot(p[0] - down[0], p[1] - down[1]) < 8){ const k = pick(p[0], p[1]); if(k >= 0) opt.pick(k); } down = null; });
    function step(dt){
      if(!dust.still) time += dt; const ease = r => dust.still ? 1 : 1 - Math.exp(-dt * r), [w, h] = dust.size(), a = hand && w && !dust.still ? [.1 + (hand[0] / w - view().mx) * .4, .92 + (hand[1] / h - .5) * -.25] : [.1 + Math.sin(time * .1) * .06, .92];
      cur += (want - cur) * ease(2.2); yaw += (a[0] - yaw) * ease(1.5); pitch += (a[1] - pitch) * ease(1.5); reach += ((hand && time - moved < 1.2 ? 1 : 0) - reach) * ease(3);
    }
    dust = window.LB_DUST.open(cv, { grain: GRAIN, step, up: opt.up, lost: opt.lost, angle: () => [yaw, pitch],
      view,
      look: () => ({ pick: -1, light: 1, core: .7, deep: [2.7, 5.4, .45], gold: .8 }),
      uniforms(gl, u){ gl.uniform1f(u('uTime'), time); gl.uniform1f(u('uCur'), cur); gl.uniform1f(u('uDone'), opt.out); gl.uniform1f(u('uReach'), reach); gl.uniform1iv(u('uAx[0]'), bits); gl.uniform3fv(u('uPt'), hand ? dust.toWorld(hand[0], hand[1], -.3) : [9, 9, 9]); } });
    if(!dust) return null;
    dust.start(); return { ...dust, go(i){ want = i; dust.wake(); } };
  }
  window.LB_THREAD = { start };
})();
