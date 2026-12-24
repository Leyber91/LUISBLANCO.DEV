/* Native dialogs own Escape, focus containment and return to the opener.
   Welcome remains the sole owner of its slot and its visibility. */

import { SOCIALS } from '../../config/site.config.js';
import { SEL } from '../constants.js';
import { $ } from '../dom.js';

export class Dialogs {
  mount() {
    this.events = new AbortController();
    this.dialogs = [];

    this._bind($(SEL.aboutOpen), $(SEL.aboutDialog));

    const opener = $(SEL.welcomeOpen);
    const dialog = $(SEL.welcomeDialog);
    const slot = $(SEL.osWelcome);

    if (opener && dialog && slot) {
      this._bind(opener, dialog);
      const sync = () => {
        opener.hidden = slot.hidden;
        if (slot.hidden && dialog.open) dialog.close();
      };
      this.observer = new MutationObserver(sync);
      this.observer.observe(slot, { attributes: true, attributeFilter: ['hidden'] });
      sync();
    }

    const socials = $(SEL.socials);
    if (socials) {
      socials.replaceChildren(...SOCIALS.map((social) => {
        const a = document.createElement('a');
        a.href = social.href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = social.label;
        return a;
      }));
    }

    // YourData handles arriving at this address and links to it.
    // A later address-bar change has no click for that component to receive.
    window.addEventListener('hashchange', () => {
      const data = $(SEL.osData);
      if (location.hash === '#your-data' && data && !data.hidden) data.click();
    }, { signal: this.events.signal });
  }

  _bind(opener, dialog) {
    if (!opener || !dialog) return;
    this.dialogs.push(dialog);

    const options = { signal: this.events.signal };
    opener.addEventListener('click', () => {
      if (!dialog.open) dialog.showModal();
    }, options);

    $(SEL.dialogClose, dialog)?.addEventListener('click', () => dialog.close(), options);

    const outside = (event) => {
      const box = dialog.getBoundingClientRect();
      return event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom;
    };

    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (event) => {
      pressedOutside = event.target === dialog && outside(event);
    }, options);
    dialog.addEventListener('pointercancel', () => { pressedOutside = false; }, options);
    dialog.addEventListener('click', (event) => {
      if (pressedOutside && event.target === dialog && outside(event)) dialog.close();
      pressedOutside = false;
    }, options);
    dialog.addEventListener('close', () => { pressedOutside = false; }, options);
  }

  destroy() {
    this.observer?.disconnect();
    this.events?.abort();
    this.dialogs?.forEach((dialog) => {
      if (dialog.open) dialog.close();
    });
  }
}
