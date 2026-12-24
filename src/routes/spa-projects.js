/* spa-projects.js: the projects, as one window. Naming a project (pointer, focus or press) turns the one body of dust
   into its shape (src/body/shapes.js). What a project is, and whether it runs, is said in its line. */
(function(){
  'use strict';
  const GH = 'https://github.com/Leyber91/';
  const P = [
    { name:'The Leak Map', line:'Finds what an operation loses every week and ties each figure to the rows behind it. It runs here, on synthetic freight data.', demo:'leak' },
    { name:'TokenGateKeeper', line:'Sends each call to the smallest model that can do the job, and turns calls that repeat into code. Being built; this example uses made-up calls.', demo:'tgk' },
    { name:'Conjunction Driver', line:'Takes real orbits from the public catalogue and ranks which close passes deserve a look. A prototype: its risk figure is illustrative.', demo:'conj' },
    { name:'paper-quant-lab', line:'Tests trading rules on prices they were never tuned on, with costs included, to show when a result is only noise. It cannot place an order.', src:'paper-quant-lab' },
    { name:'Aether_AI', line:'A workbench for models on your own computer, from 2025. Pairs of small models talked to each other in 210 recorded runs, the longest 247 turns.', src:'Aether_AI' },
    { name:'WirthForge', line:'A design for watching a local model work, with every mark tied to a measured number. Sixty documents and a mock-up, so far.', src:'WirthForge_wiki' } ];
  function init(scope){
    const box = scope.querySelector('.pj-win'); if(!box) return;
    const list = box.querySelector('.win-list'), line = box.querySelector('.win-line'), act = box.querySelector('.win-act'); let dust = null, cur = -1;
    const names = P.map((p, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), name = document.createElement('span');
      b.type = 'button'; name.textContent = p.name;
      // A compound name can break at its capitals without changing the text read or copied.
      const parts = p.name.split(/(?<=[a-z])(?=[A-Z])/);
      if(parts.length > 1){
        name.textContent = parts[0];
        for(const part of parts.slice(1)) name.append(document.createElement('wbr'), document.createTextNode(part));
      }
      b.append(name); li.append(b); list.append(li);
      for(const e of ['pointerenter', 'focus', 'click']) b.addEventListener(e, () => show(i)); return b;
    });
    function show(i){
      if(i === cur) return; cur = i; const p = P[i];
      names.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); line.textContent = p.line; act.textContent = '';
      const a = document.createElement(p.demo ? 'button' : 'a');
      if(p.demo){ a.type = 'button'; a.textContent = 'Run it'; a.addEventListener('click', () => window.LB_DEMOS && window.LB_DEMOS.open(p.demo)); }
      else { a.href = GH + p.src; a.textContent = 'Read the source'; a.target = '_blank'; a.rel = 'noopener'; }
      act.append(a); if(dust) dust.show(i);
    }
    show(0); window.LB_WINDOW.hold(box, 'sec-window');
    window.LB_WINDOW.scene(box, (cv, up, lost) => window.LB_PROJ.dust = dust = cv && window.LB_SHAPES.start(cv, window.LB_SHAPES.projects, { first: cur, up, lost }));
  }
  window.LB_PROJ = { init, teardown(){} };
})();
