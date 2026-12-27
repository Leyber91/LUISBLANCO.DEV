// node labs/assets/js/giant/door.test.mjs : what a first visit sees before anything has loaded is what the live page then says
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { DATA } from '../exoplanet/config.js';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { giantOf } from './giant.js';
import { rockOf } from './rock.js';
import { FIRST, START, what, drawn, meter, rooms } from './words.js';
const at = p => new URL(p, import.meta.url), read = p => readFileSync(at(p), 'utf8').replace(/\r\n/g, '\n');
globalThis.fetch = async () => new Response(readFileSync(at('../../data/exomania/pscomppars-snapshot.json')));
const { loadSnapshot, provisionalMeasured } = await import('../exoplanet/catalog.js');
const { list } = await loadSnapshot(); provisionalMeasured(list);
const html = read('../../../exomania-worlds.html'), css = read('../../css/giant.css'), main = read('./main.js'), row = list.find(p => p.name === FIRST), w = giantOf(row) || rockOf(row); w.row = row;
const said = id => html.match(new RegExp(`id="${id}"[^>]*>([^<]*)<`))[1];
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };

test('the words in the page are the words the code writes', () => { if (process.argv[2] === 'say') console.log(JSON.stringify([w.name, what(w), drawn(w), meter(w, w.view.yaw)])); assert.deepEqual(['name', 'what', 'fast', 'meter'].map(said), [w.name, what(w), drawn(w), meter(w, w.view.yaw)]); });
test('the page hides the saved picture for any other world', () => assert(html.includes(`!== '${FIRST.toLowerCase()}'`)));
test('each room opens on the same world', () => { const r = rooms(FIRST); for (const k in r) assert(html.includes(`data-room="${k}" href="${r[k]}"`), k); });
test('the saved picture lies where the live planet is drawn', () => {
  const wide = main.match(/w\.own \? 0\.58 : ([\d.]+)\) \* out, ([\d.]+)\] : \[([\d.]+) \* out, ([\d.]+) \* out\]/).slice(1).map(Number), home = main.match(/wide\(\) \? ([\d.]+) : ([\d.]+)\)/).slice(1).map(Number);
  const put = [...css.matchAll(/50cqw \+ ([\d.]+)cqmin\); top: calc\(50cqh - ([\d.]+)cqmin\); width: ([\d.]+)cqmin/g)].map(m => m.slice(1).map(Number));
  assert.deepEqual(put[0], [wide[0] * 50, wide[1] * 50, 140]); assert.deepEqual(put[1].slice(0, 2), [wide[2] * 50, wide[3] * 50]); assert(Math.abs(put[1][2] - 140 * home[1] / home[0]) < 0.1);
});
test('the saved picture is there and light enough to come first', () => { const f = at('../../img/exomania/first.webp'); assert(existsSync(f), 'not made yet'); assert(statSync(f).size < 260e3, `${statSync(f).size} bytes`); });
test('the first planet can be drawn before the catalogue arrives', () => {
  for (const [k, v] of Object.entries(START)) assert.deepEqual(v, row[k], k);
  assert.deepEqual(rockOf(START), rockOf(row));
});
test('one preload supplies the saved image, including the lighter copy', () => {
  const small = at('../../img/exomania/first-850.webp');
  assert(statSync(small).size < statSync(at('../../img/exomania/first.webp')).size / 2);
  // Run the two inline scripts, including a shared camera and a link to a different world.
  const open = (innerWidth, innerHeight, search = '') => {
    const loads = [], img = {}, document = {
      head: { append(link) { loads.push(link); } }, createElement: () => ({}), querySelector: () => img,
      getElementById: id => loads.find(link => link.id === id) || (id === 'opening' ? null : {}),
    };
    for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      runInNewContext(code, { document, innerWidth, innerHeight, location: { search }, URLSearchParams });
    }
    assert.equal(loads.length, 1);
    const [link] = loads;
    if (link.as === 'image') assert.equal(img.src, link.href);
    else assert(img.hidden && !img.src);
    return link.href;
  };
  assert.equal(open(390, 844), 'assets/img/exomania/first-850.webp');
  assert.equal(open(1280, 800), open(390, 844));
  assert.equal(open(1920, 1080), 'assets/img/exomania/first.webp');
  assert.equal(open(390, 844, '?p=TOI-700%20d'), open(390, 844));
  assert.equal(open(390, 844, '?p=HD%20189733%20b'), DATA.snapshot);
  assert.equal(open(390, 844, '?at=angle'), DATA.snapshot);
  assert.doesNotMatch(html, /<img[^>]+src=/);
});
console.log(`${ok} of 7 pass`);
