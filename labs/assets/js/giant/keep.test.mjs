// node labs/assets/js/giant/keep.test.mjs : a sent link opens the same view, and what is said of a crossing is what the clock says
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packed, unpacked, linkTo, starFrom, NEAR, FAR, HIGH } from './view.js';
import { shape, wrapped } from '../kit/share.js';
import { crossingNow, nextCrossing, crossingWords, countWords } from './keep.js';
import { planetsOf, durDays } from '../exoplanet/overdue/data.js';
import { toEarthUtc, jdOfMs, msOfJd } from '../exoplanet/overdue/time.js';
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };
const near = (a, b, e) => assert(Math.abs(a - b) <= e, `${a} is not ${b} within ${e}`), DEG = Math.PI / 180;

test('a view comes back from its link within half a degree and half a hundredth', () => {
  for (let i = 0; i < 4000; i++) {
    const v = { yaw: (i * 0.37) - 700, pitch: Math.sin(i) * HIGH, r: NEAR + (i % 100) / 99 * (FAR - NEAR), spin: i * 1.7 - 900 }, b = unpacked(packed(v));
    assert(b, `refused its own link: ${packed(v)}`); near(Math.cos(b.yaw - v.yaw), 1, 4e-5); near(Math.cos(b.spin - v.spin), 1, 4e-5); near(b.pitch, v.pitch, 0.5001 * DEG); near(b.r, v.r, 0.00501);
  }
});
test('a link that is not a view is refused', () => { for (const t of [null, '', 'x', '1,2,3', '1,2,1.0,4,5', '360,0,1.0,0', '10,78,1.0,0', '10,-78,1.0,0', '10,0,0.34,0', '10,0,2.61,0', '10,0,1.0,360', '10,0,NaN,0', '10,0,1e1,0', ' 10,0,1.0,0', '10,0,1.0,0\n', '-10,0,1.0,0']) assert.equal(unpacked(t), null, JSON.stringify(t)); });
test('and one at each edge is taken', () => { for (const t of ['0,0,1.0,0', '359,77,0.35,359', '10,-77,2.60,0', '10,0,2.6,0']) assert(unpacked(t), t); });
test('the star stands where the eye finds it: behind it, to its right, ahead of it, and always at the same distance', () => {
  const is = (v, w) => v.forEach((x, i) => near(x, w[i], 1e-9)); is(starFrom({ yaw: 0, pitch: 0 }), [0, 0, 1]); is(starFrom({ yaw: Math.PI / 2, pitch: 0.4 }), [1, 0, 0]); is(starFrom({ yaw: Math.PI, pitch: 0 }), [0, 0, -1]); is(starFrom({ yaw: 0, pitch: Math.PI / 2 }), [0, -1, 0]);
  for (let i = 0; i < 50; i++) near(Math.hypot(...starFrom({ yaw: i, pitch: i / 40 })), 1, 1e-9);
});
test('the link names the world and carries nothing else of the address', () => {
  const u = new URL(linkTo('https://luisblanco.dev/labs/exomania-worlds.html?p=x&os-fixture=y#z', 'GJ 1214 b', { yaw: 1, pitch: 0, r: 1.2, spin: 2 }));
  assert.equal(u.pathname, '/labs/exomania-worlds.html'); assert.equal(u.hash, ''); assert.deepEqual([...u.searchParams.keys()], ['p', 'at']); assert.equal(u.searchParams.get('p'), 'GJ 1214 b'); assert.equal(u.searchParams.get('at'), '57,0,1.20,115');
});
test('a picture has even sides and a short side of 1080 at most', () => { assert.deepEqual(shape(390, 844), [888, 1920]); assert.deepEqual(shape(1080, 1080), [1080, 1080]); for (let w = 300; w < 3000; w += 37) for (let h = 300; h < 2000; h += 41) { const [a, b] = shape(w, h); assert(a % 2 === 0 && b % 2 === 0 && Math.min(a, b) <= 1080 && Math.max(a, b) <= 1920); near(a / b, w / h, 0.01 * w / h); } });
test('words are broken where they stop fitting, and none is lost', () => {
  const m = s => s.length, t = 'An invented map, with heights drawn taller than real ones.';
  assert.deepEqual(wrapped('aa bb cc', 5, m), ['aa bb', 'cc']); assert.deepEqual(wrapped('aa bb cc', 4, m), ['aa', 'bb', 'cc']); assert.deepEqual(wrapped('aaaaaaa b', 3, m), ['aaaaaaa', 'b']); assert.deepEqual(wrapped('', 3, m), []);
  for (let w = 10; w < 70; w++) { const l = wrapped(t, w, m); assert.equal(l.join(' '), t); assert(l.every(x => x.length <= w)); }
});

// ---- a clock made by hand: a transit of 2.4 h every 10 days, in a standard that needs no correction worth a minute ----
const cat = planetsOf(JSON.parse(readFileSync(new URL('../../data/exomania/ephemerides.json', import.meta.url), 'utf8')));
const T0 = 2461400, std = cat.standards.indexOf('BJD-TDB'); assert(std >= 0, 'the standard is in the file');
const made = (name, c = {}, p = {}) => ({ name, ra: 100, dec: 20, dist: 10, durH: 2.4, ...p, clock: { t0: T0, sT: 0.001, P: 10, sP: 1e-7, std, agree: 0, others: 0, ...c } });
const one = (...planets) => ({ standards: cat.standards, planets, byName: new Map(planets.map(p => [p.name, p])) });
const mid = msOfJd(toEarthUtc(T0 + 50, 'BJD-TDB', 100, 20).jdUtc), MIN = 60000, H = 60 * MIN;

test('a world is crossing from half a transit before its middle to half a transit after, and not a minute longer', () => { const c = one(made('a')); for (const [dt, n] of [[-73, 0], [-71, 1], [0, 1], [71, 1], [73, 0]]) assert.equal(crossingNow(c, mid + dt * MIN).length, n, `${dt} min`); });
test('a worn clock and a disputed one are left out, one just good enough is kept', () => {
  assert.equal(crossingNow(one(made('a', { sT: 0.1 / 2.9 })), mid).length, 0); assert.equal(crossingNow(one(made('a', { sT: 0.1 / 3.2 })), mid).length, 1);
  assert.equal(crossingNow(one(made('a', { agree: 1, others: 3 })), mid).length, 0); assert.equal(crossingNow(one(made('a', { agree: 2, others: 4 })), mid).length, 1);
});
test('the nearest world comes first, and one with no distance last', () => assert.deepEqual(crossingNow(one(made('far', {}, { dist: 90 }), made('none', {}, { dist: null }), made('close', {}, { dist: 3 })), mid).map(r => r.planet.name), ['close', 'far', 'none']));
test('a world with no transit length has no crossing', () => { const c = one(made('a', {}, { durH: null })); assert.equal(crossingNow(c, mid).length, 0); assert.equal(nextCrossing(c, 'a', mid), null); assert.equal(nextCrossing(c, 'b', mid), null); });
test('the next crossing is the one going on, then the one after', () => {
  const c = one(made('a')), at = dt => (msOfJd(nextCrossing(c, 'a', mid + dt).mid) - mid) / 864e5;
  near(at(0), 0, 0.01); near(at(71 * MIN), 0, 0.01); near(at(73 * MIN), 10, 0.01); near(at(-73 * MIN), 0, 0.01); near(at(9 * 864e5), 10, 0.01);
});
test('the words give the hour the transit ends, or the day and hour it begins, in the zone asked for', () => {
  const c = one(made('a')), hm = (ms, z) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: z }).format(Math.round(ms / MIN) * MIN);
  for (const z of ['UTC', 'Europe/Madrid', 'Asia/Tokyo']) {
    const now = crossingWords(nextCrossing(c, 'a', mid), mid, z), then = crossingWords(nextCrossing(c, 'a', mid + 2 * H), mid + 2 * H, z);
    assert(now.live && now.text.startsWith(`Crossing its star now, until ${hm(mid + 72 * MIN, z)}, give or take `), now.text);
    const next = msOfJd(nextCrossing(c, 'a', mid + 2 * H).mid) - 72 * MIN, day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: z }).format(next);
    assert(!then.live && then.text.startsWith(`Crosses its star next on ${day} at ${hm(next, z)}, give or take `), then.text);
  }
});
test('no clock and a worn clock are said, and neither is live', () => { const w = crossingWords(null, mid); assert(/on record/.test(w.text) && !w.live); const c = one(made('a', { sT: 0.09 })), v = crossingWords(nextCrossing(c, 'a', mid), mid); assert(/too uncertain/.test(v.text) && !v.live); });
test('the count agrees with its verb', () => { assert.match(countWords(0, 0), /^No known world is /); assert.match(countWords(1, 1), /^At least one known world is /); assert.match(countWords(9, 9), /^At least 9 known worlds are .*minute\.$/); assert.match(countWords(99, 16), /^At least 99 known worlds are .*nearest\.$/); });
test('on the real clocks, at every hour of a day, some worlds are crossing and each is within its own transit', () => {
  const day = Date.UTC(2026, 11, 24), n = [];
  for (let h = 0; h < 24; h += 3) { const ms = day + h * H, r = crossingNow(cat, ms); n.push(r.length); for (const x of r) assert(Math.abs(x.mid - jdOfMs(ms)) <= durDays(x.planet) / 2 + 1e-9, x.planet.name); assert.equal(new Set(r.map(x => x.planet.name)).size, r.length); }
  console.log('   crossing at each third hour of 24 Dec 2026:', n.join(' ')); assert(Math.min(...n) > 5);
});
console.log(`${ok} pass`);
