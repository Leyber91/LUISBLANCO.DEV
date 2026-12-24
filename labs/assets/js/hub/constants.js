/* Hub selectors and behaviour. The platform catalogue lives in site.config.js. */

export const SEL = {
  scene:         '#platform-scene',
  tabs:          '#platform-tabs',
  panels:        '#platform-panels',
  welcomeOpen:   '#welcome-open',
  welcomeDialog: '#welcome-dialog',
  aboutOpen:     '#about-open',
  aboutDialog:   '#about-dialog',
  dialogClose:   '.dialog-close',
  aiStatus:      '#ai-status',
  aiStatusLabel: '#ai-status-label',
  socials:       '#socials',
  osWelcome:     '#os-welcome',
  osFixture:     '#os-fixture',
  osData:        '#os-data',
  osStorage:     '#os-storage',
};

export const MOTION = {
  revealRootMargin: '0px 0px -10% 0px',
  measure: '64ch',
};

export const STILL = {
  param: 'still',
  flagKey: '__L212_STILL__',
  htmlClass: 'still',
};

/* ---- the seven worlds, for Labs OS "what's next" ----
   The world each hub id belongs to, from the table in .claude/skills/labs-design/SKILL.md.
   A lab missing here falls back to its hub category. They are not the nine platforms the hub shows. */
export const WORLDS = {
  cosmos:   { name: 'Cosmos',             labs: ['black-hole', 'exomania', 'dimensional'] },
  contact:  { name: 'Contact',            labs: ['heptapod', 'timeline', 'alt-reality', 'last-witness'] },
  machine:  { name: 'Inside the Machine', labs: ['token-ekg', 'dataspace', 'the-figure', 'ai-health', 'primordial-seed'] },
  claims:   { name: 'Claims',             labs: ['honesty-decoder', 'roaster', 'mentorship', 'content-gen'] },
  self:     { name: 'Self',               labs: ['claude-prep', 'workout-plans', 'habits', 'mindful', 'vr-fitness', 'pathways', 'learn-platform'] },
  signals:  { name: 'Signals',            labs: ['trends', 'memes', 'sports-predict', 'social-tool', 'ugc', 'challenges'] },
  workshop: { name: 'Workshop',           labs: ['pm-platform', 'automation', 'prototyping'] },
};

export const OS_HUB = {
  lab: 'hub',                // the hub's own lab id in the activity log
  title: 'Labs hub',         // how Your data names it
  suggestions: 3,            // what's-next rows on the welcome plate
  handoffWaitMs: 300,        // longest a click waits for its record before navigating
};

export const AI_LABELS = {
  ollama: 'AI · Local',
  worker: 'AI · Hosted',
  echo:   'AI · Offline',
};
export const AI_LABEL_FALLBACK = 'AI';
