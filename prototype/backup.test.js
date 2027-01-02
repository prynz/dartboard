import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, fileName } from './backup.js';
import { sample } from './coach.js';
import { create, setResult, view } from './cup.js';

const T = (n, m) => ({ n, m });
const base = () => ({ look: 'poster', looks: {}, values: true, auto: false, view: 'game', sub: null, people: [{ name: 'Mia', color: '#ffb454', nick: '' }], set: { lang: 'de', theme: 'market', board: 'market', hand: 'right', fav: 0, hint: true, vol: .7, amb: .3 },
  setup: { mode: 'x01', start: 501, in: 'single', out: 'double', legs: 1, sets: 1, cut: false, field: 'any', rounds: 7, players: [{ name: 'Mia' }] }, game: null, history: [], coach: { min: 10, sessions: [], run: null, demo: false }, cup: null, pub: { name: '', logo: '' }, seasons: [{ id: 5, name: 'Saison', best: 0, nights: [] }] });
const cfg = { mode: 'x01', start: 101, in: 'single', out: 'double', legs: 1, sets: 1, cut: false, field: 'any', rounds: 7, players: [{ name: 'Zoë & Co' }, { name: 'Bühne', bot: 5 }] };
const won = id => ({ id, cfg, ev: [T(17, 3), T(10, 1), T(20, 2)] });
function full() {
  const s = base(), c = create({ name: 'Kneipe', format: 'ko', third: false, cfg: { ...cfg, players: undefined }, players: ['A', 'B', 'C', 'D'].map(name => ({ name })) }, Math.random, 77); delete c.cfg.players;
  setResult(c, 'r0m0', [2, 1], { st: { 0: { pts: 501, darts: 20, s180: 1, hf: 40 } }, game: true });
  Object.assign(s, { cup: c, history: [won(1), won(2)], game: { cfg, ev: [T(20, 3), T(0, 0)] }, people: [{ name: 'Zoë & Co', color: '#8fc7ff', nick: "The 'Z'" }] });
  s.coach.sessions = JSON.parse(JSON.stringify([...sample(Date.now()).runs || sample(Date.now())])).slice(0, 5); s.set.vol = .2; s.set.fav = 16; s.cup.season = true;
  s.pub = { next: { title: 'Cup', date: '2027-01-12', time: '20:00', note: 'Startgeld 5 €', table: false }, name: 'Zum Anker', logo: 'data:image/png;base64,iVBORw0KGgo=' }; s.seasons = [{ id: 7, name: 'Saison 1', best: 5, nights: [{ id: 8, name: 'Abend', res: [{ name: 'Mia', place: 1, won: 2, pts: 501, darts: 20, s180: 1, hf: 40 }] }] }]; return s;
}
test('Sicherung und Rückspielen ergeben denselben Stand', () => {
  const s = full(), r = unpack(pack(s), base());
  assert.deepEqual(r.store, { ...s, view: 'home' }); assert.equal(r.dropped, 0); assert.equal(r.games, 2 + s.coach.sessions.length); assert.ok(s.coach.sessions.length);
  assert.ok(view(r.store.cup).find('r0m0').res);
});
test('Fremde und neuere Dateien werden abgelehnt', () => {
  for (const x of ['', 'x', '[]', 'null', '{}', '{"app":"andere","version":1,"data":{}}', '{"app":"wurflinie","version":1,"data":{}}']) assert.throws(() => unpack(x, base()), { message: 'format' });
  assert.throws(() => unpack(pack(full()).replace('"version":1', '"version":2'), base()), { message: 'newer' });
});
test('Kein Markup und keine unbekannten Felder kommen durch', () => {
  const s = full(), bad = '"><img src=x onerror=alert(1)>';
  s.people.push({ name: bad, color: bad, nick: bad }); s.set.theme = bad; s.set.board = 'constructor'; s.set.neu = bad; s.cup.name = bad; s.cup.results[bad] = s.cup.results.r0m0; s.extra = bad; s.pub = { next: { title: bad, date: bad, time: bad, note: bad }, name: bad, logo: 'data:image/svg+xml;base64,AAAA' }; s.seasons[0].name = bad; s.seasons[0].nights[0].res[0].place = bad; s.looks = { [bad]: { theme: 'a', board: 'b' } };
  s.history.push({ ...won(3), cfg: { ...cfg, mode: bad } }, { ...won(4), cfg: { ...cfg, start: bad } }, { ...won(5), ev: [{ n: bad, m: 1 }] }); s.coach.sessions.push({ id: 9, drills: [{ type: 'dbl', n: bad, list: [20] }], ev: [] });
  const r = unpack(pack(s), base());
  assert.ok(!/[<>]/.test(JSON.stringify(r.store))); assert.equal(r.store.pub.logo, ''); assert.equal(r.store.pub.next.date, ''); assert.equal(r.store.seasons[0].nights.length, 0); assert.equal(r.store.set.theme, 'market'); assert.equal(r.store.set.board, 'market'); assert.ok(!('extra' in r.store) && !('neu' in r.store.set)); assert.match(r.store.people[1].color, /^#\w{6}$/);
});
test('Kaputte Spiele fallen einzeln weg, der Rest bleibt', () => {
  const s = full(); s.history.push({ id: 3, cfg, ev: [T(20, 1)] }, { id: 4 }, null, won(1)); s.game = { cfg: null }; s.cup = { id: 1 };
  const r = unpack(pack(s), base());
  assert.equal(r.store.history.length, 2); assert.equal(r.dropped, 4); assert.equal(r.store.game, null); assert.equal(r.store.cup, null);
});
test('Dateiname mit Datum', () => assert.equal(fileName(new Date(2027, 0, 5)), 'wurflinie-sicherung-2027-01-05.json'));
