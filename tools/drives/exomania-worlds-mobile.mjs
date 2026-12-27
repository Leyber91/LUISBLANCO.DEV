// The same world must survive a change of drawing size. Reduced motion keeps the two views comparable.
import { GLOBE } from '../../labs/assets/js/giant/size.js';

export default async function mobile(p, { base, width, height }) {
  const x = width * 0.45, y = height * 0.39, end = width * 0.62, small = GLOBE.length - 1;
  await p.media([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.go(base + '/labs/exomania-worlds.html');
  if (!await p.until('window.lab?.st', 30000)) throw Error('Worlds did not start');
  await p.ev('lab.size(0)');
  const ready = "lab.ready && document.querySelector('#still').hidden";
  const picture = async (label, scale) => {
    if (!await p.until(ready + ' && lab.detail.scale === ' + scale, 240000)) throw Error(label + ' did not settle');
    // Give software rendering time to return the frame before another is queued.
    await p.ev('lab.st.pause()');
    try { await p.shot(label); } finally { await p.ev('lab.st.resume()'); }
  };
  for (const [name, id] of [['TOI-700 d', 'rock'], ['WASP-121 b', 'hot'], ['Jupiter', 'jupiter']]) {
    if (id !== 'rock') await p.ev('lab.size(0); lab.show(' + JSON.stringify(name) + ')');
    if (!await p.until(ready + ' && lab.w.name === ' + JSON.stringify(name), 240000)) throw Error(name + ' did not open');
    await picture(id + '-full', 1);
    await p.ev('window.original = lab.w; window.start = lab.detail; window.angle = lab.cam.y');
    await p.down(x, y);
    await p.ev('lab.size(' + small + ')');
    await p.ev('new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(true))))');
    p.check(name + ' holds its size under a finger', await p.ev('lab.st.p.held && lab.detail.scale === 1'));
    await p.up(x, y);
    await picture(id + '-small', GLOBE[small]);
    p.check(name + ' keeps the world, weather and ground', await p.ev('original === lab.w && lab.detail.age >= start.age && !lab.detail.jobs && lab.ready'));
    p.check(name + ' keeps its angle and full canvas', await p.ev('angle === lab.cam.y && lab.st.canvas.width === start.width && lab.detail.width < start.width'));
    if (id !== 'rock') continue;
    const turn = async (method, act) => {
      const before = await p.ev('lab.cam.y');
      await act();
      p.check(method + ' turns the world', await p.until('Math.abs(lab.cam.y - ' + before + ') > 0.05', 15000));
    };
    await turn('Mouse', () => p.drag(x, y, end, y, { steps: 4 }));
    await turn('Touch', () => p.swipe(end, y, x, y, { steps: 4 }));
    await p.ev('lab.st.canvas.focus()');
    await turn('Arrow key', () => p.key('ArrowRight'));
    await p.ev('document.getElementById("send").click()');
    p.check('Send it prepares a full picture', await p.until("document.querySelector('.st-send[open] img')?.naturalHeight >= 1000", 30000));
    await p.key('Escape');
  }
  p.check('the console is clean', !p.errors().length);
}
