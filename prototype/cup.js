// Turnierlogik ohne Oberfläche: K.-o.-Baum und Jeder gegen jeden.
// Gespeichert werden nur Teilnehmer (in Losreihenfolge) und Ergebnisse; Baum und Tabelle werden daraus berechnet.
// Ein Ergebnis merkt sich seine Paarung. Ändert sich davor etwas, passt sie nicht mehr und es zählt nicht.
export const MIN = 3, MAX = 16;

export function create({ name, format, third, cfg, players }, rnd = Math.random, id = Date.now()) {
  const p = players.map(x => ({ ...x }));
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return { id, name, format, third: !!third, cfg: { ...cfg }, players: p, results: {} };
}

/** Setzliste, bei der Freilose gleichmäßig auf den Baum verteilt sind: 4 -> [0,3,1,2] */
const seeds = n => { let s = [0]; while (s.length < n) { const m = s.length * 2; s = s.flatMap(x => [x, m - 1 - x]); } return s; };

const pairOf = m => m.a + '-' + m.b;
function match(cup, id, a, b, extra = {}) {
  const m = { id, a, b, res: null, w: null, l: null, ...extra }, r = cup.results[id];
  if (a !== null && b !== null && r && r.pair === pairOf(m)) { m.res = r; m.w = r.legs[0] > r.legs[1] ? a : b; m.l = m.w === a ? b : a; }
  return m;
}

function knockout(cup) {
  const n = cup.players.length, size = 2 ** Math.ceil(Math.log2(n)), rounds = [], pos = seeds(size);
  let slots = pos.map(s => s < n ? s : -1); // -1 = Freilos
  for (let r = 0; slots.length > 1; r++) {
    const ms = [];
    for (let i = 0; i < slots.length; i += 2) {
      const [a, b] = [slots[i], slots[i + 1]];
      ms.push(a === -1 || b === -1 ? { id: `r${r}m${i / 2}`, a: a === -1 ? b : a, b: null, w: a === -1 ? b : a, l: null, res: null, bye: true } : match(cup, `r${r}m${i / 2}`, a, b));
    }
    rounds.push({ left: ms.length, matches: ms });
    slots = ms.map(m => m.w);
  }
  const final = rounds.at(-1).matches[0];
  let p3 = null;
  if (cup.third && n > 3) {
    p3 = match(cup, 'p3', rounds.at(-2).matches[0].l, rounds.at(-2).matches[1].l, { p3: true });
    rounds.splice(-1, 0, { p3: true, matches: [p3] });
  }
  const all = rounds.flatMap(r => r.matches), done = all.every(m => m.w !== null);
  return { rounds, all, done, podium: done ? [final.w, final.l, p3?.w].filter(x => x != null) : [] };
}

function league(cup) {
  const n = cup.players.length, ids = [...Array(n).keys()]; if (n % 2) ids.push(-1);
  const rounds = [], half = ids.length / 2;
  for (let r = 0; r < ids.length - 1; r++) {
    const ms = [];
    for (let i = 0; i < half; i++) {
      const x = ids[i], y = ids[ids.length - 1 - i]; if (x < 0 || y < 0) continue;
      const [a, b] = (r + i) % 2 ? [y, x] : [x, y];
      ms.push(match(cup, `g${r}m${i}`, a, b));
    }
    rounds.push({ no: r + 1, matches: ms });
    ids.splice(1, 0, ids.pop());
  }
  const all = rounds.flatMap(r => r.matches), done = all.every(m => m.res);
  const table = cup.players.map((_, i) => {
    const t = { i, played: 0, wins: 0, won: 0, lost: 0 };
    for (const m of all) if (m.res && (m.a === i || m.b === i)) { const k = m.a === i ? 0 : 1; t.played++; t.wins += m.w === i; t.won += m.res.legs[k]; t.lost += m.res.legs[1 - k]; }
    return t;
  });
  // Siege, Leg-Differenz, gewonnene Legs, direkter Vergleich
  table.sort((x, y) => y.wins - x.wins || (y.won - y.lost) - (x.won - x.lost) || y.won - x.won ||
    (m => m ? (m.w === x.i ? -1 : 1) : 0)(all.find(m => m.res && [m.a, m.b].includes(x.i) && [m.a, m.b].includes(y.i))) || x.i - y.i);
  return { rounds, all, done, table, podium: done ? table.slice(0, 3).map(x => x.i) : [] };
}

export function view(cup) {
  const v = cup.format === 'league' ? league(cup) : knockout(cup);
  v.queue = v.all.filter(m => !m.bye && !m.res && m.a !== null && m.b !== null);
  v.played = v.all.filter(m => m.res).length; v.total = v.all.filter(m => !m.bye).length;
  v.find = id => v.all.find(m => m.id === id);
  return v;
}

/** Ergebnis eintragen; `legs` in der Reihenfolge [a, b]. */
export function setResult(cup, id, legs, extra = {}) {
  const m = view(cup).find(id);
  if (!m || m.a === null || m.b === null || legs[0] === legs[1]) return false;
  cup.results[id] = { pair: pairOf(m), legs, ...extra };
  return true;
}
export const clearResult = (cup, id) => { delete cup.results[id]; };

/** Ergebnis und Bestwerte aus einem beendeten Spiel. */
export function fromGame(s, cup, m) {
  const by = i => s.players.find(p => p.name === cup.players[i].name);
  const st = i => { const x = by(i).st; return { pts: x.pts, darts: x.darts, s180: x.s180, hf: x.hiFin }; };
  return { legs: [by(m.a).legs, by(m.b).legs], st: { [m.a]: st(m.a), [m.b]: st(m.b) } };
}

/** Bestwerte des Abends: bester Average, höchstes Finish, meiste 180er. */
export function highlights(cup) {
  const sum = cup.players.map(() => ({ pts: 0, darts: 0, s180: 0, hf: 0 }));
  for (const m of view(cup).all) for (const [i, x] of Object.entries(m.res?.st || {})) { const y = sum[i]; y.pts += x.pts; y.darts += x.darts; y.s180 += x.s180; y.hf = Math.max(y.hf, x.hf); }
  const best = f => { const v = sum.map(f), k = Math.max(...v); return k > 0 ? { value: k, who: v.flatMap((x, i) => x === k ? [i] : []) } : null; };
  return { avg: best(x => x.darts ? x.pts / x.darts * 3 : 0), hf: best(x => x.hf), s180: best(x => x.s180) };
}
