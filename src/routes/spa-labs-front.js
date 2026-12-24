/* spa-labs-front.js: fills the home page's labs section from LB_LABS_FRONT. One picture fills the window; pointing at
   a name or focusing it changes the picture, and pressing it opens the lab. Where there is no pointer to point with,
   the stylesheet gives each lab a screen of its own instead. */
(function(){
  function init(scope){
    const box = scope.querySelector('.labs-front'); if(!box) return;
    const show = (window.LB_LABS_FRONT || []).filter(e => e.ready);
    if(!show.length){ box.remove(); return; }
    const ul = box.querySelector('.lf-list');
    const pick = li => ul.querySelectorAll('li').forEach(x => x.classList.toggle('on', x === li));
    show.forEach(e => {
      const li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'),
        name = document.createElement('span'), line = document.createElement('span');
      a.href = e.href; img.src = e.img; img.alt = ''; img.width = e.w; img.height = e.h; img.loading = 'lazy'; img.decoding = 'async';
      img.style.setProperty('--at', e.at); img.style.setProperty('--at-phone', e.phone);
      name.className = 'lf-name'; name.textContent = e.name; line.className = 'lf-line'; line.textContent = e.line;
      a.append(img, name, line); li.append(a); ul.append(li);
      li.addEventListener('pointerenter', () => pick(li)); a.addEventListener('focus', () => pick(li));
    });
    pick(ul.firstElementChild);
    box.hidden = false;
  }
  window.LB_LABS = { init };
})();
