/* ============================================================
   exoplanet/catalog.js — loads the two archive files and joins
   them into one list of planet records.

   1. The PSCompPars snapshot (config DATA.snapshot): one row per
      confirmed planet, the archive's recommended composite values
      with error bars, provenance flags, discovery facts and the
      stellar parameters. First paint needs only this file.
   2. The weekly roster (labs/exoplanet_data.json, written by the
      site's data workflow): every planet with a radius measured in
      some published solution. It marks which radii are measured,
      and adds planets confirmed after the snapshot, with the few
      fields that file carries.
   ============================================================ */

import { DATA } from './config.js';
import { plural, int } from '../kit/format.js';
import { unesc } from '../kit/dom.js';

const num = (v) => (v === null || v === undefined || v === '' || isNaN(v)) ? null : +v;
const TRUE_MASS = new Set(['Mass', 'Msini', 'Msin(i)/sin(i)']);

/* Archive limit flags. A flagged value is a bound, not a measurement: it moves out of
   the value field into p.lim[key] = { v, dir } (dir 1: upper limit, the true value is
   below v; dir -1: lower limit), and the value field becomes null. So no model on the
   page can read a bound as a measurement; the views label the bound where it is shown,
   and the mass forecaster uses a mass bound as a censoring bound. */
const LIM_KEY = {
  pl_rade: 'R', pl_orbper: 'P', pl_orbsmax: 'a', pl_orbeccen: 'ecc', pl_insol: 'S', pl_eqt: 'Teq',
  pl_imppar: 'b', pl_trandep: 'depth', pl_trandur: 'dur', st_teff: 'Teff', st_rad: 'Rs', st_mass: 'Ms', st_lum: 'logL',
};
export function applyLimits(p, limStr) {
  p.lim = {};
  if (p.Mlim && p.M !== null) { p.lim.M = { v: p.M, dir: p.Mlim > 0 ? 1 : -1 }; p.M = null; }
  for (const pair of String(limStr || '').split(';')) {
    const [col, f] = pair.split(':');
    const k = LIM_KEY[col];
    if (!k || !+f || p[k] === null || p[k] === undefined) continue;
    p.lim[k] = { v: p[k], dir: +f > 0 ? 1 : -1 };
    p[k] = null;
    if (k === 'R') { p.Rerr = p.Rerr1 = p.Rerr2 = null; }
  }
  return p;
}

const ADS = 'https://ui.adsabs.harvard.edu/abs/';
const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu';
function refOf(json, i) {
  const r = i === null || i === undefined ? null : json.refs && json.refs[i];
  if (!r) return null;
  const [label, key] = r;
  // the archive escapes accents in its labels ("Anglada-Escud&eacute;"): the page writes them as letters
  return { label: unesc(label), url: key.startsWith('/') ? ARCHIVE + key : key.startsWith('http') ? key : ADS + key + '/abstract' };
}

function fromSnapshot(json) {
  const I = Object.fromEntries(json.cols.map((c, i) => [c, i]));
  return json.rows.map((r, idx) => {
    const name = r[I.pl_name];
    const host = r[I.host] === 0 ? name.replace(/ \w$/, '') : r[I.host];
    const e1 = num(r[I.pl_radeerr1]), e2 = num(r[I.pl_radeerr2]);
    const p = {
      idx, name, host,
      method: json.methods[r[I.method]] ?? null,
      year: num(r[I.year]),
      facility: json.facilities[r[I.facility]] ?? null,
      dist: num(r[I.sy_dist]), P: num(r[I.pl_orbper]), a: num(r[I.pl_orbsmax]), ecc: num(r[I.pl_orbeccen]),
      R: num(r[I.pl_rade]), Rerr1: e1, Rerr2: e2,
      Rerr: e1 !== null && e2 !== null ? (Math.abs(e1) + Math.abs(e2)) / 2 : (e1 ?? (e2 !== null ? Math.abs(e2) : null)),
      M: num(r[I.pl_bmasse]), Merr1: num(r[I.pl_bmasseerr1]), Merr2: num(r[I.pl_bmasseerr2]),
      Mlim: r[I.pl_bmasselim] || 0, Mprov: json.massprov[r[I.massprov]] ?? null,
      S: num(r[I.pl_insol]), Teq: num(r[I.pl_eqt]), b: num(r[I.pl_imppar]),
      depth: num(r[I.pl_trandep]), dur: num(r[I.pl_trandur]),
      Teff: num(r[I.st_teff]), Rs: num(r[I.st_rad]), Ms: num(r[I.st_mass]), logL: num(r[I.st_lum]),
      ra: num(r[I.ra]), dec: num(r[I.dec]),
      aErr: num(r[I.pl_orbsmaxerr]), TeffErr: num(r[I.st_tefferr]), RsErr: num(r[I.st_raderr]),
      refs: I.ref_r === undefined ? {} : {
        R: refOf(json, r[I.ref_r]), M: refOf(json, r[I.ref_m]), P: refOf(json, r[I.ref_p]),
        star: refOf(json, r[I.ref_star]), disc: refOf(json, r[I.ref_disc]),
      },
      measuredR: null, source: 'snapshot',
    };
    applyLimits(p, I.lim === undefined ? null : r[I.lim]);
    return withRendererFields(p);
  });
}

/* The renderer (data.js) reads the archive's own column names. */
function withRendererFields(p) {
  p.pl_name = p.name;
  p.hostname = p.host;
  p.sy_dist = p.dist;
  p.pl_orbper = p.P;
  p.pl_orbsmax = p.a;
  p.pl_rade = p.R;
  p.pl_masse = p.M !== null && TRUE_MASS.has(p.Mprov) ? p.M : null;   // a mass bound is already out of p.M
  p.pl_eqt = p.Teq;
  p.st_teff = p.Teff;
  p.st_rad = p.Rs;
  p.st_mass = p.Ms;
  return p;
}

function fromRoster(r, idx) {
  return withRendererFields({
    idx, name: r.pl_name, host: r.hostname || r.pl_name.replace(/ \w$/, ''),
    method: null, year: null, facility: null,
    dist: num(r.sy_dist), P: num(r.pl_orbper), a: num(r.pl_orbsmax), ecc: null,
    R: num(r.pl_rade), Rerr1: null, Rerr2: null, Rerr: null,
    M: num(r.pl_masse), Merr1: null, Merr2: null, Mlim: 0, Mprov: num(r.pl_masse) !== null ? 'Mass' : null,
    S: null, Teq: num(r.pl_eqt), b: null, depth: null, dur: null,
    Teff: num(r.st_teff), Rs: null, Ms: null, logL: null, ra: null, dec: null,
    aErr: null, TeffErr: null, RsErr: null, refs: {}, lim: {},
    measuredR: true, source: 'roster',
  });
}

async function fetchJSON(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ': HTTP ' + res.status);
  const reader = res.body && res.body.getReader ? res.body.getReader() : null;
  if (!reader) return res.json();
  const enc = (res.headers.get('content-encoding') || '').toLowerCase();
  const total = (!enc || enc === 'identity') ? (+res.headers.get('content-length') || 0) : 0;
  const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    onProgress && onProgress(got, total);
  }
  const buf = new Uint8Array(got); let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return JSON.parse(new TextDecoder('utf-8').decode(buf));
}

export async function loadSnapshot(onProgress) {
  const json = await fetchJSON(DATA.snapshot, onProgress);
  const list = fromSnapshot(json);
  return { list, meta: json.meta };
}

/* Both rooms can open a snapshot planet while the weekly additions are on their way. */
export async function loadCatalogue(onProgress) {
  const { list, meta } = await loadSnapshot(onProgress);
  provisionalMeasured(list);
  const roster = joinRoster(list).catch(() => {
    console.warn('[exomania] weekly roster unavailable; radius provenance is provisional');
    return null;
  });
  return { list, meta, roster };
}

/* Join the weekly roster. Returns the planets it added (confirmed after the snapshot). */
export async function joinRoster(list) {
  const rows = await fetchJSON(DATA.roster);
  if (!Array.isArray(rows) || !rows.length) throw new Error('roster empty');
  const byName = new Map(list.map((p) => [p.name, p]));
  const names = new Set();
  const added = [];
  for (const r of rows) {
    if (!r || !r.pl_name) continue;
    names.add(r.pl_name);
    if (!byName.has(r.pl_name) && num(r.pl_rade) !== null) {
      const p = fromRoster(r, list.length + added.length);
      added.push(p);
    }
  }
  // measured here means this record's radius is a value; a radius bound is not one
  for (const p of list) p.measuredR = names.has(p.name) && p.R !== null;
  list.push(...added);
  return { added, rosterCount: names.size };
}

/* The title block's count, counted from the list: "6,464 planets, 4,869 with a measured radius" once the roster has
   said which radii are measured (joinRoster above); before that, or if it fails, the planets alone, since which radii
   are measured is then a guess. Tests: tests/counts.test.mjs. */
export function countLine(list, rosterJoined) {
  const planets = plural(list.length, 'planet');
  if (!rosterJoined) return planets;
  const measured = list.filter((p) => p.measuredR === true && Number.isFinite(p.R)).length;   // Number.isFinite takes no string
  return `${planets}, ${int(measured)} with a measured radius`;
}

/* The label the archive gives a value it calculated itself (a radius from a mass, by its mass-radius relation). */
export const CALCULATED = 'Calculated Value';

/* Before the roster arrives (or if it fails): a radius whose source in the snapshot is the archive's own calculation is
   its estimate, and any other radius is a published one. On 2026-11-17 this agreed with the roster on all 6,409 radii of
   the snapshot (the review of ticket 2.19); the method of discovery, the guess before it, called 56 published radii
   estimates (2MASS J02192210-3925225 b, Artigau et al. 2015, among them). A record with no source in the snapshot
   falls back on the method: a transit or a depth. */
export function provisionalMeasured(list) {
  for (const p of list) {
    if (p.measuredR !== null) continue;
    const src = p.refs && p.refs.R && p.refs.R.label;
    p.measuredR = p.R !== null && (src ? src !== CALCULATED : p.method === 'Transit' || p.depth !== null);
  }
}
