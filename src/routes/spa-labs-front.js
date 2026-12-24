/* spa-labs-front.js: pointing at a door or focusing its link opens it. The first stands open at rest. */
(function(){
  'use strict';
  function init(scope){
    const box = scope.querySelector('.labs-front'); if(!box) return;
    const show = (window.LB_LABS_FRONT || []).filter(e => e.ready);
    if(!show.length){ box.remove(); return; }
    const ul = box.querySelector('.lf-list');
    let pointed = null, focused = null, current = null;
    function pick(li){
      const next = li || ul.firstElementChild;
      if(next === current) return;
      if(current) current.classList.remove('on');
      current = next;
      if(current) current.classList.add('on');
    }
    show.forEach(e => {
      const li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'),
        name = document.createElement('span'), line = document.createElement('span');
      a.href = e.href; img.src = e.img; img.alt = ''; img.width = e.w; img.height = e.h; img.loading = 'lazy'; img.decoding = 'async';
      img.style.setProperty('--at', e.at); img.style.setProperty('--at-phone', e.phone);
      name.className = 'lf-name'; name.textContent = e.name; line.className = 'lf-line'; line.textContent = e.line;
      a.append(img, name, line); li.append(a); ul.append(li);
      li.addEventListener('pointerenter', e => {
        if(e.pointerType === 'touch') return;
        pointed = li;
        if(!focused || !focused.querySelector('a').matches(':focus-visible')) pick(li);
      });
      li.addEventListener('pointermove', e => {
        if(e.pointerType !== 'touch' && (e.movementX || e.movementY)){ pointed = li; pick(li); }
      });
      a.addEventListener('focus', () => { focused = li; pick(li); });
      a.addEventListener('blur', () => { focused = null; pick(pointed); });
    });
    ul.addEventListener('pointerleave', () => { pointed = null; pick(focused); });
    ul.addEventListener('pointercancel', () => { pointed = null; pick(focused); });
    pick(ul.firstElementChild);
    box.hidden = false;
  }
  window.LB_LABS = { init };
})();
