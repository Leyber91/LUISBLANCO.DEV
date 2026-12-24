/* river.js: an operation as a river of dust that runs into a light, and loses dust where money leaks. One share of
   the grains follows the course to its end; the others leave it at their leak and fall. Closing a leak puts its grains
   back on the course, so more arrives and the light grows. How thick each fall is follows its amount.
   LB_RIVER.start(canvas, amounts, { shut, change, hover, frame, up, lost }). World axes: right, away, up. */
(function(){
  'use strict';
  const COURSE = [[-3.0, 6.4, 1.1], [-.6, 5.2, .95], [2.0, 4.0, .8], [2.5, 2.6, .62], [.9, 1.6, .45], [-1.0, 1.2, .33], [-1.9, .2, .22], [-1.4, -.9, .12], [-.1, -1.2, .06], [.95, -.75, .02], [.75, .05, 0], [0, 0, 0]];
  const LEAK = [.30, .43, .54, .70, .80], SIDE = [-1, -1, -1, 1, 1], FALL = .42, LOST = .42;   // where on the course, from which bank, how long the fall lasts, and the share of the dust all leaks take
  const f = v => { const s = String(+v.toFixed(5)); return s.includes('.') ? s : s + '.'; };
  function grain(cum){
    return `
uniform float uTime, uFlow, uReach; uniform float uShut[5]; uniform vec3 uPt;
const vec3 C[12]=vec3[12](${COURSE.map(p => `vec3(${p.map(f).join(',')})`).join(',')});
const float SL[5]=float[5](${LEAK.map(f).join(',')}), SD[5]=float[5](${SIDE.map(f).join(',')}), CUM[5]=float[5](${cum.map(f).join(',')});
vec3 course(float s,out vec3 d){ float q=clamp(s,0.,1.)*11.; int i=min(int(q),10); float x=q-float(i); vec3 a=C[max(i-1,0)],b=C[i],c=C[i+1],e=C[min(i+2,11)];
  vec3 u=2.*a-5.*b+4.*c-e, w=3.*b-a-3.*c+e; d=normalize(.5*((c-a)+2.*u*x+3.*w*x*x)+1e-5); return .5*(2.*b+(c-a)*x+u*x*x+w*x*x*x); }
vec3 grain(uint id, out int ring, out float here, out float glow, out float jit){
  S=pcg(id+29u); uint th=pcg(id)%30u; float h=float(th), pickr=rnd(), u0=rnd(), n1=nrm(), n2=nrm(), n3=nrm(), fine=step(rnd(),.8), ls=pow(rnd(),7.), five=floor(rnd()*5.)/5.; jit=rnd();
  int k=5; for(int i=4;i>=0;i--) if(pickr<CUM[i]) k=i;
  float open=k<5?1.-uShut[k]:0., sl=k<5?SL[k]:2., sd=k<5?SD[k]:0., ph=fract(u0+uFlow), life=mix(1.,sl+${f(FALL)},open);
  if(k==5) life=1.; float s0=ph*life, fl=k<5?clamp((s0-sl)/${f(FALL)},0.,1.)*step(.001,open):0., lost=step(.0001,fl)*open;
  float s=clamp(mix(s0,min(s0,sl)+n2*.0045*(1.+.6*sin(h)),lost),0.,1.);
  float lane=(h/29.*2.-1.)+n1*mix(.06,.010,fine); lane=mix(lane,sd*(.8+.2*five)+n1*.01,k<5?open:0.);
  float wide=.34*min(1.,(1.-s)*4.+.12)*(1.+.30*sin(s*17.)), t=uTime*.12;
  float br=.30*sin(s*15.+h*2.39-t)*sin(s*7.+h+t*.6)+.10*sin(s*38.+h*2.1-t*2.);
  vec3 d; vec3 P=course(s,d); vec3 n=vec3(normalize(vec2(d.y,-d.x)+1e-5),0.);
  P+=n*(lane+br)*wide; P.z+=n3*.010+.10*sin(s*13.+h*1.7+t)*wide/.3;
  /* the fall: out over the bank, on with the current for a moment, then down */
  P+=(n*(sd*pow(fl,.6)*.16)+d*(fl*.10*(1.+.5*sin(h*2.))))*open; P.z-=2.9*pow(fl,1.7)*open;
  P+=(swirl(P,2.4,-uTime*.3)*.035+swirl(P,6.1,2.)*.018)*fl*open+(swirl(P,1.7,5.-uTime*.05)*.16+swirl(P,4.1,1.)*.06)*ls;
  vec3 e=P-uPt; P+=normalize(e+1e-4)*exp(-dot(e,e)*9.)*.20*uReach;
  ring=fl>0.?k:9; glow=min(fl*7.,1.)*.42*open; here=smoothstep(0.,.05,ph)*(1.-smoothstep(.70,1.,fl)*open);
  return P;
}
`; }
  function start(cv, amounts, opt){
    const total = amounts.reduce((a, b) => a + b, 0), share = amounts.map(a => a / total);
    let acc = 0; const weight = share.map((s, i) => s * LOST * (LEAK[i] + FALL)), all = weight.reduce((a, b) => a + b, 0) + 1 - LOST, cum = weight.map(w => acc += w / all);
    const want = opt.shut.map(Number), shut = want.slice(); let time = 0, flow = 0, yaw = 0, pitch = .55, reach = 0, hand = null, moved = -9, hover = -1, pt = [9, 9, 9], dust = null, down = null;
    function course(s){ const q = Math.min(Math.max(s, 0), 1) * 11, i = Math.min(Math.floor(q), 10), x = q - i, a = COURSE[Math.max(i - 1, 0)], b = COURSE[i], c = COURSE[i + 1], e = COURSE[Math.min(i + 2, 11)];
      return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * x + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * x * x + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * x * x * x)); }
    function fallAt(k, t){ const p = course(LEAK[k]), q = course(LEAK[k] + .004), dx = q[0] - p[0], dy = q[1] - p[1], m = Math.hypot(dx, dy) || 1, out = SIDE[k] * (.30 + Math.pow(t, .6) * .16); return [p[0] + dy / m * out + dx / m * t * .1, p[1] - dx / m * out + dy / m * t * .1, p[2] - 2.9 * Math.pow(t, 1.7)]; }
    function pick(x, y){ let best = 34, k = -1; for(let i = 0; i < 5; i++) for(let j = 0; j < 9; j++){ const s = dust.toWindow(fallAt(i, j / 9)), d = Math.hypot(s[0] - x, s[1] - y); if(d < best){ best = d; k = i; } } return k; }
    function move(e){
      hand = dust.at(e); moved = time; const h = e.pointerType === 'touch' ? -1 : pick(hand[0], hand[1]);
      if(h !== hover){ hover = h; cv.style.cursor = h < 0 ? '' : 'pointer'; if(opt.hover) opt.hover(h); }
      let best = 90, at = null; for(let j = 8; j <= 60; j++){ const p = course(j / 60), s = dust.toWindow(p), d = Math.hypot(s[0] - hand[0], s[1] - hand[1]); if(d < best){ best = d; at = p; } } if(at) pt = at; else moved = -9;
      dust.wake();
    }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', () => { hand = null; hover = -1; if(opt.hover) opt.hover(-1); });
    cv.addEventListener('pointerdown', e => { down = dust.at(e); });
    cv.addEventListener('pointerup', e => { const p = dust.at(e); if(down && Math.hypot(p[0] - down[0], p[1] - down[1]) < 8){ const k = pick(p[0], p[1]); if(k >= 0) toggle(k); } down = null; });
    function toggle(k){ want[k] = want[k] ? 0 : 1; if(opt.change) opt.change(k, !!want[k]); dust.wake(); }
    const back = () => shut.reduce((a, s, i) => a + s * share[i], 0);
    function step(dt){
      if(!dust.still){ time += dt; flow += dt * .045; } const ease = r => dust.still ? 1 : 1 - Math.exp(-dt * r);
      for(let i = 0; i < 5; i++) shut[i] += (want[i] - shut[i]) * ease(1.6);
      const [w, h] = dust.size(), a = hand && w && !dust.still ? [(hand[0] / w - .5) * .22, .55 + (hand[1] / h - .5) * -.16] : [0, .55];
      yaw += (a[0] - yaw) * ease(1.4); pitch += (a[1] - pitch) * ease(1.4); reach += ((time - moved < 1.2 ? 1 : 0) - reach) * ease(3);
    }
    dust = window.LB_DUST.open(cv, { grain: grain(cum), step, up: opt.up, lost: opt.lost, frame: () => opt.frame && opt.frame(k => dust.toWindow(fallAt(k, .34))), angle: () => [yaw, pitch],
      view: () => innerWidth < 760 ? { D: 9.6, mx: .47, my: .735 } : { D: 6.1, mx: .755, my: .5 },
      look: () => ({ pick: hover, light: .8 + .5 * back(), core: .55 + .9 * back(), deep: [2.2, 8, .275], far: .28, gold: .9 }),
      uniforms(gl, u){ gl.uniform1f(u('uTime'), time); gl.uniform1f(u('uFlow'), flow); gl.uniform1f(u('uReach'), reach); gl.uniform1fv(u('uShut[0]'), shut); gl.uniform3fv(u('uPt'), pt); } });
    if(!dust) return null;
    dust.start();
    return { ...dust, toggle, light(k){ hover = k; dust.wake(); }, touchAt(x, y){ const r = cv.getBoundingClientRect(); move({ clientX: r.left + x, clientY: r.top + y, pointerType: 'mouse' }); } };
  }
  window.LB_RIVER = { start };
})();
