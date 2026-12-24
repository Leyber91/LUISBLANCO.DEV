/* =========================================================================
   lab.js — THE LAB: a ring beside the codex (top-right chrome) that opens an
   overlay of experiment cards. A card opens its experiment in a full-viewport
   iframe layer HOSTED INSIDE the lab — never a page-jump — with persistent
   chrome (back to the lab, close to the site). So a visitor is never stranded.

   - card click            -> experiment opens in an iframe over the site
   - "← the lab" / Esc      -> back to the card grid (where you were)
   - "×"                    -> close everything, back to the site
   - browser back           -> closes the experiment layer (history-aware)
   - ?lab=<slug> on load    -> deep-links straight into an experiment
   - ⌘/ctrl/middle-click    -> still opens the raw page in a new tab

   Experiments are declared once, here — add a line to ship a new one.
   ========================================================================= */
(function () {
  'use strict';

  const EXPERIMENTS = [
    {
      name: 'Honesty Decoder', tag: 'honesty · the receipt',
      blurb: 'Every system in this lab, decoded: the myth it could be sold as on the left, the plain mechanism on the right, and a live reality-percentage meter between them — my own honest estimate, stated not hidden. The anti-evangelism stance made into a running receipt; every other exhibit carries one of its rows.',
      href: 'labs/honesty-decoder.html',
    },
    {
      name: 'The Figure', tag: 'recursive MoA · live',
      blurb: 'A mixture-of-agents, run live. Your question fans out to three persona-framed calls on a reasoning model; a local router clusters where they agree and where they dissent; a fourth call synthesises the disagreement. Strictly sequential, streamed token-by-token — you watch orchestration actually think. Diversity is by persona, not vendor (the multi-model swarm is now key-gated); recorded trace as fallback.',
      href: 'labs/figure.html',
    },
    {
      name: 'Primordial Seed', tag: 'L-system · self-growth',
      blurb: 'One symbol, four rules, no orchestrator — a Lindenmayer system rewrites every symbol at once until a whole organism unfolds. Then it does what a fractal never does: it finds the motif it keeps repeating, crystallises it into a NEW reusable rule, and the growth gets cheaper. The picture is nothing but the deterministic output of the rules you can read. No model, no network.',
      href: 'labs/seed.html',
    },
    {
      name: 'Exomania', tag: 'exoplanet survey',
      blurb: 'Go round a planet of another star. Each world is drawn live from its measured size, its temperature and the light of its star; the maps and the clouds are invented, and the page says so.',
      href: 'labs/exomania-worlds.html',
    },
    {
      name: 'Black Hole', tag: 'general relativity',
      blurb: 'A ray-marched Schwarzschild / Kerr black hole — gravitational lensing, a doppler-shifted accretion disk and the photon ring, live in WebGL.',
      href: 'labs/bh_animation_page.html',
    },
    {
      name: 'Dimensions', tag: 'higher-dimensional geometry',
      blurb: 'WITNESS — turn an axis you cannot see and watch an N-cube fold, while a live ledger names which hidden dimension is bending the shadow. 1D to 10D, real maths.',
      href: 'labs/md_animation_page.html',
    },
    {
      name: 'Altverse', tag: 'generative cosmology',
      blurb: 'A what-if engine: flip one constant of reality and a deterministic pipeline weaves a complete, internally-consistent alternate world — premise, chronology, map.',
      href: 'labs/altverse.html',
    },
    {
      name: 'AI Meme Lab', tag: 'reasoning · taste',
      blurb: 'Watch a reasoning model argue with itself about what is funny — brainstorm angles, score a caption slate against a taste rubric, then commit. The meme is the receipt.',
      href: 'labs/memes.html',
    },
    {
      name: 'Personalized Plans', tag: 'reasoning · constraints',
      blurb: 'A reasoning model that thinks through your real constraints out loud — the days, the kit, the bad knee — then builds a training block around them.',
      href: 'labs/workout-plans.html',
    },
    {
      name: 'Trending Topics', tag: 'agentic · live web',
      blurb: 'A live agentic scan: it hits public keyless APIs, ranks what is actually rising right now, and a model explains why. No backend, no keys.',
      href: 'labs/trending.html',
    },
    {
      name: 'The Roaster', tag: 'instrumented AI · roast',
      blurb: 'A model that loves real engineering too much to let it lie about itself. Pick a named system — DECIPHER, the token EKG, Ouroboros, "AGI on my Ryzen 9" — and it roasts the myth live: brutal on the hype, precise on the mechanism, graded for how much is real. Or feed it your own claim.',
      href: 'labs/roaster.html',
    },
    {
      name: 'Token EKG', tag: 'measurement · tokens',
      blurb: 'Times a model\'s reply chunk by chunk as it streams from your own Ollama, and checks the page\'s clock against the server\'s counters: first token, waits, stalls, decode rate. Without a local model it replays 80 runs recorded on a laptop GPU and times one public reply. Three tokenizers, checked against their reference libraries, price one sentence in 23 languages: 33 tokens in English, 512 in Burmese.',
      href: 'labs/token-ekg.html',
    },
    {
      name: 'DATASPACE', tag: 'compression · information',
      blurb: 'Your earliest idea (2023): compress a conversation into a capsule only the model can decode. Paste real text — it falls into a lensed horizon as its own measured bits, crushes to a capsule, a fresh model rebuilds it from the capsule alone, and every word that does not survive escapes as Hawking radiation. Degradation, measured against the lossless floor.',
      href: 'labs/dataspace.html',
    },
    {
      name: 'Heptapod Codec', tag: 'compression · language',
      blurb: 'Type a sentence and a closed lexicon encodes it into circular logograms whose SHAPE carries the meaning — limbs for agency, a closed ring for a completed idea, weight for certainty. Hover a glyph and it blooms back into the proposition it holds: the codec is reversible. Feed it a word it never learned and watch it fall back to a marked base glyph — the honest failure of a closed vocabulary. Arrival’s premise as a working, breakable codec. No model, no network.',
      href: 'labs/heptapod.html',
    },
  ];
  EXPERIMENTS.forEach((e) => { e.slug = e.href.split('/').pop().replace(/\.html$/, ''); });

  let root = null;   // the card-grid overlay
  let expEl = null;  // the experiment iframe layer

  function mountRing() {
    // The lab ring NAVIGATES to the labs hub page (labs/index.html) rather than opening
    // an in-page modal overlay — a real page, not a dialog stacked on the current one.
    const a = document.createElement('a');
    a.id = 'labRing';
    a.href = 'labs/index.html';
    a.setAttribute('aria-label', 'the lab — interactive experiments');
    a.innerHTML = '<span class="lb-dot"></span>';
    document.body.appendChild(a);
  }

  function card(e, i) {
    return '<a class="lb-card" data-i="' + i + '" href="' + e.href + '">' +
      '<span class="lb-tag">' + e.tag + '</span>' +
      '<span class="lb-name">' + e.name + '</span>' +
      '<span class="lb-blurb">' + e.blurb + '</span>' +
      '<span class="lb-open">open experiment →</span>' +
      '</a>';
  }

  function open() {
    if (root) { root.hidden = false; return; }
    root = document.createElement('div');
    root.id = 'labOverlay';
    root.innerHTML =
      '<div class="lb-frame">' +
      '  <div class="lb-head"><span class="lb-title">THE LAB</span>' +
      '    <span class="lb-sub">interactive experiments — space, physics, intelligence</span>' +
      '    <button class="lb-close" type="button" aria-label="close">&times;</button></div>' +
      '  <div class="lb-grid">' + EXPERIMENTS.map(card).join('') + '</div>' +
      '</div>';
    document.body.appendChild(root);
    root.querySelector('.lb-close').addEventListener('click', closeGrid);
    root.addEventListener('click', (e) => { if (e.target === root) closeGrid(); });
    root.querySelector('.lb-grid').addEventListener('click', (ev) => {
      const a = ev.target.closest('.lb-card');
      if (!a) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return; // let it open in a new tab
      ev.preventDefault();
      openExp(EXPERIMENTS[+a.getAttribute('data-i')]);
    });
  }
  function closeGrid() { if (root) root.hidden = true; }

  function buildLayer(e) {
    expEl = document.createElement('div');
    expEl.id = 'labExp';
    expEl.innerHTML =
      '<div class="le-bar">' +
      '  <button class="le-back" type="button">&larr; the lab</button>' +
      '  <span class="le-title">' + e.name + '<span class="le-tag">' + e.tag + '</span></span>' +
      '  <button class="le-x" type="button" aria-label="close the lab">&times;</button>' +
      '</div>' +
      '<iframe class="le-frame" src="' + e.href + '" title="' + e.name + '" allow="autoplay; fullscreen"></iframe>';
    document.body.appendChild(expEl);
    expEl.querySelector('.le-back').addEventListener('click', backToGrid);
    expEl.querySelector('.le-x').addEventListener('click', closeAll);
  }
  function teardown() {
    if (!expEl) return;
    // Navigate the iframe to about:blank BEFORE removing it, so the embedded page unloads and its
    // WebGL/GPU context is released now. Browsers do not reliably free a removed iframe's WebGL
    // context immediately, so cycling through several WebGL experiments can otherwise exhaust the
    // ~16-context limit and the next getContext() returns null ("WebGL is required to render...").
    var fr = expEl.querySelector('iframe');
    if (fr) { try { fr.src = 'about:blank'; } catch (_) {} }
    expEl.remove(); expEl = null;
  }

  function openExp(e) {
    if (!e) return;
    // NOTE: we deliberately do NOT touch the LUMEN substrate here. An earlier version destroyed +
    // re-created LUMEN's WebGL2 context on every lab open/close on a (wrong) GPU-contention theory;
    // that context churn dropped the contexts the home background + AEA schema depend on. The real
    // Exomania fix was splitting its shader (see exoplanet.js), so LUMEN stays untouched — the
    // background is never torn down.
    if (root) root.hidden = false;             // the grid waits underneath
    buildLayer(e);
    try { history.pushState({ labExp: e.slug }, ''); } catch (_) {}
  }
  function consume() { try { if (history.state && history.state.labExp) history.back(); } catch (_) {} }
  function backToGrid() { teardown(); if (root) root.hidden = false; consume(); }  // experiment -> grid
  function closeAll() { teardown(); closeGrid(); consume(); }                       // experiment -> site

  // browser back closes the experiment layer (lands you on the grid)
  window.addEventListener('popstate', function () { if (expEl) { teardown(); if (root) root.hidden = false; } });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (expEl) backToGrid();
    else if (root && !root.hidden) closeGrid();
  });

  function initDeepLink() {
    const m = /[?&]lab=([\w-]+)/.exec(location.search);
    if (!m) return;
    const e = EXPERIMENTS.filter((x) => x.slug === m[1])[0];
    if (e) { open(); openExp(e); }
  }

  function start() { mountRing(); initDeepLink(); }
  if (document.readyState !== 'loading') start();
  else document.addEventListener('DOMContentLoaded', start);
})();
