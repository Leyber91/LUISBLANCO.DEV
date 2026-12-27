import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadCatalogue } from '../exoplanet/catalog.js';
import { DATA } from '../exoplanet/config.js';
import { giantOf } from './giant.js';
import { rockOf } from './rock.js';

const read = path => readFileSync(new URL('../../../' + path, import.meta.url));
globalThis.fetch = async path => new Response(read(path));
const { list, roster } = await loadCatalogue();
const { added } = await roster;
const names = new Set(list.filter(p => p.source === 'snapshot').map(p => p.name));
for (const row of JSON.parse(read(DATA.roster))) if (Number.isFinite(row.pl_rade)) names.add(row.pl_name);
assert.equal(list.length, names.size);
for (const p of list) {
  assert(names.delete(p.name), p.name);
  const world = giantOf(p) || rockOf(p);
  assert.equal(world?.name, p.name);
  assert(Number.isFinite(world.exposure), p.name);
}
console.log(`Worlds can draw all ${list.length} planets, including ${added.length} weekly additions.`);
