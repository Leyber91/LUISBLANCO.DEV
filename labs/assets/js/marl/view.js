// Where the visitor stands. The camera looks level and the picture is shifted, so the horizon is a choice, upright things
// stay upright, and the reflection is the same animal with y turned over.
const mix = (a, b, t) => a + (b - a) * t;
export function view(asp) {
  const p = Math.min(1, Math.max(0, (1.15 - asp) / 0.65));                 // 0 on a wide window, 1 on a phone held up
  const t = mix(0.268, 0.72, p), h = mix(1.42, 1.90, p), shift = mix(0.16, 0.22, p);
  const ground = y => h / ((shift - y) * t);                                // distance of the ground at a height of the picture, -1 to 1
  const near = ground(-1), far = ground(-0.36);
  const pool = { x: 0, z: -(near + far) / 2, rx: mix(4.6, 2.6, p), rz: (far - near) / 2 * 1.02 };
  return { asp, t, h, shift, near, far, pool, goal: -(far + mix(3.1, 6.6, p)), start: -(far + mix(8.4, 11.4, p)), x: mix(0.75, 0.30, p), yaw: mix(-0.78, -0.38, p), stance: mix(1, 0.72, p) };
}
/** World to clip, column order. n and f are the depth range. */
export function clip(c, n = 0.5, f = 60, x = 0) {
  const a = 1 / (c.asp * c.t), b = 1 / c.t, k = (f + n) / (f - n), q = 2 * f * n / (f - n);
  return [a, 0, 0, 0, 0, b, 0, 0, 0, -c.shift, -k, -1, -a * x, -b * c.h, -q, 0].map((v, i) => i === 10 ? -k : v);
}
/** A point of the window (0 to 1, y down) to the ground, or null above the horizon. */
export function ground(c, x, y) {
  const Y = 1 - 2 * y; if (Y > c.shift - 0.03) return null;
  const d = c.h / ((c.shift - Y) * c.t); return [(x * 2 - 1) * c.asp * c.t * d, -d];
}
