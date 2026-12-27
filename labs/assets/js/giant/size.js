/** How finely the window is drawn, from the first choice down, as a share of the width. The steps through the cloud stay: with fewer the ship sees less far, and the clouds at the horizon were gone. */
export const FINE = [1, 0.78, 0.6, 0.46], SLOW = 36;      // milliseconds a frame: slower than this looks like stutter; a phone saving its battery gives 33

// Only the globe can try a smaller picture and compare it with the last one.
// The dive keeps its original estimate by pixel count and all its cloud samples.
export const GLOBE = [1, 0.82, 0.68];
export function easing({ probe = false } = {}) {
  let rung = 0, seen = [], took = 0, previous = 0, settled = false;
  return (ms, blocked = false) => {
    if (settled) return rung;
    if (blocked) { seen = []; took = 0; return rung; }
    seen.push(ms); took += ms;
    if (seen.length < 20 && (took < 1500 || seen.length < 4)) return rung;
    let mid = seen.sort((a, b) => a - b)[seen.length >> 1]; seen = []; took = 0;
    if (probe) {
      // If the smaller picture saved less than a tenth, restore the useful size and stop trying.
      if (previous && mid >= previous * 0.9) { settled = true; return --rung; }
      previous = 0;
      if (mid > SLOW + 2 && rung < GLOBE.length - 1) { previous = mid; rung++; }
    } else {
      while (mid > SLOW && rung < FINE.length - 1) { mid *= (FINE[rung + 1] / FINE[rung]) ** 2; rung++; }
    }
    return rung;
  };
}
