/* spa-writing.js: the series, as one window. Twenty-six pieces are knots on one thread (src/body/thread.js); the one
   being read sits at the light. The pieces, their hooks and how many are out come from src/data/writing-posts.js. */
(function(){
  'use strict';
  const LI = 'https://www.linkedin.com/in/luisblancorodriguez/';
  function init(scope){
    const box = scope.querySelector('.wr-win'), D = window.LB_WRITING_DATA; if(!box || !D) return;
    const P = D.posts, out = D.shipped, title = box.querySelector('.wr-name'), line = box.querySelector('.win-line'), state = box.querySelector('.wr-state'), link = box.querySelector('.wr-link'), one = box.querySelector('.wr-one'), all = box.querySelector('.wr-all'), swap = box.querySelector('.wr-swap'), [prev, next] = box.querySelectorAll('.wr-step');
    const big = s => s[0].toUpperCase() + s.slice(1); let cur = Math.max(0, Math.min(P.length, out) - 1), dust = null;
    const rows = P.map((p, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = big(p.t); if(p.n > out) b.className = 'later'; b.addEventListener('click', () => { go(i); list(false); title.focus(); }); li.append(b); all.append(li); return b; });
    function go(i){
      cur = Math.max(0, Math.min(P.length - 1, i)); const p = P[cur], done = p.n <= out;
      title.textContent = big(p.t); line.textContent = p.hook; state.textContent = `${p.n} of ${P.length}, ${done ? 'published' : p.n === out + 1 ? 'being written' : 'to come'}`;
      link.hidden = !done; prev.disabled = cur === 0; next.disabled = cur === P.length - 1; rows.forEach((b, k) => b.setAttribute('aria-current', String(k === cur))); if(dust) dust.go(cur);
    }
    function list(on){ all.hidden = !on; one.hidden = on; box.classList.toggle('listing', on); swap.setAttribute('aria-expanded', String(on)); swap.textContent = on ? 'Back to the piece' : 'All twenty-six'; }
    link.href = LI; prev.addEventListener('click', () => go(cur - 1)); next.addEventListener('click', () => go(cur + 1)); swap.addEventListener('click', () => list(all.hidden));
    box.addEventListener('keydown', e => { if(all.hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){ go(cur + (e.key === 'ArrowLeft' ? -1 : 1)); e.preventDefault(); } });
    go(cur); window.LB_WINDOW.hold(box, 'sec-window');
    window.LB_WINDOW.scene(box, (cv, up, lost) => window.LB_WRITING.dust = dust = cv && window.LB_THREAD.start(cv, P, { out, first: cur, pick: go, up, lost }));
  }
  window.LB_WRITING = { init };
})();
