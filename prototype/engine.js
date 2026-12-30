// Spiellogik ohne Oberfläche. Ein Spiel ist nur Konfiguration + Ereignisliste;
// der Zustand entsteht durch Abspielen. Rückgängig = Ereignis entfernen.
// Ereignis: {n, m} für einen Dart (n 1-20 oder 25, m 1-3, Fehlwurf n=0 m=0) oder 'next'.

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const CRICKET = [20, 19, 18, 17, 16, 15, 25];
export const MISS = { n: 0, m: 0 };

export const points = d => d.n * d.m;
export const isDouble = d => d.m === 2; // inneres Bull ist {25, 2}
export const label = d => !d.n ? '0' : d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : ['', '', 'D', 'T'][d.m] + d.n;

const canFinish = (d, out) => out === 'single' || isDouble(d) || (out === 'master' && d.m === 3);

/* ---------- Checkout-Vorschläge ---------- */
const DBL = { 20: 2, 16: 2, 8: 2.3, 18: 2.4, 10: 2.5, 12: 2.6, 4: 2.6, 14: 2.8, 6: 2.9, 2: 3, 1: 4.2, 25: 5.5 };
const TRP = { 20: 3, 19: 3.2, 18: 3.4, 17: 3.5 };
const ALL = [];
for (let n = 20; n; n--) for (const m of [1, 2, 3]) ALL.push({ n, m });
ALL.push({ n: 25, m: 1 }, { n: 25, m: 2 });
const setupCost = d => d.n === 25 ? (d.m === 1 ? 4 : 6)
  : d.m === 1 ? 1 + (20 - d.n) * .02 : d.m === 3 ? TRP[d.n] ?? 5 : 5;
const lastCost = d => isDouble(d) ? DBL[d.n] ?? 3.6 : setupCost(d);
const routes = new Map();

/** Günstigster Weg auf 0 mit höchstens `darts` Darts, sonst null. `fav`: bevorzugtes Double (0 = keins)
 *  oder eigene Kosten je Double als {16: 2.1, ...} (niedriger = lieber). */
export function checkout(rem, darts = 3, out = 'double', fav = 0) {
  const best = search(rem, darts, out, fav);
  return best && best.path;
}
const closing = (d, fav) => !isDouble(d) ? lastCost(d) : typeof fav === 'object' ? fav[d.n] ?? lastCost(d) : d.n === fav ? 0 : lastCost(d);
function search(rem, darts, out, fav) {
  if (darts < 1 || rem < 1 || rem > darts * 60) return null;
  const key = rem + '|' + darts + '|' + out + '|' + (typeof fav === 'object' ? JSON.stringify(fav) : fav);
  if (routes.has(key)) return routes.get(key);
  let best = null;
  for (const d of ALL) {
    const left = rem - points(d);
    let c = null;
    if (left === 0 && canFinish(d, out)) c = { cost: closing(d, fav) + 2.5, path: [d] };
    else if (left > 0) {
      const r = search(left, darts - 1, out, fav);
      if (r) c = { cost: r.cost + setupCost(d) + 2.5, path: [d, ...r.path] };
    }
    if (c && (!best || c.cost < best.cost - 1e-9)) best = c;
  }
  routes.set(key, best);
  return best;
}

/* ---------- Spielzustand ---------- */
const DEFAULTS = { start: 501, in: 'single', out: 'double', legs: 1, sets: 1, cut: false, field: 'any', rounds: 7 };

function init(config) {
  const cfg = { ...DEFAULTS, ...config };
  const s = {
    cfg, cur: 0, set: 0, leg: 0, phase: 'throw', winner: null, draw: false, event: null, log: [],
    players: cfg.players.map(p => ({
      ...p, legs: 0, sets: 0, hits: {},
      st: { darts: 0, pts: 0, f9d: 0, f9p: 0, s180: 0, s140: 0, s100: 0, hiFin: 0, hiVisit: 0, coTry: 0, coHit: 0, marks: 0, target: 0 },
    })),
  };
  startLeg(s);
  return s;
}

function startLeg(s) {
  s.cur = (s.set + s.leg) % s.players.length; // Anwurf wechselt pro Leg und pro Satz
  for (const p of s.players) {
    p.visits = 0;
    if (s.cfg.mode === 'x01') { p.score = s.cfg.start; p.in = s.cfg.in === 'single'; }
    else if (s.cfg.mode === 'cricket') { p.score = 0; p.marks = Object.fromEntries(CRICKET.map(n => [n, 0])); }
    else if (s.cfg.mode === 'clock') { p.score = 0; p.target = 1; }
    else if (s.cfg.mode === 'shanghai') { p.score = 0; p.target = 1; }
    else if (s.cfg.mode === 'bobs') { p.score = 27; p.target = 1; p.out = false; }
  }
  startVisit(s);
}

function startVisit(s) {
  const p = s.players[s.cur];
  s.phase = 'throw';
  s.event = null;
  s.visit = { darts: [], from: p.score, wasIn: p.in, score: 0, bust: false };
}

export function apply(s, e) {
  if (e === 'next') {
    if (s.phase === 'legwon') startLeg(s);
    else if (s.phase === 'next') {
      do s.cur = (s.cur + 1) % s.players.length; while (s.players[s.cur].out);
      startVisit(s);
    }
    return s;
  }
  if (s.phase !== 'throw') return s;
  const p = s.players[s.cur], v = s.visit;
  v.darts.push(e);
  const l = label(e);
  p.hits[l] = (p.hits[l] || 0) + 1;
  const done = RULES[s.cfg.mode](s, p, v, e); // 'leg' | 'game' | 'bust' | undefined
  if (done || v.darts.length === 3) endVisit(s, p, v, done);
  return s;
}

const RULES = {
  x01(s, p, v, d) {
    const { out } = s.cfg;
    if (!p.in) {
      if (!isDouble(d)) return;
      p.in = true;
    }
    // Wurf auf ein direkt mögliches Doppel zählt für die Checkout-Quote
    if (out === 'double' && (p.score === 50 || (p.score <= 40 && p.score % 2 === 0))) p.st.coTry++;
    const left = p.score - points(d);
    const bust = left < 0 || (left === 1 && out !== 'single') || (left === 0 && !canFinish(d, out));
    if (bust) return 'bust';
    p.score = left;
    v.score += points(d);
    if (left === 0) {
      if (out === 'double') p.st.coHit++;
      p.st.hiFin = Math.max(p.st.hiFin, v.from);
      return 'leg';
    }
  },

  cricket(s, p, v, d) {
    if (!(d.n in p.marks)) return;
    const others = s.players.filter(o => o !== p);
    const need = 3 - p.marks[d.n];
    p.marks[d.n] = Math.min(3, p.marks[d.n] + d.m);
    const extra = Math.max(0, d.m - need);
    const open = others.filter(o => o.marks[d.n] < 3);
    // Für die Statistik zählen nur Treffer, die etwas bewirkt haben
    p.st.marks += Math.min(d.m, need) + (open.length ? extra : 0);
    if (extra && open.length) {
      const pts = extra * d.n;
      v.score += pts;
      if (s.cfg.cut) for (const o of open) o.score += pts;
      else p.score += pts;
    }
    if (CRICKET.every(n => p.marks[n] === 3) &&
      others.every(o => s.cfg.cut ? p.score <= o.score : p.score >= o.score)) return 'leg';
  },

  clock(s, p, v, d) {
    const hit = d.n === p.target && (s.cfg.field === 'any' || isDouble(d));
    if (!hit) return;
    p.st.target++; v.score++; p.score++;
    if (p.target === 25) return 'leg';
    p.target = p.target === 20 ? 25 : p.target + 1;
  },

  shanghai(s, p, v, d) {
    if (d.n !== p.target) return;
    p.score += points(d); v.score += points(d); p.st.target++;
    if ([1, 2, 3].every(m => v.darts.some(x => x.n === p.target && x.m === m))) { v.shanghai = true; return 'game'; }
  },

  bobs(s, p, v, d) {
    if (d.n === p.target && isDouble(d)) { p.score += points(d); v.score += points(d); p.st.target++; }
  },
};

function endVisit(s, p, v, done) {
  const { mode } = s.cfg, st = p.st;
  s.phase = 'next';
  if (done === 'bust') {
    p.score = v.from; p.in = v.wasIn; v.score = 0; v.bust = true;
    s.event = 'bust';
  }
  const thrown = done === 'bust' ? 3 : v.darts.length; // überworfene Aufnahme zählt als 3 Darts
  st.darts += thrown;
  if (mode === 'x01') {
    st.pts += v.score;
    if (p.visits < 3) { st.f9d += thrown; st.f9p += v.score; }
    if (v.score === 180) st.s180++; else if (v.score >= 140) st.s140++; else if (v.score >= 100) st.s100++;
    st.hiVisit = Math.max(st.hiVisit, v.score);
  }
  if (mode === 'bobs') {
    if (!v.score) { v.score = -2 * p.target; p.score += v.score; }
    if (p.score < 1) { p.out = true; s.event = 'out'; }
  }
  p.visits++;
  s.log.push({ p: s.cur, set: s.set, leg: s.leg, darts: v.darts.slice(), score: v.score, bust: v.bust, left: p.score });

  if (done === 'game') return finish(s, s.cur);
  if (done === 'leg') return winLeg(s, p);

  if (mode === 'shanghai' || mode === 'bobs') {
    const total = mode === 'bobs' ? 21 : s.cfg.rounds;
    if (s.players.every(q => q.out || q.visits >= total)) {
      // Bob's 27: Überlebende vor Ausgeschiedenen, dann wer länger durchhielt, dann Punkte
      const rank = q => [q.out ? 0 : 1, q.out ? q.visits : 0, q.score];
      const cmp = (a, b) => { const x = rank(a), y = rank(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
      const sorted = [...s.players].sort(cmp);
      const tie = sorted.length > 1 && cmp(sorted[0], sorted[1]) === 0;
      return finish(s, tie ? null : s.players.indexOf(sorted[0]));
    }
    if (!p.out) p.target = p.visits === 20 && mode === 'bobs' ? 25 : p.visits + 1;
  }
}

function winLeg(s, p) {
  p.legs++;
  s.event = 'leg';
  s.leg++;
  if (p.legs >= s.cfg.legs) {
    p.sets++;
    if (p.sets >= s.cfg.sets) return finish(s, s.players.indexOf(p));
    s.event = 'set';
    for (const q of s.players) q.legs = 0;
    s.set++; s.leg = 0;
  }
  s.phase = 'legwon';
}

function finish(s, i) {
  s.phase = 'over'; s.winner = i; s.draw = i === null; s.event = 'over';
}

export const replay = (cfg, events) => events.reduce(apply, init(cfg));

/** Letzten Dart zurücknehmen; Bot-Darts werden bis zum letzten menschlichen Wurf übersprungen. */
export function undo(cfg, events) {
  const ev = events.slice();
  const allBots = cfg.players.every(p => p.bot);
  while (ev.length) {
    const e = ev.pop();
    if (e !== 'next' && (allBots || !cfg.players[replay(cfg, ev).cur].bot)) break;
  }
  return ev;
}

/** Dart `i` der laufenden Aufnahme ersetzen. Endet die Aufnahme dadurch früher, entfallen die übrigen Darts. */
export function correct(cfg, events, i, dart) {
  const s = replay(cfg, events), n = s.visit.darts.length;
  const base = events.slice(0, events.length - n);
  const darts = s.visit.darts.slice();
  darts[i] = dart;
  const t = replay(cfg, base);
  for (const d of darts) if (t.phase === 'throw') { apply(t, d); base.push(d); }
  return base;
}

/** Empfohlene nächste Darts (für Hinweise und Bots). */
export function suggest(s, fav = 0) {
  if (s.phase !== 'throw') return [];
  const p = s.players[s.cur], left = 3 - s.visit.darts.length, { mode } = s.cfg;
  if (mode === 'x01') return p.in ? checkout(p.score, left, s.cfg.out, fav) || [] : [];
  if (mode === 'clock') return [{ n: p.target, m: s.cfg.field === 'any' ? 1 : 2 }];
  if (mode === 'shanghai') return [{ n: p.target, m: [1, 2, 3].find(m => !s.visit.darts.some(d => d.n === p.target && d.m === m)) }];
  if (mode === 'bobs') return [{ n: p.target, m: 2 }];
  return [];
}

/* ---------- Bots: Zielpunkt + normalverteilte Streuung auf echten Board-Maßen (mm) ---------- */
const R = { bull: 6.35, outer: 15.9, t0: 99, t1: 107, d0: 162, d1: 170 };
export const BOTS = [
  { level: 1, name: ['Bierdeckel', 'Beer Mat'], sigma: 62 },
  { level: 2, name: ['Stammtisch', 'Pub Regular'], sigma: 42 },
  { level: 3, name: ['Kreisliga', 'County'], sigma: 29 },
  { level: 4, name: ['Bundesliga', 'Premier'], sigma: 19 },
  { level: 5, name: ['Bühne', 'Main Stage'], sigma: 11.5 },
];

export function landing(aim, sigma, rnd = Math.random) {
  const r = aim.n === 25 ? 0 : aim.m === 3 ? 103 : aim.m === 2 ? 166 : 134;
  const a = aim.n === 25 ? 0 : ORDER.indexOf(aim.n) * Math.PI / 10;
  const g = sigma * Math.sqrt(-2 * Math.log(1 - rnd())), w = 2 * Math.PI * rnd();
  const x = r * Math.sin(a) + g * Math.cos(w), y = r * Math.cos(a) + g * Math.sin(w);
  const q = Math.hypot(x, y);
  if (q > R.d1) return MISS;
  if (q <= R.bull) return { n: 25, m: 2 };
  if (q <= R.outer) return { n: 25, m: 1 };
  const n = ORDER[Math.round((Math.atan2(x, y) / Math.PI * 10 + 20)) % 20];
  return { n, m: q >= R.d0 ? 2 : q >= R.t0 && q <= R.t1 ? 3 : 1 };
}

export function botAim(s) {
  const p = s.players[s.cur], T = n => ({ n, m: 3 });
  const hint = suggest(s)[0];
  if (hint) return hint;
  if (s.cfg.mode === 'cricket') {
    const others = s.players.filter(o => o !== p);
    const aim = n => n === 25 ? { n, m: 2 } : T(n);
    const behind = others.some(o => s.cfg.cut ? p.score > o.score : p.score < o.score);
    const scoring = CRICKET.find(n => p.marks[n] === 3 && others.some(o => o.marks[n] < 3));
    const open = CRICKET.find(n => p.marks[n] < 3);
    return aim(behind && scoring ? scoring : open ?? scoring ?? 20);
  }
  if (!p.in) return { n: 20, m: 2 };
  if (p.score > 100) return T(20);
  // Kein Finish mit den restlichen Darts: ein gutes Doppel stellen
  for (const want of [40, 32, 36, 24, 16, 20, 8, 4, 2]) {
    const need = p.score - want;
    if (need > 0 && need <= 20) return { n: need, m: 1 };
  }
  return { n: 20, m: 1 };
}
export const botThrow = (s, rnd) =>
  landing(botAim(s), BOTS[s.players[s.cur].bot - 1].sigma, rnd);

/* ---------- Besondere Momente (für Caller, Publikum und Animation) ---------- */
const PERFECT = { 301: 6, 501: 9, 701: 12 };
/** Bewertet die gerade beendete Aufnahme; null, solange sie läuft. */
export function moment(s) {
  const e = s.log.at(-1);
  if (s.phase === 'throw' || !e) return null;
  const { mode, start } = s.cfg, m = { k: 'visit', score: e.score, left: e.left, p: e.p };
  const mine = s.log.filter(x => x.p === e.p && x.set === e.set && x.leg === e.leg);
  const thrown = mine.reduce((a, x) => a + (x.bust ? 3 : x.darts.length), 0);
  if (mode === 'x01' && !e.bust && e.left === 0) {
    m.finish = e.score;
    if (thrown <= PERFECT[start]) return { ...m, k: 'perfect', darts: thrown, over: s.phase === 'over' };
  }
  if (s.visit.shanghai) return { ...m, k: 'shanghai' };
  if (s.phase === 'over') return { ...m, k: s.draw || s.players[s.winner].out ? 'end' : 'match', p: s.winner ?? e.p };
  if (s.phase === 'legwon') return { ...m, k: s.event };
  if (e.bust) return { ...m, k: 'bust' };
  if (s.event === 'out') return { ...m, k: 'out' };
  if (mode === 'x01') {
    // 9-Darter noch möglich: zwei Aufnahmen gespielt, Rest auf 3 Darts finishbar
    m.nineOn = start === 501 && thrown === 6 && !!checkout(e.left, 3, s.cfg.out);
    if (e.score === 180) return { ...m, k: '180' };
    if (e.score >= 140) return { ...m, k: '140' };
    if (e.score >= 100) return { ...m, k: '100' };
  }
  if (mode === 'cricket' && e.darts.every(d => d.m === 3 && d.n >= 15) && e.darts.length === 3) return { ...m, k: 'marks9' };
  return m;
}
