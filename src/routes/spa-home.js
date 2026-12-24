/* spa-home.js: the home section's wiring: the labs pictures (LB_LABS) and the change log at the end of the page. */
(function(){
  let labsObs=null;
  function init(){
    if(labsObs){ labsObs.disconnect(); labsObs=null; }
    const scope=document.getElementById('page')||document;
    if(window.LB_LABS) window.LB_LABS.init(scope);
    const labs=scope.querySelector('.labs-front:not([hidden])');
    changelog(scope);
    if(!labs || !('IntersectionObserver' in window)) return;
    labsObs=new IntersectionObserver(([e])=> document.body.classList.toggle('sec-labs', e.isIntersecting), { rootMargin:'-45% 0px -45% 0px' });   // a lab picture is on the middle of the window
    labsObs.observe(labs);
  }
  /* what changed: the last five "## YYYY-MM-DD, item" headings of EVOLUTION.md.
     Fetched once per page load; the strip stays hidden if the fetch fails. */
  let log=null;
  function changelog(scope){
    const box=scope.querySelector('.changelog'); if(!box || !window.fetch) return;
    log=log||fetch('EVOLUTION.md',{cache:'no-cache'}).then(r=> r.ok ? r.text() : '').catch(()=> '');
    log.then(text=>{
      const rows=[], re=/^## (\d{4}-\d{2}-\d{2}), (.+)$/gm; let m;
      while((m=re.exec(text)) && rows.length<5) rows.push([m[1], m[2].trim()]);
      if(!rows.length || !box.isConnected) return;
      const ol=box.querySelector('.cl-list'); ol.textContent='';
      rows.forEach(([d,t])=>{
        const li=document.createElement('li'), tm=document.createElement('time'), sp=document.createElement('span');
        tm.className='cl-date'; tm.dateTime=d; tm.textContent=d;
        sp.className='cl-item'; sp.textContent=t;
        li.append(tm, sp); ol.append(li);
      });
      box.hidden=false;
    });
  }
  function teardown(){ if(labsObs){ labsObs.disconnect(); labsObs=null; } document.body.classList.remove('sec-labs'); }
  window.LB_HOME = { init, teardown };
})();
