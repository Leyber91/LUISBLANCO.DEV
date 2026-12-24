/* spa-work.js: the offer, as one window. The river (src/body/river.js) loses dust at five places; the amounts are the
   ones of the Leak Map demonstration (LB_DEMOS.leaks), added up by place along the route, so page and demo agree.
   Pressing a place, or its fall, shows the row that proves it and closes the leak. */
(function(){
  'use strict';
  const PLACES = ['Port to gateway', 'Gateway to main haul', 'Main haul to terminal', 'Terminal to customs', 'Customs to delivery'];
  const usd = n => '$' + Math.round(n).toLocaleString('en-US');
  function byPlace(){
    const L = window.LB_DEMOS.leaks(), at = i => i.edge >= 0 ? +L.net.edges[i.edge].a.split('_')[0] : +i.node.split('_')[0];   // items come largest first
    return PLACES.map((name, k) => { const items = L.items.filter(i => at(i) === k); return { name, items, sum: items.reduce((s, i) => s + i.amount, 0) }; });
  }
  function proof(p){
    const late = p.items.filter(i => i.tag === 'R3'), top = late[0], days = parseInt(new Map(top.receipt).get('actual').slice(1), 10), bills = p.items.length - late.length;
    return `${late.length > 1 ? `The largest of ${late.length} missed connections: shipment` : 'One missed connection: shipment'} ${top.sid} left ${days} days late and cost ${usd(top.amount)} to expedite.` + (bills ? ` ${bills} more are billing errors.` : '');
  }
  function init(scope){
    const box = scope.querySelector('.wk-win'); if(!box || !window.LB_DEMOS) return;
    const places = byPlace(), total = places.reduce((s, p) => s + p.sum, 0), open = places.map(() => true);
    const list = box.querySelector('.wk-leaks'), line = box.querySelector('.wk-line'), tags = box.querySelector('.wk-tags'), look = box.querySelector('.wk-look'), steps = box.querySelector('.wk-steps'), swap = box.querySelector('.wk-swap');
    const el = (n, c, t) => { const e = document.createElement(n); if(c) e.className = c; if(t) e.textContent = t; return e; };
    const rows = places.map((p, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('span', 'wk-name', p.name), el('span', 'wk-sum', usd(p.sum))); li.append(b); list.append(li); return b; });
    const tag = places.map(p => { const t = el('span', '', usd(p.sum)); tags.append(t); return t; });
    function say(last){
      const left = places.reduce((s, p, i) => s + (open[i] ? p.sum : 0), 0);
      line.textContent = last == null ? `${usd(total)} falls out every week. Press a leak to see its proof and close it.`
        : open[last] ? `Open again. ${usd(left)} falls out every week.`
        : `${proof(places[last])} ${left ? usd(left) + ' a week still falls out.' : 'Everything arrives.'}`;
      rows.forEach((b, i) => b.setAttribute('aria-pressed', String(!open[i]))); tag.forEach((t, i) => t.classList.toggle('shut', !open[i]));
    }
    function change(i, shut){ open[i] = !shut; say(i); }
    const lit = i => { rows.forEach((b, k) => b.classList.toggle('lit', k === i)); tag.forEach((t, k) => t.classList.toggle('lit', k === i)); };
    const gap = places.map(p => 30 + 62 * p.sum / total);   // clear of its fall, which is as wide as its amount
    let river = null;
    rows.forEach((b, i) => {
      b.addEventListener('click', () => river ? river.toggle(i) : change(i, open[i]));
      for(const [e, k] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) b.addEventListener(e, () => { lit(k); if(river) river.light(k); });
    });
    swap.addEventListener('click', () => { const week = steps.hidden; steps.hidden = !week; look.hidden = week; swap.setAttribute('aria-expanded', String(week)); swap.textContent = week ? 'Back to the leaks' : 'How the week runs'; });
    box.querySelector('.wk-rows').addEventListener('click', () => window.LB_DEMOS.open('leak'));
    say(); window.LB_WINDOW.hold(box, 'sec-window');
    window.LB_WINDOW.scene(box, (cv, up, lost) => {
      river = cv && window.LB_RIVER.start(cv, places.map(p => p.sum), { shut: open.map(o => !o), change, hover: lit, up, lost,
        frame: where => tag.forEach((t, i) => { const [x, y] = where(i), flip = x > box.clientWidth - 110; t.style.transform = `translate(${(x + (flip ? -gap[i] : gap[i])).toFixed(1)}px,${y.toFixed(1)}px)` + (flip ? ' translateX(-100%)' : ''); }) });
      return window.LB_WORK.river = river;
    });
  }
  window.LB_WORK = { init, teardown(){} };
})();
