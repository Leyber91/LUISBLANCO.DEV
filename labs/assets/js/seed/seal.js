// The seal: a seed's own mark, and the instrument that plays it. Nine petals are nine genes, as long as the gene is large.
// The rim is the tune, sixteen steps at a time, each step standing as high as its note; the bright step is the one you hear.
// The heart is a cut through the world: the same folding rule, read on a small flat disc.
import { GENES } from './genome.js';
import { field } from './field.js';
import { score } from './music.js';

export const PETALS = [['s', 'push'], ['ax', 'tilt'], ['ay', 'swing'], ['az', 'roll'], ['cy', 'height'], ['jx', 'shift'], ['w', 'threads'], ['film', 'colour'], ['hue', 'cold light']];
const TAU = Math.PI * 2, share = (g, k) => (g[k] - GENES[k][0]) / (GENES[k][1] - GENES[k][0]);
const IN = 0.30, OUT = 0.74, RIM = 0.84;
const angle = i => -Math.PI / 2 + i * TAU / PETALS.length;

/** The cut: distances on a disc, drawn as rings of equal distance, small enough to make again while a petal is pulled. */
export function cut(g, n = 64) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), f = field(g);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, r = Math.hypot(u, v), d = f(u * 0.95, v * 0.95, 0.21), k = 4 * (j * n + i);
    const line = Math.pow(0.5 + 0.5 * Math.cos(Math.log(d + 2e-4) * 5), 3), near = Math.exp(-d * 60), a = Math.max(0, Math.min(1, (1 - r) * n / 3));
    const w = Math.min(1, near * 0.95 + line * 0.35);
    im.data[k] = 120 + 135 * near; im.data[k + 1] = 145 + 80 * near; im.data[k + 2] = 200 - 40 * near; im.data[k + 3] = 255 * w * a;
  }
  x.putImageData(im, 0, 0); return c;
}

/** Draws one seal around 0,0 with radius R. o: {heart, step, open 0..1, hot: petal index or -1, beat} */
export function seal(x, g, R, o = {}) {
  const { heart, step = -1, open = 1, hot = -1, beat = 0 } = o, N = PETALS.length, half = TAU / N / 2;
  x.save(); x.lineJoin = 'round';
  if (heart) { x.globalAlpha = 0.9; const h = R * IN * 0.94; x.imageSmoothingEnabled = true; x.drawImage(heart, -h, -h, 2 * h, 2 * h); x.globalAlpha = 1; }
  for (let i = 0; i < N; i++) {
    const v = share(g, PETALS[i][0]), a = angle(i), r0 = R * IN, r1 = R * (IN + 0.05 + (OUT - IN - 0.05) * v), w = half * (0.86 - 0.22 * v), mid = r0 + (r1 - r0) * 0.55;
    const at = (r, b) => [Math.cos(a + b) * r, Math.sin(a + b) * r];
    x.beginPath(); x.moveTo(...at(r0, -half * 0.35));
    x.bezierCurveTo(...at(mid, -w * 1.25), ...at(r1 * 0.96, -w * 0.5), ...at(r1, 0)); x.bezierCurveTo(...at(r1 * 0.96, w * 0.5), ...at(mid, w * 1.25), ...at(r0, half * 0.35)); x.closePath();
    const c = x.createRadialGradient(0, 0, r0, 0, 0, r1), on = hot === i;
    c.addColorStop(0, 'rgba(159,179,214,.05)'); c.addColorStop(1, on ? 'rgba(240,198,116,.55)' : 'rgba(170,192,232,.34)');
    x.fillStyle = c; x.fill(); x.strokeStyle = on ? '#F0C674' : 'rgba(234,240,251,.85)'; x.lineWidth = Math.max(0.8, R * 0.007); x.stroke();
    if (open > 0.5) {                                                                                       // the vein and the bud a finger takes hold of
      x.globalAlpha = (open - 0.5) * 2; x.beginPath(); x.moveTo(...at(r0 * 1.06, 0)); x.lineTo(...at(r1 * 0.93, 0)); x.lineWidth = Math.max(0.6, R * 0.004); x.stroke();
      x.beginPath(); x.arc(...at(r1, 0), Math.max(3.5, R * 0.026), 0, TAU); x.fillStyle = on ? '#F0C674' : '#EAF0FB'; x.fill(); x.globalAlpha = 1;
    }
  }
  const s = score(g), base = step >= 0 ? step - (step & 15) : 0;
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + i * TAU / 16, d = s.degree(base + i), h = R * (0.018 + 0.012 * Math.max(0, d + 4)), on = step >= 0 && (step & 15) === i;
    x.beginPath(); x.moveTo(Math.cos(a) * R * RIM, Math.sin(a) * R * RIM); x.lineTo(Math.cos(a) * (R * RIM + h), Math.sin(a) * (R * RIM + h));
    x.lineCap = 'round'; x.lineWidth = Math.max(1.1, R * (on ? 0.022 : 0.011)); x.strokeStyle = on ? '#F0C674' : 'rgba(197,204,216,.72)'; x.stroke();
  }
  x.beginPath(); x.arc(0, 0, R * (IN - 0.005 + 0.012 * beat), 0, TAU); x.lineWidth = Math.max(0.8, R * 0.006); x.strokeStyle = `rgba(${beat > 0.1 ? '240,198,116' : '234,240,251'},${0.55 + 0.4 * beat})`; x.stroke();
  x.restore();
}
/** Which petal lies under a point given from the middle, and the gene's value there. */
export function touch(dx, dy, R) {
  const r = Math.hypot(dx, dy) / R; if (r < IN * 0.8 || r > 1.05) return null;
  const N = PETALS.length, i = ((Math.round((Math.atan2(dy, dx) + Math.PI / 2) / (TAU / N)) % N) + N) % N;
  return { i, v: valueAt(i, dx, dy, R) };
}
export function valueAt(i, dx, dy, R) {
  const [a, b] = GENES[PETALS[i][0]], along = (dx * Math.cos(angle(i)) + dy * Math.sin(angle(i))) / R;
  return a + (b - a) * Math.max(0, Math.min(1, (along - IN - 0.05) / (OUT - IN - 0.05)));
}
export const labelAt = (i, R) => [Math.cos(angle(i)) * R * 1.13, Math.sin(angle(i)) * R * 1.1];
