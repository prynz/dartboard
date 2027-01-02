// Saison-Rangliste ohne Oberfläche. Ein Abend wird aus dem fertigen Turnier berechnet und bleibt, wenn das Turnier weg ist.
// Saison: {id, name, best, nights}; best = so viele Abende zählen höchstens je Spieler (0 = alle).
// Abend: {id, name, res: [{name, place, won, pts, darts, s180, hf}]}; id = Turnier-ID = Zeitpunkt der Auslosung.
import { view } from './cup.js';

const POINTS = [10, 7, 5, 4, 2, 2, 2, 2];
export const pointsFor = place => POINTS[place - 1] ?? 1;
export const key = name => name.trim().toLowerCase();

/** Abschlussplatz je Teilnehmer. K.-o.: Wer in derselben Runde ausscheidet, teilt sich den Platz. */
export function places(cup) {
  const v = view(cup); if (!v.done) return null;
  if (cup.format === 'league') return cup.players.map((_, i) => v.table.findIndex(x => x.i === i) + 1);
  const out = cup.players.map(() => 0);
  for (const r of v.rounds) for (const m of r.matches) if (m.l !== null) { if (r.p3) { out[m.w] = 3; out[m.l] = 4; } else if (!out[m.l]) out[m.l] = r.left + 1; }
  out[v.podium[0]] = 1; return out;
}
/** Abend für die Saison; Bots belegen Plätze, tauchen aber nicht auf. */
export function night(cup) {
  const pl = places(cup); if (!pl) return null;
  const all = view(cup).all;
  return { id: cup.id, name: cup.name, res: cup.players.flatMap((p, i) => {
    if (p.bot) return [];
    const r = { name: p.name, place: pl[i], won: 0, pts: 0, darts: 0, s180: 0, hf: 0 };
    for (const m of all) { if (m.res && m.w === i) r.won++; const s = m.res?.st?.[i]; if (s) { r.pts += s.pts; r.darts += s.darts; r.s180 += s.s180; r.hf = Math.max(r.hf, s.hf); } }
    return [r];
  }).sort((a, b) => a.place - b.place) };
}
/** Gleicht den Abend mit dem Turnier ab: eintragen, nach Korrekturen ändern, sonst entfernen. */
export function sync(seasons, cup) {
  const s = seasons.find(x => x.nights.some(n => n.id === cup.id)) || seasons.at(-1), i = s.nights.findIndex(n => n.id === cup.id), n = cup.season ? night(cup) : null;
  if (n?.res.length) { if (i < 0) s.nights.push(n); else s.nights[i] = n; } else if (i >= 0) s.nights.splice(i, 1);
}
/** Rangliste: Punkte, dann Abendsiege, dann gewonnene Matches; sonst geteilter Rang. */
export function table(season) {
  const by = new Map();
  for (const n of season.nights) for (const r of n.res) {
    const k = key(r.name); if (!by.has(k)) by.set(k, { key: k, list: [], firsts: 0, won: 0, pts: 0, darts: 0, s180: 0, hf: 0 });
    const p = by.get(k); p.name = r.name; p.list.push({ id: n.id, night: n.name, place: r.place, points: pointsFor(r.place), counts: true });
    p.firsts += r.place === 1; p.won += r.won; p.pts += r.pts; p.darts += r.darts; p.s180 += r.s180; p.hf = Math.max(p.hf, r.hf);
  }
  const rows = [...by.values()];
  for (const p of rows) {
    if (season.best) [...p.list].sort((a, b) => b.points - a.points).slice(season.best).forEach(x => { x.counts = false; });
    p.points = p.list.reduce((a, x) => a + (x.counts ? x.points : 0), 0);
  }
  rows.sort((a, b) => b.points - a.points || b.firsts - a.firsts || b.won - a.won || a.name.localeCompare(b.name));
  rows.forEach((p, i) => { const q = rows[i - 1]; p.rank = q && q.points === p.points && q.firsts === p.firsts && q.won === p.won ? q.rank : i + 1; });
  return rows;
}
/** Namen ändern; gibt es den neuen schon, werden beide zusammengelegt. false, wenn beide am selben Abend dabei waren. */
export function rename(season, from, to) {
  const a = key(from), b = key(to);
  if (a !== b && season.nights.some(n => n.res.some(r => key(r.name) === a) && n.res.some(r => key(r.name) === b))) return false;
  for (const n of season.nights) for (const r of n.res) if (key(r.name) === a || key(r.name) === b) r.name = to;
  return true;
}
