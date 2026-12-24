/* spa-architecture.js: the framework, as one window. Five questions place any AI; each has a shape that grows with its
   level (src/body/shapes-questions.js). The level reached so far comes from the framework data (LB_AEA) and is the gold
   one. The full map (the turning structure, the ten parts, the open questions) opens over the page, and
   #/architecture?locate=RAG opens it on that system. */
(function(){
  'use strict';
  const Q = [
    { key:'path', ask:'Who decides the next step?', at:['You ask, and it answers once.', 'It follows steps you fixed in advance.', 'It chooses among branches you drew.', 'It writes its own next step.', 'It acts before anyone asks.'] },
    { key:'multiplicity', ask:'One AI, or several?', at:['One model works alone.', 'Several work, and never talk to each other.', 'Each one has its own role.', 'They hand work to each other and check it.', 'Together they do what none was told to do.'] },
    { key:'abstraction', ask:'What can it reach?', at:['Nothing beyond its own words.', 'A memory it can look things up in.', 'Tools that someone gave it.', 'Tools it writes for itself.', 'Its own parts, working as one.', 'More of itself: it adds what it lacks.'] },
    { key:'prompting', ask:'Who builds the prompt?', at:['Nobody. You type, it reads.', 'A fixed text goes in front of yours.', 'The text changes with the situation.', 'Data and tools are filled in each time.', 'It rewrites its own instructions.', 'The instructions and the system change each other.', 'What it learned no longer needs a prompt.'] },
    { key:'async', ask:'Whose clock does it run on?', at:['Yours. Everything waits for each answer.', 'One stage feeds the next.', 'It wakes when something happens.', 'Its own. It keeps working while you are away.', 'Several versions of it run at once.'] } ];
  let show = null, map = null;
  function mount(scope){
    const box = scope.querySelector('.ar-win'); if(!box) return; map = scope.querySelector('.ar-full');
    const AX = (window.LB_AEA || { AX: [] }).AX, list = box.querySelector('.win-list'), steps = box.querySelector('.ar-steps'), line = box.querySelector('.win-line');
    const S = Q.map(q => { const lv = (AX.find(a => a.key === q.key) || { levels: [] }).levels, n0 = lv.length ? lv[0].n : 1, done = lv.findIndex(l => l.lit); return { ...q, n0, done, i: Math.max(0, done) }; });
    let cur = -1, dust = null;
    const names = S.map((q, k) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = q.ask; b.addEventListener('click', () => ask(k)); li.append(b); list.append(li); return b; });
    function ask(k){
      if(k === cur) return; cur = k; const q = S[k]; names.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
      steps.replaceChildren(...q.at.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = String(q.n0 + i); b.setAttribute('aria-label', `level ${q.n0 + i}: ${t}`); if(i === q.done) b.className = 'done'; b.addEventListener('click', () => level(i)); return b; }));
      level(q.i); if(dust) dust.show(k);
    }
    function level(i){ const q = S[cur]; q.i = i; [...steps.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); line.textContent = q.at[i] + (i === q.done ? ' Gold marks the highest level proven so far.' : ''); if(dust) dust.level(q.n0 + i); }
    ask(0); window.LB_WINDOW.hold(box, 'sec-window');
    window.LB_WINDOW.scene(box, (cv, up, lost) => window.LB_ARCH.dust = dust = cv && window.LB_SHAPES.start(cv, window.LB_SHAPES.questions, { first: cur, level: S[cur].n0 + S[cur].i, up, lost }));
    let built = false, spoken = false; const model = scope.querySelector('.ar-model'), reveal = d => d.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('rev-in'));
    show = () => { if(!map.open) map.showModal(); if(!built){ built = true; if(window.LB_AEA3D) window.LB_AEA3D.init(map.querySelector('#aeaMount')); reveal(map); } };
    box.querySelector('.ar-open').addEventListener('click', show);
    box.querySelector('.ar-watch').addEventListener('click', () => { model.showModal(); if(!spoken){ spoken = true; reveal(model); if(window.LB_RESONANCE) window.LB_RESONANCE.init(model); } else if(window.LB_RESONANCE) window.LB_RESONANCE.resume(); });
    model.addEventListener('close', () => window.LB_RESONANCE && window.LB_RESONANCE.pause());
    for(const d of [map, model]) d.querySelector('.ar-close').addEventListener('click', () => d.close());
  }
  window.LB_ARCH = { mount, init(o){ if(show && o && o.locate) show(); }, teardown(){} };
})();
