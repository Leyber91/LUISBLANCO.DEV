/* labs-front.js: the labs shown on the home page, in order. A lab is added in the same pull request that puts its own
   rebuilt page online: { id, ready: true, name, href, img, w, h, at, phone, line }. While the list is empty the section
   is absent. */
window.LB_LABS_FRONT = [
  { id: 'worlds', ready: true, name: 'Exomania', href: 'labs/exomania-worlds.html', img: 'assets/labs/worlds.webp', w: 1280, h: 678, at: '100% 50%', phone: '84% 50%',
    line: 'Real planets around other stars. Starlight, heat and air decide how each one looks.' },
  { id: 'seed', ready: true, name: 'Primordial Seed', href: 'labs/seed.html', img: 'assets/labs/seed.webp', w: 1280, h: 590, at: '50% 50%', phone: '50% 50%',
    line: 'An endless living world. Drag, and all of it bends.' },
  { id: 'low-water', ready: true, name: 'Low Water', href: 'labs/heptapod-marl.html', img: 'assets/labs/low-water.webp', w: 1280, h: 760, at: '70% 50%', phone: '72% 50%',
    line: 'An animal stands on a tidal flat, and it notices you.' },
];
