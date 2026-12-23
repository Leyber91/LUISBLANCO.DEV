// node labs/assets/js/giant/law.test.mjs
import assert from 'node:assert/strict';
import { DEW, column, cloudBases, innerHeat, poolAngle, nightOf, rockVeil, giantClouds, sendsBack, coolClouds, metalsOf, MELT } from './law.js';
let ok = 0, all = 0; const test = (name, f) => { all++; try { f(); ok++; console.log('ok', name); } catch (e) { console.log('FAIL', name, '\n  ', e.message.split('\n').slice(0, 3).join(' ')); } };
const near = (a, b, d, why = '') => assert(Math.abs(a - b) <= d, `${why} ${a} is not within ${d} of ${b}`), deg = x => x * 180 / Math.PI;

test('no lake of lava under 1,673 K, 52 degrees at 1,891 K, 84 at 2,898 K', () => { assert.equal(poolAngle(MELT), 0); assert.equal(poolAngle(1560), 0); near(deg(poolAngle(1891)), 52, 1); near(deg(poolAngle(2898)), 84, 1); });
test('the night: three quarters of Teq on a mild world, 1,177 K at 2,800 K of starlight, back up for the hottest', () => {
  near(nightOf(1200), 900, 0.01); near(nightOf(2800 / Math.SQRT2), 1177, 2); near(nightOf(5200 / Math.SQRT2), 0.75 * 5200 / Math.SQRT2, 0.01);
  let last = 0; for (let T = 300; T < 4500; T += 10) { const n = nightOf(T); assert(n >= last, String(T)); last = n; }
});
test('the veil: none at 1,900 K of starlight, whole at 2,600 K', () => { assert.equal(rockVeil(1900 / Math.SQRT2), 0); assert.equal(rockVeil(2600 / Math.SQRT2), 1); });
test('silicate cloud starts between 1,250 and 1,450 K; sulphide is gone by 1,600 K', () => { assert.equal(giantClouds(1240).silicate, 0); assert.equal(giantClouds(1460).silicate, 1); assert.equal(giantClouds(1300).sulphide, 1); assert.equal(giantClouds(1610).sulphide, 0); });
test('brightness: measured where measured, else a spread with its middle near 0.104', () => { assert.equal(sendsBack('LTT 9779 b', 0.1), 0.5); near(sendsBack('nobody', 0.5), 0.104, 0.001); assert(sendsBack('nobody', 0.999999) < 0.25); });
test('dew points at 1 bar match the published curves as tabled in the science note', () => { for (const [k, T] of [['ammonia', 142], ['ammoniumSulphide', 204], ['water', 250], ['salt', 801], ['sodiumSulphide', 996], ['manganeseSulphide', 1343], ['silicate', 1698], ['iron', 1838]]) near(DEW[k](1, 0), T, 2, k); });
test('heat from inside: 222 K at 1,000 K, 582 at 1,500, 667 at 1,800', () => { near(innerHeat(1000), 222, 2); near(innerHeat(1500), 582, 3); near(innerHeat(1800), 667, 3); assert.equal(innerHeat(300), 100); });
const at = (air, bar) => air.reduce((a, b) => (Math.abs(Math.log(b.bar / bar)) < Math.abs(Math.log(a.bar / bar)) ? b : a)).T;
test('Jupiter: 171 K at 1 bar by the fit, ammonia cloud near 0.5 bar, water below it', () => {
  near(at(column(110, 24.8, 99), 1), 171, 4); const c = cloudBases(110, 24.8, { metals: 0.5 }); near(c.ammonia, 0.46, 0.15); near(c.ammoniumSulphide, 2.4, 0.6); near(c.water, 6, 1.5); assert(!('iron' in c) && !('silicate' in c));
});
test('as worlds warm, ammonia goes first, then water; silicate shows only on hot ones and is gone by 1,800 K', () => {
  assert(!('ammonia' in cloudBases(150, 25))); assert('water' in cloudBases(150, 25)); assert.deepEqual(cloudBases(250, 25), {}); assert(!('silicate' in cloudBases(900, 25))); assert('silicate' in cloudBases(1400, 25)); assert(!('silicate' in cloudBases(1800, 25)));
});
test('a bright deck of water keeps itself: at 250 K it holds once half the light is sent back', () => assert('water' in cloudBases(250, 25, { albedo: 0.5 })));
test('cool giants, coldest first: ammonia whole at 110 K, water whole and ammonia gone at 200, water broken at 270, nothing at 320', () => {
  const at = T => coolClouds(T, 25, 0.5); assert.equal(at(110).ammonia, 1); assert.equal(at(200).ammonia, 0); assert.equal(at(200).water, 1); assert(at(270).water > 0.2 && at(270).water < 0.9); assert.deepEqual(at(330), { ammonia: 0, ammoniumSulphide: 0, water: 0 });
});
test('no cloud comes back as a giant warms, once it has shown', () => { for (const k of ['ammonia', 'ammoniumSulphide', 'water']) { let last = null; for (let T = 160; T < 400; T += 5) { const c = coolClouds(T, 25)[k]; if (last !== null) assert(c <= last + 1e-9, `${k} ${T}`); last = c; } } });
test('a heavy giant keeps its deep clouds: the sulphide under broken ammonia at 147 K, at nine times the pull of Jupiter', () => { const c = coolClouds(147, 223, 0); assert.equal(c.ammoniumSulphide, 1, JSON.stringify(c)); });
test('heavier elements: Jupiter 0.5, lighter giants more, never past 1.5 nor under 0', () => { assert.equal(metalsOf(1), 0.5); assert(metalsOf(0.1) > 0.9); assert.equal(metalsOf(1e-4), 1.5); assert.equal(metalsOf(50), 0); });
console.log(`${ok} of ${all} pass`); process.exit(ok === all ? 0 : 1);
