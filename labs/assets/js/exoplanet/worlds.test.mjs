import assert from 'node:assert/strict';
import { worldsLink } from './worlds.js';

assert.equal(worldsLink(), 'exomania-worlds.html');
assert.equal(worldsLink(''), 'exomania-worlds.html');
for (const name of ['TRAPPIST-1 e', 'ZTF J1828+2308 b', "Teegarden's Star b"]) {
  const link = worldsLink(name);
  assert.equal(new URL(link, 'https://luisblanco.dev/labs/').searchParams.get('p'), name);
  assert(!link.includes(' '));
}
console.log('Worlds links keep the catalogue name and open without a selection.');
