import test from 'node:test';
import assert from 'node:assert/strict';
import { create, view, setResult, clearResult } from './cup.js';
import { places, night, sync, table, rename, pointsFor } from './season.js';
const mk = (names, o = {}) => ({ ...create({ name: 'X', format: 'ko', cfg: {}, players: names.map(n => typeof n === 'string' ? { name: n } : n), ...o }, () => .999, o.id ?? 1), season: true });
const play = c => { let v; while ((v = view(c)).queue.length) setResult(c, v.queue[0].id, v.queue[0].a < v.queue[0].b ? [2, 0] : [0, 2]); return c; };
const season = (o = {}) => ({ id: 1, name: 'S', best: 0, nights: [], ...o });
const N = (id, ...names) => ({ id, name: 'N' + id, res: names.map((name, i) => ({ name, place: i + 1, won: 0, pts: 0, darts: 0, s180: 0, hf: 0 })) });

test('Plätze im K.-o. für 3 bis 16 Teilnehmer, mit und ohne Spiel um Platz 3', () => {
  for (let n = 3; n <= 16; n++) for (const third of [false, true]) {
    const p = places(play(mk(Array.from({ length: n }, (_, i) => 'P' + i), { third }))).sort((a, b) => a - b);
    const want = Array.from({ length: n }, (_, i) => i < 2 ? i + 1 : i < 4 ? (third && n > 3 && i === 3 ? 4 : 3) : i < 8 ? 5 : 9);
    assert.deepEqual(p, want, `${n} ${third}`);
  }
});
test('Liga: Plätze wie in der Tabelle; unfertiges Turnier zählt nicht', () => {
  const c = mk(['A', 'B', 'C', 'D'], { format: 'league' }); assert.equal(night(c), null); play(c);
  const t = view(c).table; assert.deepEqual(places(c), c.players.map((_, i) => t.findIndex(x => x.i === i) + 1)); assert.deepEqual(night(c).res.map(r => r.place), [1, 2, 3, 4]);
});
test('Abgleich trägt ein, ändert, entfernt und bleibt in der alten Saison', () => {
  const ss = [season()], c = mk(['A', 'B', { name: 'Bot', bot: 3 }, 'D']); sync(ss, c); assert.equal(ss[0].nights.length, 0);
  play(c); sync(ss, c); sync(ss, c); assert.equal(ss[0].nights.length, 1); assert.ok(ss[0].nights[0].res.every(r => r.name !== 'Bot'));
  ss.push(season({ id: 2 })); sync(ss, c); assert.equal(ss[1].nights.length, 0);
  clearResult(c, 'r1m0'); sync(ss, c); assert.equal(ss[0].nights.length, 0);
  play(c); sync(ss, c); assert.equal(ss[1].nights.length, 1); c.season = false; sync(ss, c); assert.equal(ss[1].nights.length, 0);
});
test('Rangliste: Summe, Streichergebnisse, geteilter Rang, Groß- und Kleinschreibung', () => {
  const s = season({ nights: [N(1, 'Mia', 'Jo', 'Al'), N(2, 'mia', 'Jo'), N(3, 'Jo', 'Al', 'Mia')] }), t = table(s);
  assert.deepEqual(t.map(p => [p.key, p.points, p.rank]), [['mia', 25, 1], ['jo', 24, 2], ['al', 12, 3]]);
  s.best = 2; assert.deepEqual(table(s).map(p => p.points), [20, 17, 12]); assert.equal(table(s)[0].list.filter(x => !x.counts).length, 1);
  const tie = season({ nights: [N(1, 'A', 'B'), N(2, 'B', 'A'), N(3, 'X', 'Y', 'C')] }); assert.deepEqual(table(tie).slice(0, 2).map(p => p.rank), [1, 1]);
  assert.equal(pointsFor(1), 10); assert.equal(pointsFor(16), 1);
});
test('Umbenennen legt zusammen, aber nicht zwei vom selben Abend', () => {
  const s = season({ nights: [N(1, 'Mia', 'Jo'), N(2, 'Miaa', 'Al')] });
  assert.equal(rename(s, 'Jo', 'mia'), false); assert.equal(rename(s, 'Miaa', 'Mia'), true); assert.equal(table(s)[0].points, 20);
});
