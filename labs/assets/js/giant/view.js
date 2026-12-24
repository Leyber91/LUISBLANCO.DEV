// The eye's place in a link: ?at=57,-12,0.80,133 is the turn round the world, the height above its equator, the distance,
// and how far the world itself had spun, in whole degrees and world radii. A link that is not one of these opens the
// world as anybody first sees it.
export const NEAR = 0.35, FAR = 2.6, HIGH = 1.35;         // how close the eye may come, how far it may go, and how high, in radians

const deg = r => Math.round(r * 180 / Math.PI), rad = d => d * Math.PI / 180, turned = d => ((d % 360) + 360) % 360;

export const packed = ({ yaw, pitch, r, spin }) => [turned(deg(yaw)), deg(pitch), r.toFixed(2), turned(deg(spin))].join(',');

export function unpacked(text) {
  const m = /^(\d{1,3}),(-?\d{1,2}),(\d\.\d{1,2}),(\d{1,3})$/.exec(text || ''); if (!m) return null;
  const [yaw, pitch, r, spin] = m.slice(1).map(Number);
  return yaw < 360 && Math.abs(rad(pitch)) <= HIGH && r >= NEAR && r <= FAR && spin < 360 ? { yaw: rad(yaw), pitch: rad(pitch), r, spin: rad(spin) } : null;
}

/** Where the star is for that eye: to its right, above it, behind it. */
export const starFrom = ({ yaw, pitch }) => [Math.sin(yaw), -Math.cos(yaw) * Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];

/** The address that opens this world from here. The weather is drawn afresh, so the clouds are not promised. */
export function linkTo(page, name, view) { const u = new URL(page); u.search = ''; u.hash = ''; u.searchParams.set('p', name); u.searchParams.set('at', packed(view)); return u.href; }
