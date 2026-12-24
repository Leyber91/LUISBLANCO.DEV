/* body.js: the opening's scene, six currents of dust around one light. Each current runs along the circles of the Hopf
   fibration, where every circle passes through every other exactly once. LB_BODY.start(canvas, { on, change, hover, up, lost })
   draws them and answers the hand. Ring order: memory, goal, tools, loop, recovery, self-model. */
(function(){
  'use strict';
  const GRAIN = `
uniform float uTime, uFlow, uReach; uniform float uOn[6]; uniform vec3 uPt; uniform vec4 uMark[12]; uniform float uGlow[12];
/* the place of grain id; ring, how present its ring is, and the glow left by the visitor come with it */
vec3 grain(uint id, out int ring, out float here, out float glow, out float jit){
  S=pcg(id+17u); ring=int(id%6u); float k=float(ring); uint th=pcg(id)%46u;
  float u=rnd(), r1=rnd(), r2=nrm(), r3=nrm(), fine=step(rnd(),.82), ls=pow(rnd(),7.), far=rnd(); jit=rnd();
  uint keep=S; S=pcg(uint(ring)*64u+th+991u); float tp=nrm(), te=nrm(), tw=-log(max(rnd(),.02))*.8, sp=.7+.6*rnd(); S=keep;
  here=uOn[ring]; float self=uOn[5], gone=1.-here;
  float t=u*TAU+uFlow*sp;
  float wob=.10*sin(2.*t+k*1.7)+.06*sin(5.*t+k);
  float phi=k*TAU/6.+.055*tp*(1.+.55*sin(t+k*2.1))+r2*mix(.03,.0045,fine)*(.6+.8*tw)+wob*.4;
  float eta=.7853982+.025*te*(1.+.6*cos(t*2.+k))+r3*mix(.022,.004,fine)+wob*.12;
  phi+=(1.-self)*.42*sin(k*2.3+uTime*.21); eta+=(1.-self)*.16*sin(k*3.7+uTime*.17);
  float a=cos(eta), b=sin(eta); vec4 q=vec4(a*cos(t+phi),a*sin(t+phi),b*cos(t),b*sin(t));
  vec3 P=q.xyz/(1.-q.w*.93); float slow=uTime*.05;
  P+=swirl(P,2.1,slow)*.05+swirl(P,5.3,2.+slow)*.02+(swirl(P,1.7,5.-slow)*.35+swirl(P,4.1,1.)*.12)*ls;
  /* tools: part of that ring reaches for the visitor's hand */
  float d=abs(mod(t-1.5708+3.14159,TAU)-3.14159);
  if(ring==2){ float w=pow(max(0.,1.-d/.75),1.6)*uReach*here*step(far,.6); P=mix(P,uPt+swirl(P,6.,uTime*.3)*.025,w); }
  /* what the visitor did: a parted place, and a lit trace */
  glow=0.;
  for(int i=0;i<12;i++){ vec3 e=P-uMark[i].xyz; float g=exp(-dot(e,e)*14.); P+=normalize(e+1e-4)*g*uMark[i].w*.34; glow+=g*uGlow[i]; }
  /* a ring that is pulled out loses its path and falls apart */
  P+=(swirl(P,1.3,k)*.42+swirl(P,3.7,k*2.)*.2+vec3(0.,0.,-.9*far))*gone*(.5+far);
  return P;
}
`;
  function start(cv, opt){
    let dust = null;
    const MEM = 0, GOAL = 1, LOOP = 3, REC = 4;
    const want = opt.on.map(Number), on = want.slice(), marks = Array.from({ length: 12 }, () => ({ p: [9, 9, 9], tear: 0, glow: 0 }));
    let next = 0, flow = 0, yaw = .3, pitch = .95, reach = 0, time = 0, hover = -1, hand = null, moved = 0;
    function ringAt(k, t){ const wob = .10 * Math.sin(2 * t + k * 1.7) + .06 * Math.sin(5 * t + k), phi = k * Math.PI / 3 + wob * .4, eta = Math.PI / 4 + wob * .12, a = Math.cos(eta), b = Math.sin(eta), m = 1 / (1 - b * Math.sin(t) * .93); return [a * Math.cos(t + phi) * m, a * Math.sin(t + phi) * m, b * Math.cos(t) * m]; }
    function pick(x, y){ let best = 26, k = -1; for(let i = 0; i < 6; i++) for(let j = 0; j < 72; j++){ const p = ringAt(i, j / 72 * 6.2832), s = dust.toWindow(p), d = Math.hypot(s[0] - x, s[1] - y) + (s[2] - 4) * 2; if(Math.hypot(p[0], p[1], p[2]) > .8 && d < best){ best = d; k = i; } } return k; }
    // the hand marks the nearest ring it passes over; away from every ring it marks the air in front
    function under(x, y){ let best = dust.size()[1] * .11, at = null; for(let i = 0; i < 6; i++) if(want[i]) for(let j = 0; j < 72; j++){ const p = ringAt(i, j / 72 * 6.2832), s = dust.toWindow(p), d = Math.hypot(s[0] - x, s[1] - y) + (s[2] - 4) * 12; if(d < best){ best = d; at = p; } } return at || dust.toWorld(x, y, -.55); }
    let lastMark = null, down = null;
    function move(e){
      hand = dust.at(e); moved = time; const h = e.pointerType === 'touch' ? -1 : pick(hand[0], hand[1]); if(h !== hover){ hover = h; cv.style.cursor = h < 0 ? '' : 'pointer'; if(opt.hover) opt.hover(h); }
      if(!lastMark || Math.hypot(hand[0] - lastMark[0], hand[1] - lastMark[1]) > dust.size()[1] * .045){ lastMark = hand; marks[next] = { p: under(hand[0], hand[1]), tear: 1, glow: 1 }; next = (next + 1) % 12; }
      dust.wake();
    }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', () => { hand = null; hover = -1; if(opt.hover) opt.hover(-1); });
    cv.addEventListener('pointerdown', e => { down = dust.at(e); });
    cv.addEventListener('pointerup', e => { const p = dust.at(e); if(down && Math.hypot(p[0] - down[0], p[1] - down[1]) < 8){ const k = pick(p[0], p[1]); if(k >= 0) toggle(k); } down = null; });
    function toggle(k){ want[k] = want[k] ? 0 : 1; if(opt.change) opt.change(k, !!want[k]); dust.wake(); }
    function step(dt){
      if(!dust.still) time += dt; const ease = r => dust.still ? 1 : 1 - Math.exp(-dt * r);
      for(let i = 0; i < 6; i++) on[i] += (want[i] - on[i]) * ease(1.7);
      if(!dust.still) flow += dt * .085 * on[LOOP];
      const target = hand && !dust.still && on[GOAL] > .5 ? [.3 + (hand[0] / dust.size()[0] - .5) * .75, .95 + (hand[1] / dust.size()[1] - .5) * -.45] : on[GOAL] > .5 ? [.3, .95] : [.3 + Math.sin(time * .23) * 1.1 + Math.sin(time * .61) * .4, .95 + Math.sin(time * .31) * .5];
      yaw += (target[0] - yaw) * ease(on[GOAL] > .5 ? 1.6 : .7); pitch += (target[1] - pitch) * ease(on[GOAL] > .5 ? 1.6 : .7);
      reach += ((hand && time - moved < 6 ? 1 : 0) - reach) * ease(2.2);
      for(const m of marks){ m.tear *= Math.exp(-dt * (on[REC] > .5 ? 1.1 : .02)); m.glow *= Math.exp(-dt * (on[MEM] > .5 ? .045 : 3.2)); }
    }
    dust = window.LB_DUST.open(cv, { grain: GRAIN, step, up: opt.up, lost: opt.lost, angle: () => [yaw, pitch],
      view: () => innerWidth < 760 ? { D: 6.6, mx: .5, my: .7 } : { D: 4.9, mx: .715, my: .48 },
      look: () => ({ pick: hover, light: 1, core: 1, deep: [2.7, 5.4, .42] }),
      uniforms(gl, u){
        gl.uniform1f(u('uTime'), time); gl.uniform1f(u('uFlow'), flow); gl.uniform1f(u('uReach'), reach); gl.uniform1fv(u('uOn[0]'), on);
        gl.uniform3fv(u('uPt'), hand ? dust.toWorld(hand[0], hand[1], -.4) : [0, 0, 0]); gl.uniform4fv(u('uMark[0]'), marks.flatMap(m => [...m.p, m.tear])); gl.uniform1fv(u('uGlow[0]'), marks.map(m => m.glow));
      } });
    if(!dust) return null;
    dust.start();
    return { ...dust, toggle, on: k => !!want[k], light(k){ hover = k; dust.wake(); }, touchAt(x, y){ move({ clientX: x, clientY: y, pointerType: 'mouse' }); } };
  }
  window.LB_BODY = { start };
})();
