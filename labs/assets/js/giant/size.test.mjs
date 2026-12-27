// Feed a display's frame times to the same decision the globe uses.
import assert from 'node:assert/strict';
import { easing, SLOW } from './size.js';

function run(time, blocked = () => false) {
  const size = easing({ probe: true }), changes = [0];
  let at = 0;
  for (let i = 0; i < 600; i++) {
    at = size(time(i, at), blocked(i));
    if (changes.at(-1) !== at) changes.push(at);
  }
  return changes;
}
for (const ms of [8, 16.7, 33.3]) assert.deepEqual(run(() => ms), [0], ms + ' ms');
assert.deepEqual(run(i => i === 9 ? 5000 : i === 80 ? 3600000 : 16.7), [0], 'sleep');
assert.deepEqual(run(i => i % 5 ? 16.7 : 130), [0], 'hitches');
assert.deepEqual(run(i => SLOW + (i % 2 ? 1 : -1)), [0], 'near the limit');
assert.deepEqual(run((i, r) => [70, 46, 32][r]), [0, 1, 2], 'fewer pixels help twice');
assert.deepEqual(run((i, r) => [48, 30, 30][r]), [0, 1], 'one step is enough');
assert.deepEqual(run(() => 52), [0, 1, 0], 'a slower processor gains nothing');
assert.deepEqual(run((i, r) => [72, 50, 49][r]), [0, 1, 2, 1], 'keep the useful step');
assert.deepEqual(run(i => i < 200 ? 120 : 16, i => i < 200), [0], 'building the world');
const frame = easing({ probe: true });
for (let i = 0; i < 200; i++) assert.equal(frame(90, true), 0, 'finger down');
for (let i = 0; i < 20; i++) frame(60);
assert.equal(frame(30), 1, 'released');
console.log('Globe timing passed for fast, slow, capped and sleeping screens, hitches, loading and touch.');
