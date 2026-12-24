/* The catalogue helpers also run in Node. Browser work begins at mount(). */

import { ALL_PROJECTS, PLATFORMS } from '../../config/site.config.js';
import { SEL } from '../constants.js';
import { $ } from '../dom.js';

export function platformFromHash(hash, platforms = PLATFORMS) {
  return platforms.find((platform) => hash === `#${platform.id}`) ?? null;
}

export function initialPlatform(hash, platforms = PLATFORMS) {
  return platformFromHash(hash, platforms) ?? platforms[0];
}

export function roundPicture(id) {
  return `../assets/labs/round/${id}.webp`;
}

export function resolveLabs(platform, projects = ALL_PROJECTS) {
  const byId = new Map(projects.map((project) => [project.id, project]));
  const links = [];
  const missing = new Set();

  for (const entry of platform.labs) {
    const lab = typeof entry === 'string' ? byId.get(entry) : entry;
    const id = typeof entry === 'string' ? entry : entry?.id;

    if (!id || !lab?.title?.trim() || !lab?.href?.trim()) {
      missing.add(id ?? '(missing id)');
      continue;
    }
    links.push({ id, title: lab.title, href: lab.href });
  }

  return { links, missing: [...missing] };
}

export class Platforms {
  mount() {
    this.scene = $(SEL.scene);
    this.tabs = $(SEL.tabs);
    this.panels = $(SEL.panels);
    if (!this.scene || !this.tabs || !this.panels) return;

    this.events = new AbortController();
    this.images = new Map();
    this.warned = new Set();
    this.request = 0;
    this.active = null;
    this.narrow = matchMedia('(max-width: 760px)');

    const first = initialPlatform(location.hash);
    this._picture(first, true);

    this.items = PLATFORMS.map((platform, index) => {
      const tab = this._tab(platform, index);
      const panel = this._panel(platform);
      return { platform, tab, panel };
    });

    this.tabs.replaceChildren(...this.items.map((item) => item.tab));
    this.panels.replaceChildren(...this.items.map((item) => item.panel));
    this._choose(first, false);

    window.addEventListener('hashchange', () => {
      const platform = location.hash ? platformFromHash(location.hash) : PLATFORMS[0];
      if (!platform) return;

      const focused = this.tabs.contains(document.activeElement);
      this._choose(platform, false);
      if (focused) this.active.tab.focus({ preventScroll: true });
    }, { signal: this.events.signal });
  }

  _tab(platform, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `tab-${platform.id}`;
    button.tabIndex = -1;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', 'false');
    button.setAttribute('aria-controls', `panel-${platform.id}`);

    const picture = document.createElement('img');
    picture.alt = '';
    picture.width = 128;
    picture.height = 128;
    picture.decoding = 'async';
    picture.src = roundPicture(platform.id);

    const name = document.createElement('span');
    name.textContent = platform.name;
    button.append(picture, name);

    const options = { signal: this.events.signal };
    const prepare = () => this._picture(platform);
    button.addEventListener('pointerenter', prepare, options);
    button.addEventListener('focus', prepare, options);
    button.addEventListener('click', () => this._choose(platform, true), options);
    button.addEventListener('keydown', (event) => this._key(event, index), options);
    return button;
  }

  _panel(platform) {
    const panel = document.createElement('section');
    panel.className = 'platform-panel';
    panel.id = `panel-${platform.id}`;
    panel.hidden = true;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${platform.id}`);

    const name = document.createElement('h2');
    name.textContent = platform.name;
    const line = document.createElement('p');
    line.textContent = platform.line;
    panel.append(name, line);

    const { links, missing } = resolveLabs(platform);
    for (const id of missing) {
      if (this.warned.has(id)) continue;
      this.warned.add(id);
      console.warn(`Labs hub: missing lab or address for "${id}".`);
    }

    if (links.length) {
      const list = document.createElement('div');
      list.className = 'platform-links';
      for (const lab of links) {
        const a = document.createElement('a');
        a.href = lab.href;
        a.dataset.lab = lab.id;
        a.textContent = lab.title;
        list.append(a);
      }
      panel.append(list);
    } else {
      panel.tabIndex = 0;
    }
    return panel;
  }

  _key(event, index) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const count = this.items.length;
    const step = this.narrow.matches ? 3 : 1;
    let next;
    switch (event.key) {
      case 'ArrowLeft':  next = index - 1; break;
      case 'ArrowRight': next = index + 1; break;
      case 'ArrowUp':    next = index - step; break;
      case 'ArrowDown':  next = index + step; break;
      case 'Home':       next = 0; break;
      case 'End':        next = count - 1; break;
      default: return;
    }

    event.preventDefault();
    const item = this.items[(next + count) % count];
    this._choose(item.platform, true);
    item.tab.focus({ preventScroll: true });
  }

  _choose(platform, writeHash) {
    const item = this.items.find((candidate) => candidate.platform === platform);
    if (!item) return;

    if (this.active !== item) {
      if (this.active) {
        this.active.tab.tabIndex = -1;
        this.active.tab.setAttribute('aria-selected', 'false');
        this.active.panel.hidden = true;
      }
      this.active = item;
      item.tab.tabIndex = 0;
      item.tab.setAttribute('aria-selected', 'true');
      item.panel.hidden = false;
      void this._show(platform);
    } else if (!this.images.has(platform.id)) {
      void this._show(platform);
    }

    if (writeHash && location.hash !== `#${platform.id}`) {
      const url = new URL(location.href);
      url.hash = platform.id;
      history.replaceState(history.state, '', url.href);
    }
  }

  _picture(platform, first = false) {
    let image = this.images.get(platform.id);
    if (image) return image;

    image = new Image();
    image.alt = '';
    image.decoding = 'async';
    if (first) image.setAttribute('fetchpriority', 'high');
    image.style.setProperty('--at', platform.at);
    image.style.setProperty('--phone', platform.phone);
    image.dataset.platform = platform.id;
    image.src = platform.img;
    this.images.set(platform.id, image);
    return image;
  }

  async _show(platform) {
    const request = ++this.request;
    let image = this._picture(platform);

    if (image === this.scene.lastElementChild) return;

    // A previous visit can still be underneath a fade. Keep that layer
    // intact until the new copy is ready to cover it.
    if (image.isConnected) {
      this.images.delete(platform.id);
      image = this._picture(platform);
    }

    try {
      await image.decode();
    } catch {
      if (this.images.get(platform.id) === image) this.images.delete(platform.id);
      if (request !== this.request) return;
      this.scene.replaceChildren();
      console.warn(`Labs hub: could not decode "${platform.img}".`);
      return;
    }

    // A slower request must never paint over a more recent selection.
    if (request !== this.request) return;
    this.scene.append(image);

    // With still or reduced motion there is no animation to wait for.
    const [fade] = image.getAnimations();
    if (fade) {
      try { await fade.finished; }
      catch { /* Motion may have been switched off during the fade. */ }
    }

    if (image.parentNode !== this.scene) return;
    while (image.previousElementSibling) image.previousElementSibling.remove();
  }

  destroy() {
    this.events?.abort();
    this.request++;
    this.images?.clear();
    this.scene?.replaceChildren();
    this.tabs?.replaceChildren();
    this.panels?.replaceChildren();
    this.active = null;
  }
}
