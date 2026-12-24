/* Primordial Seed: one number, one world; and a world without an edge that repeats. */
import { genome, NAMES } from '../../../seed/genome.js';
import { field } from '../../../seed/field.js';

export const PROBES = {
  'se-genome': {
    what: 'growing 200 seeds twice each and comparing every gene',
    fails: 'unsupported if a seed gives two different worlds, or if two seeds give the same one',
    async run() {
      const seen = new Set(); let same = true;
      for (let s = 1; s <= 200; s++) { const a = genome(s), b = genome(s); if (NAMES.some((k) => a[k] !== b[k])) same = false; seen.add(NAMES.map((k) => a[k]).join()); }
      return { status: 'pass', verdict: same && seen.size === 200 ? 'supported' : 'unsupported', detail: `200 seeds gave ${seen.size} worlds; the second growth was ${same ? 'identical' : 'different'}` };
    },
  },
  'se-repeats': {
    what: 'measuring the distance to the wall at 60 places and again four half rooms further on',
    fails: 'partial while the space repeats; supported if it stops repeating',
    async run() {
      const g = genome(3), f = field(g); let worst = 0;
      for (let i = 0; i < 60; i++) { const p = [i * 0.07 - 2, i * 0.031, 0.4 - i * 0.05]; worst = Math.max(worst, Math.abs(f(...p) - f(p[0] + 4 * g.cx, p[1], p[2]))); }
      return { status: 'pass', verdict: worst < 1e-6 ? 'partial' : 'supported', detail: `largest difference ${worst.toExponential(1)}: the space has no edge and repeats every ${(4 * g.cx).toFixed(2)} units` };
    },
  },
};
