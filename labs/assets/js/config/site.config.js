/* ============================================================
   site.config.js — the single source of truth for WHAT the hub
   contains: the catalogue of labs, whose ids also belong to Labs OS
   and to the labs themselves, and the nine platforms that lead into it.

   To add a lab: give it an `href` and set its `status` to 'built',
   then name its id in the platform it belongs to (PLATFORMS, below).
   ============================================================ */

export const SITE = {
  name: 'luisblanco.dev — Labs',
  short: 'Labs',
  tagline: 'Interactive experiments at the edge of AI, space-science and systems.',
  blurb:
    'Interactive experiments in AI, space-science and the systems that connect them. ' +
    'Built in the open, playable in the browser.',
  domain: 'luisblanco.dev',
  author: 'Leyber91',
};

export const SOCIALS = [
  { id: 'github',   label: 'GitHub',   icon: 'fa-brands fa-github',   href: 'https://github.com/Leyber91' },
  { id: 'linkedin', label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', href: 'https://linkedin.com/in/luisblancorodriguez' },
];

export const NAV = [
  { id: 'home',     label: 'Home',     href: '#home' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'about',    label: 'About',    href: '#about' },
];

/* Status vocabulary -> drives the pill colour + interactivity.
   'built'   : has a real page, fully interactive
   'beta'    : playable but rough
   'planned' : conceived, not yet built (shown, honestly, as such) */
export const STATUS = {
  built:   { label: 'Live',     kind: 'built',   interactive: true },
  beta:    { label: 'Beta',     kind: 'beta',    interactive: true },
  planned: { label: 'Planned',  kind: 'planned', interactive: false },
};

export const CATEGORIES = [
  {
    id: 'space',
    label: 'Space',
    icon: 'fa-solid fa-meteor',
    intro: 'Physics you can fly through.',
    projects: [
      { id: 'black-hole', title: 'Black Hole', status: 'built',
        href: 'bh_animation_page.html',
        blurb: 'Light traced through the exact Kerr spacetime: M87*, Sgr A* and Cygnus X-1 at their published masses, the shadow\'s size set against the Event Horizon Telescope\'s measurement of Sgr A*, and a free fall with two clocks.' },
      { id: 'dimensional', title: 'Dimensional Test', status: 'built',
        href: 'md_animation_page.html',
        blurb: 'Project an n-dimensional hypercube down into three and watch dimensions fold.' },
      { id: 'exomania', title: 'Exomania', status: 'built',
        href: 'exomania-worlds.html',
        blurb: 'A planet of another star fills the window, and you go round it: molten, frozen, wet or giant. One press away, the survey has every known exoplanet as a world you can orbit, fly low over or stand on, drawn from the numbers the archive holds for it, beside the population it belongs to, its system to scale and its transit. Overdue is one link away: a map of the sky on which every transiting planet is a clock that is kept, slipping or lost on any date from the first transit timed to 2040.' },
    ],
  },
  {
    id: 'tryverse',
    label: 'Tryverse',
    icon: 'fa-solid fa-infinity',
    intro: 'The narrative multiverse.',
    projects: [
      { id: 'heptapod', title: 'Heptapod: The Pod', status: 'built',
        href: 'heptapod.html',
        blurb: 'One being behind a wall of glass writes each whole thought as one ring, and there is no dictionary. For one day you build the decoder by pointing at shared things; in the evening six rings show how much of it you built. The script’s solver and its pixel reader are on the bench page.' },
      { id: 'timeline', title: 'Interactive Timeline', status: 'planned',
        blurb: 'A navigable timeline of the Tryverse — branch points, dimensions and the people inside them.' },
      { id: 'last-witness', title: 'Time-Slip: The Last Witness', status: 'beta',
        blurb: 'Cross a singularity, return ten thousand years late, and speak with the last machine mind awake.' },
      { id: 'alt-reality', title: 'Alternate Reality Scenarios', status: 'beta',
        href: 'orthogonal.html',
        blurb: 'One world where lignin-eating fungi came early and no coal formed: the technologies it grew, each with what it needs, drawn beside Earth\'s, ending in a street lamp of living light that Earth never built.' },
    ],
  },
  {
    id: 'metapower',
    label: 'Metapower',
    icon: 'fa-solid fa-bolt',
    intro: 'AI that makes things.',
    projects: [
      { id: 'the-figure', title: 'The Figure', status: 'built',
        href: 'figure.html',
        blurb: 'A recursive mixture-of-agents, run live: three persona-framed calls fan out on your question, a local router clusters agreement against dissent, and a fourth call synthesises — orchestration you watch think.' },
      { id: 'primordial-seed', title: 'Primordial Seed', status: 'built',
        href: 'seed.html',
        blurb: 'One number grows an endless folded world with its own music. Type a word to plant its world, touch a wall and something grows on it, then breed the next generation. No model.' },
      { id: 'content-gen', title: 'AI Content Studio', status: 'planned',
        blurb: 'Local-first generation (Ollama) with a hosted fallback — drafts, posts, art prompts.' },
      { id: 'learn-platform', title: 'Personalized Learning', status: 'planned',
        blurb: 'Adaptive learning paths assembled by a model from where you actually are.' },
      { id: 'social-tool', title: 'Social Manager', status: 'planned',
        blurb: 'Schedule, draft and analyse — an agentic assistant for the boring half.' },
    ],
  },
  {
    id: 'data',
    label: 'Data Driven',
    icon: 'fa-solid fa-chart-line',
    intro: 'Decisions, instrumented.',
    projects: [
      { id: 'token-ekg', title: 'Token EKG', status: 'built',
        href: 'token-ekg.html',
        blurb: 'Times a token stream chunk by chunk and checks the page\'s clock against the server\'s own counters, with 80 recorded runs to replay and compare. Three real tokenizers price one sentence in 23 languages, from 27 tokens to 512.' },
      { id: 'dataspace', title: 'DATASPACE', status: 'built',
        href: 'dataspace.html',
        blurb: 'A rate-distortion instrument for conversations. A model squeezes your text into a capsule, a fresh call rebuilds it from the capsule alone, and the page measures what came back in bits, numbers, names and turns, across five strengths, against DEFLATE, Brotli and a context model.' },
      { id: 'sports-predict', title: 'Predictive Analytics', status: 'planned',
        blurb: 'Model match outcomes from open sports data — and show the uncertainty honestly.' },
      { id: 'ai-health', title: 'AI in Healthcare', status: 'built',
        href: 'ai-health.html',
        blurb: 'Glass Ward: NEWS2 and a model trained in your browser triage the same synthetic ward, with exact contributions, counterfactuals and the subgroups each one fails. Educational, not medical advice.' },
      { id: 'mentorship', title: 'Virtual Mentorship', status: 'planned',
        blurb: 'A retrieval-grounded mentor that cites what it draws on.' },
    ],
  },
  {
    id: 'self',
    label: 'Self Improvement',
    icon: 'fa-solid fa-brain',
    intro: 'Tools for the inner work.',
    projects: [
      { id: 'claude-prep', title: 'Claude Prep', status: 'built',
        href: 'claude-prep/',
        blurb: 'A private study platform for the Anthropic certifications: timed mocks weighted like the real exam, an explanation behind every answer that links back to its lesson, and a revision sheet built from every miss. Opens with a password; scores sync to a private repository.' },
      { id: 'pathways', title: 'Learning Pathways', status: 'planned',
        blurb: 'Turn a goal into a sequenced, checkable path.' },
      { id: 'habits', title: 'Habit Formation', status: 'planned',
        blurb: 'Streaks that survive missed days — designed against the all-or-nothing trap.' },
      { id: 'mindful', title: 'Mindfulness', status: 'planned',
        blurb: 'Breath and focus sessions, generative soundscapes.' },
    ],
  },
  {
    id: 'instrumental',
    label: 'Instrumental',
    icon: 'fa-solid fa-screwdriver-wrench',
    intro: 'The maker stack.',
    projects: [
      { id: 'honesty-decoder', title: 'Honesty Decoder', status: 'built',
        href: 'honesty-decoder.html',
        blurb: "Every lab's hub blurb, split into atomic sub-claims and checked against the running code: the reality figure is computed from those checks, with its interval and its weakest sub-claim. Paste any claim and it is split, typed and matched against the same checks." },
      { id: 'roaster', title: 'The Roaster', status: 'built',
        href: 'roaster.html',
        blurb: 'A model that loves real engineering too much to let it lie about itself — name a system and it roasts the myth live: brutal on the hype, precise on the mechanism, graded for how much is real.' },
      { id: 'pm-platform', title: 'Project Management', status: 'planned',
        blurb: 'Lightweight planning that gets out of the way.' },
      { id: 'automation', title: 'Automation & Integration', status: 'planned',
        blurb: 'Glue between tools — webhooks, schedules, small agents.' },
      { id: 'prototyping', title: 'Rapid Prototyping', status: 'planned',
        blurb: 'Spin a testable idea up in minutes, throw it away in seconds.' },
    ],
  },
  {
    id: 'fitness',
    label: 'Fitness',
    icon: 'fa-solid fa-dumbbell',
    intro: 'The body, in the loop.',
    projects: [
      { id: 'vr-fitness', title: 'VR Fitness', status: 'planned',
        blurb: 'Workouts that are games you actually want to finish.' },
      { id: 'challenges', title: 'Community Challenges', status: 'planned',
        blurb: 'Shared goals, honest leaderboards.' },
      { id: 'workout-plans', title: 'Personalized Plans', status: 'built',
        href: 'workout-plans.html',
        blurb: 'A deterministic planner with a real load model: periodization, a time-budget solver, a substitution graph for injuries, and fitness-fatigue curves that re-plan the block around the week you log. A model only narrates, checked sentence by sentence.' },
    ],
  },
  {
    id: 'viral',
    label: 'Viral',
    icon: 'fa-solid fa-fire',
    intro: 'Made to be shared.',
    projects: [
      { id: 'memes', title: 'AI Meme Lab', status: 'built',
        href: 'memes.html',
        blurb: 'Watch a reasoning model argue with itself about what is funny — draft a slate, score each line against a taste rubric, commit, and composite a downloadable event-horizon meme.' },
      { id: 'trends', title: 'Trending Topics', status: 'built',
        href: 'trending.html',
        blurb: 'What is rising across Hacker News, GitHub and three Wikipedia editions, measured from your browser: rates against baselines with 95% intervals, topics joined across sources, and stored scans that check whether the last calls held.' },
      { id: 'ugc', title: 'User-Generated Content', status: 'planned',
        blurb: 'Tools that turn an audience into co-authors.' },
    ],
  },
];

/* Flat, derived views — computed once, reused by the hub. */
export const ALL_PROJECTS = CATEGORIES.flatMap((c) =>
  c.projects.map((p) => ({ ...p, category: c.id, categoryLabel: c.label })));

export const COUNTS = {
  total: ALL_PROJECTS.length,
  built: ALL_PROJECTS.filter((p) => p.status === 'built').length,
  beta: ALL_PROJECTS.filter((p) => p.status === 'beta').length,
  planned: ALL_PROJECTS.filter((p) => p.status === 'planned').length,
  categories: CATEGORIES.length,
};

/* A string takes its title and address from ALL_PROJECTS.
   An object names a different entrance or supplies a clearer title.
   Picture addresses are relative to labs/index.html. */
export const PLATFORMS = [
  {
    id: 'worlds',
    name: 'Worlds',
    line: 'Real planets around other stars. Starlight, heat and air decide how each one looks.',
    img: '../assets/labs/worlds.webp',
    at: '60% 50%',
    phone: '78% 50%',
    labs: [
      { id: 'exomania', title: 'Exomania, the worlds', href: 'exomania-worlds.html' },
      { id: 'exomania-survey', title: 'Every known planet', href: 'exomania-survey.html' },
      { id: 'exomania-clocks', title: 'Overdue, the clocks that are slipping', href: 'exomania.html' },
    ],
  },
  {
    id: 'living',
    name: 'Living Things',
    line: 'Grow a world that never existed. Touch a wall and something grows on it.',
    img: '../assets/labs/seed.webp',
    at: '50% 50%',
    phone: '50% 50%',
    labs: ['primordial-seed'],
  },
  {
    id: 'contact',
    name: 'Contact',
    line: 'An animal that notices you, and a being who writes in rings. Neither comes with a dictionary.',
    img: '../assets/labs/low-water.webp',
    at: '70% 50%',
    phone: '72% 50%',
    labs: [
      { id: 'low-water', title: 'Low Water', href: 'heptapod-marl.html' },
      { id: 'heptapod', title: 'The Pod', href: 'heptapod.html' },
    ],
  },
  {
    id: 'edge',
    name: 'The Edge',
    line: 'Light traced through the space around a spinning black hole, and solids folded down from higher dimensions.',
    img: '../assets/labs/edge.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: [
      'black-hole',
      { id: 'dimensional', title: 'Dimensions', href: 'md_animation_page.html' },
    ],
  },
  {
    id: 'company',
    name: 'The Company',
    line: 'Synthetic patients, two ways of deciding who is seen first, and the people each way fails.',
    img: '../assets/labs/company.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: [
      { id: 'ai-health', title: 'Glass Ward', href: 'ai-health.html' },
    ],
  },
  {
    id: 'mind',
    name: 'One Mind',
    line: 'What a model does while it answers: its timing, its disagreements, and what it loses when it shortens.',
    img: '../assets/labs/mind.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: ['token-ekg', 'the-figure', 'dataspace', 'honesty-decoder', 'roaster'],
  },
  {
    id: 'tomorrow',
    name: 'Tomorrow',
    line: 'What is rising now, measured from your browser, and whether the last calls held.',
    img: '../assets/labs/tomorrow.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: ['trends', 'memes'],
  },
  {
    id: 'what-if',
    name: 'What If',
    line: 'One world where coal never formed, and the street lamp of living light it grew instead.',
    img: '../assets/labs/what-if.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: [
      { id: 'alt-reality', title: 'Orthogonal', href: 'orthogonal.html' },
    ],
  },
  {
    id: 'route',
    name: 'The Route',
    line: 'A training plan with a date on it. It changes itself around the week you really had.',
    img: '../assets/labs/route.webp',
    at: '64% 50%',
    phone: '66% 40%',
    labs: [
      { id: 'workout-plans', title: 'Personalized Plans', href: 'workout-plans.html' },
    ],
  },
];
