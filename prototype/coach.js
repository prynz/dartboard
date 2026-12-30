// Trainingslogik ohne Oberfläche: Auswertung aller Würfe auf Doubles, Tagesplan, Trainingsablauf.
// Ein Training ist {id, drills, ev}; wie beim Spiel entsteht der Zustand durch Abspielen der Ereignisse.
import { ORDER, checkout, points, isDouble, landing } from './engine.js';

// Wie oft ein Double in üblichen Checkouts vorkommt (0-1)
const USE = { 20: 1, 16: 1, 8: .8, 10: .8, 18: .7, 12: .7, 4: .6, 14: .4, 6: .4, 2: .4, 25: .3, 1: .3 };
export const CHECK = [20, 16, 18, 12, 10, 8];
export const MIN_TRIES = 30; // ab so vielen Würfen auf Doubles gibt es einen persönlichen Plan
export const SURE = 12;      // ab so vielen Würfen gilt die Quote eines Doubles als belastbar
const WINDOW = 60;           // je Double zählen nur die letzten Würfe, damit Fortschritt sichtbar wird

/** Double, auf das bei diesem Rest sinnvollerweise gezielt wird, sonst null. */
const aimed = (rem, lastDart) => rem >= 2 && rem <= 40 && rem % 2 === 0 ? rem / 2 : rem === 50 && lastDart ? 25 : null;

/* ---------- Trainingsablauf ---------- */
const flat = drills => drills.flatMap((d, i) => d.list.map(t => ({ i, t })));

export function state(run) {
  const visits = flat(run.drills), s = { v: 0, darts: [], phase: 'throw', total: visits.length, tries: [], dbl: null,
    res: run.drills.map(d => ({ ...d, darts: 0, hits: 0, done: 0 })) };
  const begin = () => { const { i, t } = visits[s.v]; Object.assign(s, { i, target: t, darts: [], phase: 'throw', event: null, got: 0, rem: run.drills[i].type === 'co' ? t : null }); };
  begin();
  for (const e of run.ev) {
    if (e === 'next') { if (s.phase === 'next') { s.v++; begin(); } continue; }
    if (s.phase !== 'throw') continue;
    const r = s.res[s.i], type = r.type;
    s.darts.push(e); r.darts++;
    let end = s.darts.length === 3;
    if (type === 'score') { const k = e.n === 20 ? e.m : 0; r.hits += k; s.got += k; }
    else if (type === 'co') {
      const a = aimed(s.rem, s.darts.length === 3);
      if (a) s.tries.push({ n: a, d: e });
      const left = s.rem - points(e);
      if (left === 0 && isDouble(e)) { r.hits++; s.got = 1; s.event = 'hit'; s.rem = 0; end = true; }
      else if (left < 2) { s.event = 'bust'; end = true; }
      else s.rem = left;
    } else {
      s.tries.push({ n: s.target, d: e });
      if (e.n === s.target && isDouble(e)) { r.hits++; s.got++; }
    }
    if (end) { r.done++; s.phase = s.v === visits.length - 1 ? 'over' : 'next'; }
  }
  return s;
}

/* ---------- Auswertung ---------- */
/** Würfe auf Doubles aus einem normalen Spiel; nur dort, wo das Ziel eindeutig ist. */
export function gameTries(s, p) {
  const out = [], { mode, start } = s.cfg;
  let clock = 1, leg = '';
  s.log.filter(e => e.p === p).forEach((e, k) => {
    if (mode === 'x01' && s.cfg.out === 'double') {
      let rem = e.bust ? e.left : e.left + e.score, inn = s.cfg.in === 'single' || rem < start;
      e.darts.forEach((d, i) => {
        const a = inn && aimed(rem, i === 2);
        if (a) out.push({ n: a, d });
        if (!inn && isDouble(d)) inn = true;
        if (inn) rem -= points(d);
      });
    } else if (mode === 'bobs') e.darts.forEach(d => out.push({ n: k < 20 ? k + 1 : 25, d }));
    else if (mode === 'clock' && s.cfg.field === 'double') {
      if (leg !== e.set + '-' + e.leg) { leg = e.set + '-' + e.leg; clock = 1; }
      for (const d of e.darts) { out.push({ n: clock, d }); if (d.n === clock && isDouble(d)) clock = clock === 20 ? 25 : clock + 1; }
    }
  });
  return out;
}

const hit = x => x.d.n === x.n && isDouble(x.d);

/** `tries`: alle Würfe {n, d}, älteste zuerst. */
export function analyse(tries) {
  const by = {};
  for (const x of tries) (by[x.n] ??= []).push(x);
  const last = Object.fromEntries(Object.entries(by).map(([n, a]) => [n, a.slice(-WINDOW)]));
  const all = Object.values(last).flat();
  // 10 % als Startannahme, bis genug eigene Würfe da sind
  const avg = (all.filter(hit).length + 2) / (all.length + 20);
  const doubles = Object.entries(last).map(([n, a]) => {
    const h = a.filter(hit).length;
    // Wenige Würfe werden zum eigenen Schnitt gezogen: 0 von 3 ist noch keine Schwäche
    return { n: +n, t: a.length, h, rate: h / a.length, fair: (h + 10 * avg) / (a.length + 10), drift: drift(+n, a) };
  });
  return { total: tries.length, avg, doubles, get: n => doubles.find(d => d.n === n) };
}

/** Wohin gehen die Fehlwürfe? Nur bei klarer Tendenz. */
function drift(n, a) {
  const miss = a.filter(x => !hit(x)); if (miss.length < 8 || n === 25) return null;
  const i = ORDER.indexOf(n), c = { in: 0, out: 0, l: 0, r: 0 }, L = ORDER[(i + 19) % 20], R = ORDER[(i + 1) % 20];
  for (const { d } of miss) d.n === n ? c.in++ : !d.n ? c.out++ : d.n === L ? c.l++ : d.n === R ? c.r++ : 0;
  const [k, v] = Object.entries(c).sort((x, y) => y[1] - x[1])[0];
  return v / miss.length >= .45 ? { k, share: v / miss.length, n: k === 'l' ? L : k === 'r' ? R : n } : null;
}

/** Rangfolge: Abstand zum eigenen Schnitt, gewichtet mit der Bedeutung im Spiel. */
export function ranking(an, recent = []) {
  return Object.keys(USE).map(Number).filter(n => n !== 25).map(n => {
    const d = an.get(n), gap = d ? (an.avg - d.fair) / an.avg : 0;
    return { n, d, score: gap + .5 * USE[n] - (recent.includes(n) ? .35 : 0) };
  }).sort((a, b) => b.score - a.score);
}

const LEN = { 5: .5, 10: 1, 20: 2 };
/** Plan für heute. `last` ist das vorige Training, damit sich die Schwerpunkte abwechseln. */
export function plan(an, minutes = 10, last = null, seed = 1) {
  if (an.total < MIN_TRIES) return [{ type: 'check', list: CHECK.flatMap(n => [n, n]) }];
  const k = LEN[minutes], len = v => Math.max(2, Math.round(v * k));
  const recent = last ? last.drills.filter(d => d.type === 'dbl').map(d => d.n) : [];
  const [a, b] = ranking(an, recent).map(x => x.n);
  const dbl = (n, v) => ({ type: 'dbl', n, list: Array(len(v)).fill(n), goal: Math.max(1, Math.round(len(v) * 3 * (an.get(n)?.fair ?? an.avg) * 1.15)) });
  const co = []; let r = seed % 2147483646 + 1;
  const pool = n => { const o = []; for (let x = 2 * n + 1; x <= 2 * n + 60; x++) if (checkout(x, 3, 'double', n)?.at(-1).n === n) o.push(x); return o; };
  const pools = [pool(a), pool(b)];
  while (co.length < len(6)) { r = r * 48271 % 2147483647; const q = pools[co.length % 2], x = q[r % q.length]; if (!co.includes(x) || co.length >= 20) co.push(x); }
  return [
    { type: 'score', list: Array(len(5)).fill(20), goal: Math.round(len(5) * 3 * .8) },
    dbl(a, 6), dbl(b, 5),
    { type: 'co', n: a, n2: b, list: co, goal: Math.max(1, Math.round(co.length * (1 - (1 - an.avg) ** 2))) },
  ];
}
/** Welches Double soll der Checkout-Vorschlag in dieser Übung ansteuern? */
export const coDouble = (drill, rem) => checkout(rem, 3, 'double', drill.n)?.at(-1).n === drill.n ? drill.n : drill.n2;

/** Persönliche Kosten je Double für die Checkout-Vorschläge im Spiel; leer ohne belastbare Quoten. */
export function costs(an) {
  const sure = an.doubles.filter(d => d.t >= SURE && d.n !== 25);
  if (sure.length < 2) return 0;
  const best = Math.max(...sure.map(d => d.fair));
  return Object.fromEntries(sure.map(d => [d.n, +Math.min(6, 2 * best / d.fair).toFixed(1)]));
}

/* ---------- Trainingstage ---------- */
export const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const shift = (t, k) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return +d; };
/** Tage in Folge; heute darf noch offen sein. */
export function streak(ids, now) {
  const set = new Set(ids.map(dayKey)); let k = set.has(dayKey(now)) ? 0 : -1, n = 0;
  while (set.has(dayKey(shift(now, k)))) { n++; k--; }
  return n;
}
/** Montag bis Sonntag der laufenden Woche. */
export function week(ids, now) {
  const set = new Set(ids.map(dayKey)), mon = -((new Date(now).getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => { const t = shift(now, mon + i); return { t, done: set.has(dayKey(t)), today: dayKey(t) === dayKey(now), future: dayKey(t) > dayKey(now) }; });
}
export const rateOf = run => { const x = state(run).tries; return x.length ? x.filter(hit).length / x.length : 0; };

/** Erfundene Trainings der letzten zwei Wochen zum Ausprobieren, mit Schwäche auf D16 und D12. */
export function sample(now) {
  let q = 11; const rnd = () => (q = q * 48271 % 2147483647) / 2147483647, out = [];
  [13, 12, 10, 9, 7, 6, 4, 3, 2, 1].forEach((ago, k) => {
    const an = analyse(out.flatMap(r => state(r).tries)), id = shift(now, -ago);
    const run = { id, demo: true, drills: plan(an, 10, out.at(-1), id % 99991), ev: [] };
    for (let s = state(run); s.phase !== 'over'; s = state(run)) {
      if (s.phase === 'next') { run.ev.push('next'); continue; }
      const type = run.drills[s.i].type, aim = type === 'score' ? { n: 20, m: 3 } : type === 'co' ? checkout(s.rem, 3 - s.darts.length, 'double', coDouble(run.drills[s.i], s.target))?.[0] ?? { n: 20, m: 1 } : { n: s.target, m: 2 };
      run.ev.push(landing(aim, (aim.m === 2 && [16, 12].includes(aim.n) ? 30 : 17) - k * .5, rnd));
    }
    out.push(run);
  });
  return out;
}
