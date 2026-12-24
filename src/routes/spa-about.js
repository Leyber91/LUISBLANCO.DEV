/* spa-about.js: about, and the way to reach me, as two windows. About shows the same dust at four scales
   (src/body/shapes-about.js); contact is a sea under the light, and pressing a way to write sends a ring across it. */
(function(){
  'use strict';
  const A = [
    { name:'Stars', line:'Astrophysics pulled me in first: large structures, hidden constraints, time, scale, and what emerges when parts interact.' },
    { name:'Countries', line:'I read a country less as politics than as a system: what makes it generate, work and prosper, the way a strategy game asks you to keep a world alive.' },
    { name:'Minds', line:'The AI work is where that way of looking is sharpest right now. It is the same question: what do the parts become together?' },
    { name:'Fiction', line:'I read Asimov and Greg Egan, writers who treat ideas as environments. I also write. TRIVERSE is three humanities at civilizational scale, and it comes out when it is ready.' } ];
  function about(box){
    const list = box.querySelector('.win-list'), line = box.querySelector('.win-line'); let cur = -1, dust = null;
    const names = A.map((p, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; for(const e of ['pointerenter', 'focus', 'click']) b.addEventListener(e, () => show(i)); li.append(b); list.append(li); return b; });
    function show(i){ if(i === cur) return; cur = i; names.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); line.textContent = A[i].line; if(dust) dust.show(i); }
    show(0); window.LB_WINDOW.hold(box, 'sec-window');
    window.LB_WINDOW.scene(box, (cv, up, lost) => window.LB_ABOUT.dust = dust = cv && window.LB_SHAPES.start(cv, window.LB_SHAPES.about, { first: cur, up, lost }));
  }
  function contact(box){
    let sea = null; window.LB_WINDOW.hold(box, 'sec-window');
    for(const a of box.querySelectorAll('a')) for(const e of ['pointerenter', 'focus', 'click']) a.addEventListener(e, () => sea && sea.pulse());
    window.LB_WINDOW.scene(box, (cv, up, lost) => window.LB_ABOUT.sea = sea = cv && window.LB_SHAPES.start(cv, window.LB_SHAPES.sea, { up, lost }));
  }
  function init(){ const a = document.querySelector('.ab-win'), c = document.querySelector('.ct-win'); if(a) about(a); if(c) contact(c); }
  window.LB_ABOUT = { init, teardown(){} };
})();
