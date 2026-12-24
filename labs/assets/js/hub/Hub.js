/* Labs OS starts first. Its three consumers share one promise.
   A failed start leaves the platforms and About available. */

import { STILL, MOTION, OS_HUB } from './constants.js';
import { Platforms } from './components/Platforms.js';
import { Dialogs } from './components/Dialogs.js';
import { AIStatus } from './components/AIStatus.js';
import { Welcome } from './os/Welcome.js';
import { YourData } from './os/YourData.js';
import { Handoffs } from './os/Handoffs.js';
import { LabsOS } from '../os/index.js';

async function startOS() {
  try { return await LabsOS.init({ lab: OS_HUB.lab }); }
  catch { return null; }
}

export class Hub {
  constructor() {
    window[STILL.flagKey] = new URLSearchParams(location.search).has(STILL.param);
    document.documentElement.classList.toggle(STILL.htmlClass, window[STILL.flagKey]);

    this.os = startOS();
    this.components = [
      new Platforms(),
      new Dialogs(),
      new AIStatus(),
      new Welcome(this.os),
      new YourData(this.os),
      new Handoffs(this.os),
    ];
  }

  mount() {
    document.documentElement.style.setProperty('--measure', MOTION.measure);
    this.components.forEach((component) => component.mount());
  }

  destroy() {
    document.removeEventListener('DOMContentLoaded', this.onReady);
    this.components.forEach((component) => component.destroy?.());
  }

  static boot() {
    const hub = new Hub();
    if (document.readyState === 'loading') {
      hub.onReady = () => hub.mount();
      document.addEventListener('DOMContentLoaded', hub.onReady, { once: true });
    } else {
      hub.mount();
    }
    return hub;
  }
}
