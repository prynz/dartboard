// Sicherung als Datei. Beim Einlesen gilt der Inhalt als fremd: Nur bekannte Felder mit gültigen Werten kommen durch.
import { replay, BOTS } from './engine.js';
import { state } from './coach.js';
import { view } from './cup.js';
import { COLORS } from './design.js';

export const APP = 'wurflinie', VERSION = 1, MAX_BYTES = 20e6;
export const pack = (store, now = Date.now()) => JSON.stringify({ app: APP, version: VERSION, saved: now, data: { ...store, view: 'home', sub: null } });
export const fileName = (now = new Date()) => `wurflinie-sicherung-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const arr = (v, max) => Array.isArray(v) ? v.slice(0, max) : [];
const int = (v, lo, hi, or) => Number.isInteger(v) && v >= lo && v <= hi ? v : or;
const num = (v, lo, hi, or) => Number.isFinite(v) && v >= lo && v <= hi ? v : or;
const one = (v, list, or) => list.includes(v) ? v : or;
const text = (v, max) => typeof v === 'string' ? v.replace(/[<>"`\u0000-\u001f]/g, '').trim().slice(0, max) : '';
const word = v => typeof v === 'string' && /^[a-z][\w-]{0,19}$/i.test(v) && !(v in {});
const stamp = v => int(v, 1, 8.64e15);
const need = (...v) => { if (v.some(x => x === undefined || x === '')) throw new Error('ungültig'); };
/** Nur was sich fehlerfrei verarbeiten lässt; alles andere fällt weg. */
const safe = f => { try { return f(); } catch { return null; } };
const unique = (list, key) => { const s = new Set(); return list.filter(x => !s.has(key(x)) && s.add(key(x))); };

const player = p => { const o = obj(p), name = text(o.name, 24), bot = int(o.bot, 1, BOTS.length); need(name); return bot ? { name, bot } : { name }; };
const matchId = v => typeof v === 'string' && /^([rg]\d{1,2}m\d{1,2}|p3)$/.test(v) ? v : undefined;
function config(c, min = 1) {
  c = obj(c); const mode = one(c.mode, ['x01', 'cricket', 'clock', 'shanghai', 'bobs']), players = unique(arr(c.players, 16).map(player), p => p.name); need(mode);
  if (players.length < min) throw new Error('ungültig');
  const o = { mode, start: int(c.start, 2, 9999, 501), in: one(c.in, ['single', 'double'], 'single'), out: one(c.out, ['single', 'double', 'master'], 'double'), legs: int(c.legs, 1, 99, 1), sets: int(c.sets, 1, 99, 1),
    cut: c.cut === true, field: one(c.field, ['any', 'double'], 'any'), rounds: int(c.rounds, 1, 20, 7), players };
  if (c.demo === true) o.demo = true;
  if (c.cup) { const id = stamp(c.cup.id), match = matchId(c.cup.match); need(id, match); o.cup = { id, match }; }
  return o;
}
const events = ev => arr(ev, 20000).map(e => {
  if (e === 'next') return e;
  const n = int(obj(e).n, 0, 25), m = int(obj(e).m, 0, 3); need(n, m);
  if (n > 20 && n < 25 || !n !== !m || n === 25 && m === 3) throw new Error('ungültig');
  return { n, m };
});
function game(g, done) {
  g = obj(g); const o = { cfg: config(g.cfg), ev: events(g.ev) }, id = stamp(g.id);
  if (id) o.id = id; else if (done) need(id);
  const over = replay(o.cfg, o.ev).phase === 'over'; if (done && !over) throw new Error('ungültig');
  return o;
}
function training(r) {
  r = obj(r); const id = stamp(r.id); need(id);
  const drills = arr(r.drills, 20).map(d => {
    d = obj(d); const type = one(d.type, ['check', 'score', 'dbl', 'co']), list = arr(d.list, 100).map(x => int(x, 1, 170)); need(type, ...list); if (!list.length) throw new Error('ungültig');
    const o = { type, list }; for (const k of ['n', 'n2']) if (d[k] !== undefined) { o[k] = int(d[k], 1, 25); need(o[k]); }
    if (type === 'dbl') need(o.n); if (type === 'co') need(o.n, o.n2);
    if (d.goal !== undefined) { o.goal = int(d.goal, 0, 999); need(o.goal); }
    return o;
  });
  const o = { id, demo: r.demo === true, drills, ev: events(r.ev) }; state(o); return o;
}
function cup(c) {
  c = obj(c); const id = stamp(c.id), format = one(c.format, ['ko', 'league']); need(id, format);
  const cfg = config({ ...obj(c.cfg), cup: null }, 0); delete cfg.players;
  const o = { id, name: text(c.name, 40), format, third: c.third === true, cfg, players: unique(arr(c.players, 16).map(player), p => p.name), results: {} };
  if (o.players.length < 3) throw new Error('ungültig');
  for (const [k, r] of Object.entries(obj(c.results)).slice(0, 200)) {
    const legs = arr(r?.legs, 2).map(x => int(x, 0, 99)); if (!matchId(k) || !/^\d{1,2}-\d{1,2}$/.test(r?.pair) || legs.length < 2 || legs.includes(undefined) || legs[0] === legs[1]) continue;
    const x = { pair: r.pair, legs }; if (r.game === true) x.game = true;
    if (r.st) x.st = Object.fromEntries(Object.entries(obj(r.st)).filter(([i]) => /^\d{1,2}$/.test(i) && +i < o.players.length).map(([i, s]) => [i, Object.fromEntries(['pts', 'darts', 's180', 'hf'].map(q => [q, int(obj(s)[q], 0, 1e6, 0)]))]));
    o.results[k] = x;
  }
  if (c.season === true) o.season = true;
  view(o); return o;
}
function season(s) {
  s = obj(s); const id = stamp(s.id); need(id);
  return { id, name: text(s.name, 28), best: one(s.best, [0, 5, 10], 0), nights: unique(arr(s.nights, 400).map(n => safe(() => {
    const nid = stamp(n.id), res = unique(arr(n.res, 16).map(r => { const o = { name: text(r.name, 24), place: int(r.place, 1, 16) }; need(o.name, o.place); for (const k of ['won', 'pts', 'darts', 's180', 'hf']) o[k] = int(r[k], 0, 1e6, 0); return o; }), r => r.name.toLowerCase());
    need(nid); return { id: nid, name: text(n.name, 40), res };
  })).filter(Boolean), n => n.id) };
}
const next = n => { n = obj(n); return { title: text(n.title, 28), date: /^\d{4}-\d\d-\d\d$/.test(n.date) ? n.date : '', time: /^\d\d:\d\d$/.test(n.time) ? n.time : '', note: text(n.note, 110), table: n.table !== false }; };
const LOGO = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;

/** Liest eine Sicherung. base = Grundzustand der App. Fehler: Error mit message 'format' oder 'newer'. */
export function unpack(json, base) {
  let f; try { f = JSON.parse(json); } catch { throw new Error('format'); }
  if (obj(f).app !== APP || !f.data || !Number.isInteger(f.version)) throw new Error('format');
  if (f.version > VERSION) throw new Error('newer');
  const d = obj(f.data), c = obj(d.coach), set = { ...base.set }, looks = {};
  const people = unique(arr(d.people, 200).map(p => ({ name: text(obj(p).name, 24), color: /^#[0-9a-f]{6}$/i.test(obj(p).color) ? p.color : COLORS[0], nick: text(obj(p).nick, 40) })).filter(p => p.name), p => p.name);
  if (!people.length) throw new Error('format');
  for (const [k, v] of Object.entries(base.set)) { const x = obj(d.set)[k]; if (typeof x !== typeof v) continue; if (typeof v === 'boolean' || typeof v === 'string' && word(x)) set[k] = x; else if (typeof v === 'number') set[k] = num(x, 0, k === 'fav' ? 25 : 1, v); }
  set.lang = one(set.lang, ['de', 'en'], base.set.lang); set.hand = one(set.hand, ['left', 'right'], base.set.hand);
  for (const [k, v] of Object.entries(obj(d.looks))) if (word(k) && word(v?.theme) && word(v?.board)) looks[k] = { theme: v.theme, board: v.board };
  const seasons = unique(arr(d.seasons, 50).map(s => safe(() => season(s))).filter(Boolean), s => s.id);
  const rawH = arr(d.history, 1000), rawS = arr(c.sessions, 5000);
  const history = unique(rawH.map(g => safe(() => game(g, true))).filter(Boolean), g => g.id), sessions = unique(rawS.map(r => safe(() => training(r))).filter(Boolean), r => r.id);
  const store = { ...base, look: word(d.look) ? d.look : base.look, looks, values: d.values !== false, auto: d.auto === true, view: 'home', sub: null, people, set,
    setup: safe(() => config(d.setup, 0)) || { ...base.setup, players: [{ name: people[0].name }] },
    pub: { next: next(obj(d.pub).next), name: text(obj(d.pub).name, 28), logo: typeof d.pub?.logo === 'string' && d.pub.logo.length < 1e6 && LOGO.test(d.pub.logo) ? d.pub.logo : '' }, seasons: seasons.length ? seasons : base.seasons,
    game: d.game ? safe(() => game(d.game)) : null, history, cup: d.cup ? safe(() => cup(d.cup)) : null,
    coach: { min: one(c.min, [5, 10, 20], 10), demo: c.demo === true, run: c.run ? safe(() => training(c.run)) : null, sessions } };
  return { store, saved: stamp(f.saved), people: people.length, games: history.length + sessions.length, dropped: rawH.length + rawS.length - history.length - sessions.length };
}
