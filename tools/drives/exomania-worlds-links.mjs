// Take each planet through both doors, first from a sent link, then from a different planet by search.
export default async function links(p, { base }) {
  const click = async selector => {
    const [x, y] = await p.ev(`(() => {
      const el = document.querySelector('${selector}');
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    })()`);
    await p.click(x, y);
  };
  const names = ['TRAPPIST-1 e', 'HD 189733 b', 'ZTF J1828+2308 b'];
  for (const survey of [true, false]) {
    const room = survey ? 'exomania-survey' : 'exomania', param = survey ? 'p' : 'planet';
    const title = `document.querySelector('#${survey ? 'ret-name' : 'c-name'}')?.textContent`;
    const address = `new URLSearchParams(location.search).get('${param}')`;
    const go = async query => {
      await p.go(`${base}/labs/${room}.html?still&${query}`);
      if (!await p.until(survey ? "document.querySelector('#veil.gone')" : "document.body.dataset.state === 'ready'", 30000)) throw Error(room + ' did not load');
      await p.ev('[...document.querySelectorAll("button")].find(b => /no thanks/i.test(b.textContent))?.click()');
    };
    const visit = async (name, via) => {
      const label = `${room}, ${via}, ${name}`, expected = JSON.stringify(name);
      const selected = `${title} === ${expected} && ${address} === ${expected}`;
      p.check(label, await p.until(selected), await p.ev(address));
      const link = await p.ev("document.querySelector('#to-worlds').getAttribute('href')");
      if (link !== 'exomania-worlds.html?p=' + encodeURIComponent(name)) throw Error(label + ' links to ' + link);
      await click('#to-worlds');
      if (!await p.until("!!window.lab?.w", 60000)) throw Error('Worlds did not open for ' + label);
      const shown = await p.ev("document.querySelector('#name').textContent");
      p.check('Worlds shows ' + name, shown === name, shown);
      if (shown !== name) throw Error(await p.ev("document.querySelector('.giant-line').textContent") || label);
      await p.ev('history.back()');
      p.check('Back returns to ' + label, await p.until(selected, 30000));
    };
    if (survey) {
      await go('p=TOI-6981%20b');
      await visit('TOI-6981 b', 'weekly roster');
    }
    for (const name of names) {
      await go(param + '=' + encodeURIComponent(name));
      await visit(name, 'sent link');
      await go(param + '=WASP-12%20b');
      // During the fade the next row of controls covers the first result on a phone.
      if (survey && !await p.until("getComputedStyle(document.querySelector('#find')).opacity === '1'")) throw Error('The finder did not appear');
      await click(survey ? '#q' : '#pick');
      for (const ch of name) await p.key(ch, { text: ch });
      if (survey && name === names[0]) await click('#q-results li[data-i]');
      else await p.key('Enter');
      await visit(name, 'search');
    }
    if (survey) {
      await go('tour=earthlike');
      const first = await p.ev(title);
      await p.key('ArrowRight');
      if (!await p.until(`${title} !== ${JSON.stringify(first)}`)) throw Error('The tour did not advance');
      await visit(await p.ev(title), 'next tour stop');
    }
  }
}
