/* shapes.js: one body of dust that changes from shape to shape. A set gives its shapes as GLSL, vec3 shape(int n), which
   may read a1..a4 (even chance), g1..g3 (bell-shaped), fine, uTime, uLv (a level the page sets) and uPulse (seconds since a press, or -1), and set gold; the angle each is seen from; and its
   place in the window. LB_SHAPES.start(canvas, set, { first, level, up, lost }) returns { show(i), level(v), pulse() }. World axes: right, away, up. */
(function(){
  'use strict';
  const GRAIN = set => `
uniform float uTime, uMix, uReach, uLv, uPulse; uniform int uA, uB; uniform vec3 uPt;
float a1,a2,a3,a4,g1,g2,g3,fine; uint idn; float gold;
vec3 turn(vec3 p,float x,float z){ float c=cos(x),s=sin(x); p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); c=cos(z); s=sin(z); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z); }
${set.glsl}
vec3 grain(uint id, out int ring, out float here, out float glow, out float jit){
  S=pcg(id+53u); a1=rnd(); a2=rnd(); a3=rnd(); a4=rnd(); g1=nrm(); g2=nrm(); g3=nrm(); fine=step(rnd(),.82); float late=rnd(), ls=pow(rnd(),8.); jit=rnd();
  float w=smoothstep(0.,1.,uMix*1.7-late*.7); vec3 P; float gl=0.;
  if(w<=0.){ P=shape(uA); gl=gold; } else if(w>=1.){ P=shape(uB); gl=gold; }
  else{ vec3 p=shape(uA); float g=gold; P=mix(p,shape(uB),w); gl=mix(g,gold,w); P+=swirl(P,1.6,uTime*.1+late)*.30*sin(w*3.14159); }
  P+=(swirl(P,1.7,5.-uTime*.05)*.22+swirl(P,4.1,1.)*.08)*ls;
  vec3 e=P-uPt; P+=normalize(e+1e-4)*exp(-dot(e,e)*7.)*.22*uReach;
  ring=0; here=1.; glow=gl; return P;
}
`;
  function start(cv, set, opt){
    const ANGLE = set.angle, calm = set.calm ?? 1, look = { pick: -1, light: 1, core: .8, deep: [2.7, 5.4, .45], gold: .85, ...set.look }, wide = set.view || { D: 5.4, mx: .5, my: .60 }, tall = set.phone || { D: 8.4, mx: .5, my: .735 };
    const view = () => innerWidth <= 760 ? tall : wide;
    let a = opt.first || 0, b = a, mix = 1, time = 0, yaw = ANGLE[a][0], pitch = ANGLE[a][1], hand = null, moved = -9, reach = 0, dust = null, next = -1, lv = opt.level || 0, wantLv = lv, pulse = -1;
    function show(i){ if(i === b && next < 0) return; if(mix < 1){ next = i; return; } a = b; b = i; mix = dust.still ? 1 : 0; next = -1; dust.wake(); }
    cv.addEventListener('pointermove', e => { hand = dust.at(e); moved = time; dust.wake(); }); cv.addEventListener('pointerleave', () => { hand = null; });
    function step(dt){
      if(!dust.still) time += dt; const ease = r => dust.still ? 1 : 1 - Math.exp(-dt * r), [w, h] = dust.size(), sway = hand && w && !dust.still ? [(hand[0] / w - view().mx) * .5 * calm, (hand[1] / h - .5) * -.3 * calm] : [Math.sin(time * .11) * .10 * calm, 0];
      if(mix < 1){ mix = Math.min(1, mix + dt / (next >= 0 ? .55 : 1.5)); if(mix === 1 && next >= 0){ const n = next; next = -1; show(n); } }
      lv += (wantLv - lv) * ease(2); if(pulse >= 0){ pulse += dt; if(pulse > 9) pulse = -1; }
      yaw += (ANGLE[b][0] + sway[0] - yaw) * ease(1.6); pitch += (ANGLE[b][1] + sway[1] - pitch) * ease(1.6); reach += ((hand && time - moved < 1.2 ? 1 : 0) - reach) * ease(3);
    }
    dust = window.LB_DUST.open(cv, { grain: GRAIN(set), step, up: opt.up, lost: opt.lost, angle: () => [yaw, pitch],
      view,
      look: () => look,
      uniforms(gl, u){ gl.uniform1f(u('uTime'), time); gl.uniform1f(u('uMix'), mix); gl.uniform1f(u('uReach'), reach); gl.uniform1f(u('uLv'), lv); gl.uniform1f(u('uPulse'), pulse); gl.uniform1i(u('uA'), a); gl.uniform1i(u('uB'), b); gl.uniform3fv(u('uPt'), hand ? dust.toWorld(hand[0], hand[1], -.3) : [9, 9, 9]); } });
    if(!dust) return null;
    dust.start(); return { ...dust, show, level(v){ wantLv = v; dust.wake(); }, pulse(){ if(!dust.still){ pulse = 0; dust.wake(); } } };
  }
  window.LB_SHAPES = { start };
})();
