/* spa-window.js: a section that fills the window with one picture. While it is on the middle of the window the drawing
   chrome steps back (body class), and while it covers the window the field behind it rests. */
(function(){
  'use strict';
  const covering = new Set(), middle = {};
  function rest(){ const l = window.LB_LUMEN; if(l && l.pause && !document.hidden) covering.size ? l.pause() : l.resume(); }
  document.addEventListener('visibilitychange', rest);
  function hold(box, cls){
    const all = middle[cls] || (middle[cls] = new Set());
    new IntersectionObserver(([e]) => { e.isIntersecting ? all.add(box) : all.delete(box); document.body.classList.toggle(cls, all.size > 0); }, { rootMargin:'-45% 0px -45% 0px' }).observe(box);
    new IntersectionObserver(([e]) => { e.intersectionRatio > .98 ? covering.add(box) : covering.delete(box); rest(); }, { threshold:[.5, .98, 1] }).observe(box);
  }
  /* a scene is made when its box comes within a window of the screen and given up when it is further away, so the card
     holds two or three at a time. make(canvas, up, lost) returns the scene or null; it is told of the end by make(null) */
  function scene(box, make){
    let s = null, never = false;
    const lost = () => { box.classList.remove('live'); never = true; s = null; make(null); };
    new IntersectionObserver(([e]) => {
      if(never) return;
      if(e.isIntersecting && !s){ try{ s = make(box.querySelector('canvas'), () => box.classList.add('live'), lost); } catch(x){ console.warn(x.message); } if(!s) lost(); }
      else if(!e.isIntersecting && s){ box.classList.remove('live'); s.stop(); s = null; make(null); const c = box.querySelector('canvas'), n = c.cloneNode(); n.removeAttribute('style'); c.replaceWith(n); }
    }, { rootMargin:'95% 0px' }).observe(box);
  }
  window.LB_WINDOW = { hold, scene };
})();
