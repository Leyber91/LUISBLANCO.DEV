/* spa-opening.js: the first screen. Six words name the six currents around the light; pressing a word, or its
   current, takes that part out, and the figure stops doing what the part did (src/body/body.js). */
(function(){
  'use strict';
  const LOST = [
    'Without memory, the trace you leave is gone as soon as you pass.',
    'Without a goal, it stops facing you and drifts.',
    'Without tools, nothing reaches out to your hand.',
    'Without the loop, the dust stops travelling.',
    'Without recovery, the places you disturb stay open.',
    'Without a self-model, the rings forget their places.' ];
  const REST = 'The light is the model. The six rings are the system. Take one out and watch what it stops doing.';
  const BARE = 'Only the model is left. It still shines, and it can do none of it.';
  function init(root){
    const box = root.querySelector('.opening'); if(!box) return null;
    const line = box.querySelector('.op-line'), all = box.querySelector('.op-all'), words = [...box.querySelectorAll('.op-parts button')];
    let body = null, last = -1;
    window.LB_WINDOW.hold(box, 'sec-opening');
    function say(){
      const out = words.map((w, i) => w.getAttribute('aria-pressed') === 'true' ? -1 : i).filter(i => i >= 0);
      const text = !out.length ? REST : out.length === 6 ? BARE : LOST[out.includes(last) ? last : out[out.length - 1]];
      if(line.textContent !== text) line.textContent = text;
      all.textContent = out.length ? 'Put everything back' : 'Take everything out';
    }
    function change(i, on){ words[i].setAttribute('aria-pressed', String(on)); last = i; say(); }
    window.LB_WINDOW.scene(box, (cv, up, lost) => {   // without the scene the still stands in and the words stay as text
      body = cv && window.LB_BODY.start(cv, { on: words.map(w => w.getAttribute('aria-pressed') === 'true'), change, hover: i => words.forEach((w, k) => w.classList.toggle('lit', k === i)), up(){ box.classList.remove('no-body'); up(); }, lost(){ box.classList.add('no-body'); lost(); } });
      if(cv && !body) box.classList.add('no-body');
      window.LB_OPENING.body = body; return body;
    });
    words.forEach((w, i) => {
      w.addEventListener('click', () => body && body.toggle(i));
      for(const [e, k] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) w.addEventListener(e, () => body && body.light(k));
    });
    all.addEventListener('click', () => { if(!body) return; const back = words.some(w => w.getAttribute('aria-pressed') === 'false'); words.forEach((w, i) => { if((w.getAttribute('aria-pressed') === 'true') !== back) body.toggle(i); }); });
    say();
  }
  window.LB_OPENING = { init };
})();
