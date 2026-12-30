import test from 'node:test';
import assert from 'node:assert/strict';
import { create, view, setResult, clearResult, fromGame, highlights } from './cup.js';
import { replay, apply, botThrow } from './engine.js';
const mk = (n, o = {}) => create({ name: 'X', format: 'ko', cfg: {}, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i })), ...o }, () => .5, 1);

test('K.-o.: für 3 bis 16 Teilnehmer genau n-1 Spiele, nie zwei Freilose in einem Match', () => {
  for (let n = 3; n <= 16; n++) {
    const c = mk(n); assert.equal(view(c).total, n - 1);
    const first = view(c).rounds[0].matches; assert.ok(first.every(m => m.a >= 0));
    assert.equal(first.filter(m => m.bye).length, 2 ** Math.ceil(Math.log2(n)) - n);
    let k = 0; while (view(c).queue.length) { const m = view(c).queue[0]; assert.ok(m.a !== m.b); setResult(c, m.id, k++ % 2 ? [2, 1] : [0, 2]); }
    const v = view(c); assert.ok(v.done); assert.equal(v.played, n - 1); assert.equal(v.podium.length, 2);
    const lost = v.all.filter(m => m.l !== null).map(m => m.l); assert.equal(new Set(lost).size, n - 1, 'jeder verliert höchstens einmal');
  }
});
test('Spiel um Platz 3 kommt vor dem Finale', () => {
  const c = mk(4, { third: true }); assert.equal(view(c).total, 4);
  setResult(c, 'r0m0', [2, 0]); setResult(c, 'r0m1', [0, 2]);
  assert.deepEqual(view(c).queue.map(m => m.id), ['p3', 'r1m0']);
  setResult(c, 'p3', [2, 1]); setResult(c, 'r1m0', [2, 1]); assert.equal(view(c).podium.length, 3);
});
test('Korrektur eines Ergebnisses macht nur betroffene Folgespiele ungültig', () => {
  const c = mk(4); setResult(c, 'r0m0', [2, 0]); setResult(c, 'r0m1', [2, 0]); setResult(c, 'r1m0', [2, 0]); assert.ok(view(c).done);
  setResult(c, 'r0m0', [2, 1]); assert.ok(view(c).done, 'gleicher Sieger, Finale bleibt');
  setResult(c, 'r0m0', [1, 2]); assert.equal(view(c).done, false); assert.equal(view(c).find('r1m0').res, null);
  clearResult(c, 'r0m0'); assert.equal(view(c).find('r1m0').a, null);
  assert.equal(setResult(c, 'r1m0', [2, 0]), false, 'ohne Gegner kein Ergebnis'); assert.equal(setResult(c, 'r0m0', [1, 1]), false);
});
test('Jeder gegen jeden: alle Paarungen genau einmal, pro Runde spielt jeder höchstens einmal', () => {
  for (let n = 3; n <= 8; n++) {
    const v = view(mk(n, { format: 'league' })); assert.equal(v.total, n * (n - 1) / 2);
    assert.equal(new Set(v.all.map(m => [m.a, m.b].sort().join())).size, v.total);
    for (const r of v.rounds) { const p = r.matches.flatMap(m => [m.a, m.b]); assert.equal(new Set(p).size, p.length); }
  }
});
test('Tabelle: Siege, Leg-Differenz, direkter Vergleich', () => {
  const c = mk(3, { format: 'league' }), set = (x, y, l) => { const m = view(c).all.find(k => [k.a, k.b].includes(x) && [k.a, k.b].includes(y)); setResult(c, m.id, m.a === x ? l : [l[1], l[0]]); };
  set(0, 1, [2, 0]); set(1, 2, [2, 0]); set(2, 0, [2, 1]);
  assert.deepEqual(view(c).table.map(x => x.i), [0, 1, 2]); assert.equal(view(c).table[0].wins, 1);
});
test('Ganzes Turnier mit echten Bot-Spielen, Ergebnis unabhängig vom Anwurf', () => {
  let q = 5; const rnd = () => (q = q * 48271 % 2147483647) / 2147483647;
  const c = create({ name: 'X', format: 'ko', third: true, cfg: { mode: 'x01', start: 301, legs: 2 }, players: [1, 2, 3, 4, 5].map(b => ({ name: 'B' + b, bot: b })) }, rnd, 1);
  let k = 0; while (view(c).queue.length) {
    const m = view(c).queue[0], ps = [c.players[m.a], c.players[m.b]]; if (k++ % 2) ps.reverse();
    const s = replay({ ...c.cfg, players: ps }, []); while (s.phase !== 'over') apply(s, s.phase === 'throw' ? botThrow(s, rnd) : 'next');
    const { legs, st } = fromGame(s, c, m); assert.equal(Math.max(...legs), 2); setResult(c, m.id, legs, { st });
    assert.equal(c.players[view(c).find(m.id).w].name, s.players[s.winner].name);
  }
  const h = highlights(c); assert.ok(view(c).done && h.avg.value > 20 && h.hf.value > 1);
});
