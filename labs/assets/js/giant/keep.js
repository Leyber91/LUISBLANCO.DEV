// What brings a visitor back: the worlds in their log, and the worlds crossing their stars at this minute. It loads after
// the first planet is on screen. The log is the one the survey and the sky of clocks keep (exoplanet/record.js); the times
// come from the sky's own clocks and its own rules (exoplanet/overdue). Nothing here keeps a copy of either.
import { LabsOS } from '../os/index.js';
import * as R from '../exoplanet/record.js';
import { planetsOf, durDays, DATA_URLS } from '../exoplanet/overdue/data.js';
import { crossings, span, shownMs, WATCH } from '../exoplanet/overdue/tonight.js';
import { jdOfMs, msOfJd } from '../exoplanet/overdue/time.js';

// ---- the clocks -------------------------------------------------------------------------------------------------------
let clocks = null;
/** The clock of every world known to cross its star. A failed load is asked for again the next time. */
export const loadClocks = () => (clocks ||= fetch(DATA_URLS.clocks).then(r => { if (!r.ok) throw new Error(`http ${r.status}`); return r.json(); }).then(planetsOf).catch(e => { clocks = null; throw e; }));

const sure = row => row.lamp >= WATCH.minLamp && !row.contested;      // the sky's own bar for a crossing worth pointing a telescope at
/** The crossings going on at `ms`, the nearest worlds first. A world whose clock is too worn to say is left out. */
export function crossingNow(cat, ms) {
  const jd = jdOfMs(ms), out = [];
  for (const p of cat.planets) { const d = durDays(p); if (p.clock && d) out.push(...crossings([p], cat.standards, jd - d / 2, d * 24).filter(sure).slice(0, 1)); }
  return out.sort((a, b) => (a.planet.dist ?? 1e9) - (b.planet.dist ?? 1e9));
}
/** The crossing going on, or the next one to begin. null: the archive has no clock for this world. */
export function nextCrossing(cat, name, ms) {
  const p = cat.byName.get(name), d = p && durDays(p); if (!p || !p.clock || !d) return null;
  const jd = jdOfMs(ms); return crossings([p], cat.standards, jd - d / 2, (p.clock.P * 1.01 + d) * 24)[0] || null;
}
const clock = (ms, windowS, zone) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(shownMs(ms, Math.max(60, windowS)).ms);
const date = (ms, zone, year) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: zone }).format(ms);
/** What the page says of it, in the visitor's own time. { text, live } */
export function crossingWords(row, ms, zone) {
  if (!row) return { text: 'No crossing of its star is on record.', live: false };
  if (!sure(row)) return { text: 'Its clock is too uncertain to say when it next crosses its star.', live: false };
  const half = durDays(row.planet) / 2, from = msOfJd(row.mid - half), to = msOfJd(row.mid + half), give = `give or take ${span(row.windowS)}`;
  if (from <= ms) return { text: `Crossing its star now, until ${clock(to, row.windowS, zone)}, ${give}.`, live: true };
  return { text: `Crosses its star next on ${date(from, zone, from - ms > 300 * 864e5)} at ${clock(from, row.windowS, zone)}, ${give}.`, live: false };
}
export const countWords = (n, shown) => (n === 0 ? 'No known world is crossing its star at this minute.' : n === 1 ? 'At least one known world is crossing its star at this minute.' : `At least ${n} known worlds are crossing their stars at this minute.${shown < n ? ' These are the nearest.' : ''}`);

// ---- the log ----------------------------------------------------------------------------------------------------------
let os = null;
/** The names in the visitor's log that `known` has, newest first. ui: false: this page has no room for the sharing question, and unanswered nothing is sent. */
export async function log(known) {
  os ||= await LabsOS.init({ lab: 'exomania', ui: false });
  return R.view((await R.read(os)).record, known).record.log.saved.map(e => e.name);
}
/** Puts a world in the log or takes it out. { names, text }: the log as the store then has it, and what happened. */
export async function toggle(name, add, known, t = Date.now()) {
  os ||= await LabsOS.init({ lab: 'exomania', ui: false });
  const w = await R.update(os, r => (add ? R.save(r, { name, t, view: 'orbit' }, known) : R.unsave(r, name)));
  return { names: R.view(w.record, known).record.log.saved.map(e => e.name), text: R.toggleWords(name, add, w), ok: w.ok };
}
