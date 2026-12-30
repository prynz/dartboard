import test from 'node:test';
import assert from 'node:assert/strict';
import { replay, checkout, MISS } from './engine.js';
import { state, gameTries, analyse, ranking, plan, costs, streak, week, sample, CHECK, dayKey } from './coach.js';
const D = (n, m = 2) => ({ n, m });
const many = (n, hits, total) => Array.from({ length: total }, (_, i) => ({ n, d: i < hits ? D(n) : D(n, 1) }));

test('Ablauf: Double-Übung zählt Treffer und endet nach der letzten Aufnahme', () => {
  const run = { drills: [{ type: 'dbl', n: 16, list: [16, 16] }], ev: [D(16), D(16, 1), MISS, 'next', D(16), D(16)] };
  assert.equal(state(run).phase, 'throw');
  run.ev.push(MISS); const s = state(run);
  assert.equal(s.phase, 'over'); assert.equal(s.res[0].hits, 3); assert.equal(s.tries.length, 6);
});
test('Ablauf: Checkout-Übung kennt Treffer, Bust und Rest 1', () => {
  const co = (rem, ...ev) => state({ drills: [{ type: 'co', list: [rem, 40] }], ev });
  assert.equal(co(52, D(20, 1), D(16)).event, 'hit');
  assert.equal(co(52, D(20, 1), D(16)).phase, 'next');
  assert.equal(co(41, D(20)).event, 'bust');
  assert.equal(co(32, D(16, 1), D(16, 1)).event, 'bust', 'auf 0 ohne Double');
  assert.deepEqual(co(52, D(20, 1), D(16, 1), D(8)).tries.map(x => x.n), [16, 8]);
});
test('Spiele: nur eindeutige Würfe auf Doubles zählen, Bust inklusive', () => {
  const g = (cfg, ev) => gameTries(replay({ players: [{ name: 'A' }], ...cfg }, ev), 0).map(x => x.n);
  assert.deepEqual(g({ mode: 'x01', start: 72 }, [D(20), D(16, 1), D(8)]), [16, 8]);
  assert.deepEqual(g({ mode: 'x01', start: 40 }, [D(20, 1), D(20, 1)]), [20, 10]);
  assert.deepEqual(g({ mode: 'x01', start: 101, in: 'double' }, [D(20, 1), D(20), D(1, 1)]), []);
  assert.deepEqual(g({ mode: 'bobs' }, [D(1), MISS, MISS, 'next', D(2), MISS, MISS]), [1, 1, 1, 2, 2, 2]);
  assert.deepEqual(g({ mode: 'clock', field: 'double' }, [D(1), D(2), MISS]), [1, 2, 3]);
});
test('Zu wenige Daten: Standortbestimmung statt Scheingenauigkeit', () => {
  const p = plan(analyse(many(20, 1, 5)));
  assert.equal(p[0].type, 'check'); assert.equal(p[0].list.length, CHECK.length * 2);
});
test('Schwäche wird erkannt, wenige Fehlwürfe allein sind keine', () => {
  const an = analyse([...many(20, 10, 40), ...many(16, 1, 40), ...many(8, 10, 40), ...many(10, 0, 2)]);
  assert.equal(ranking(an)[0].n, 16);
  assert.ok(an.get(10).fair > an.get(16).fair);
  assert.equal(an.get(16).drift.k, 'in');
});
test('Plan: vier Übungen, Checkouts enden auf den Schwerpunkten, Dauer skaliert', () => {
  const an = analyse([...many(20, 10, 40), ...many(16, 1, 40), ...many(12, 1, 40)]);
  for (const [min, visits] of [[5, 11], [10, 22], [20, 44]]) {
    const p = plan(an, min, null, 5), n = p.reduce((a, d) => a + d.list.length, 0);
    assert.ok(Math.abs(n - visits) <= 1, `${min}: ${n}`);
    const [, a, b, co] = p; assert.notEqual(a.n, b.n);
    for (const r of co.list) assert.ok([a.n, b.n].some(x => checkout(r, 3, 'double', x).at(-1).n === x), String(r));
    for (const d of p) assert.ok(d.goal >= 1);
  }
});
test('Checkout-Wege folgen der eigenen Quote', () => {
  const an = analyse([...many(20, 1, 40), ...many(16, 14, 40), ...many(8, 10, 40)]);
  assert.notEqual(costs(an), 0);
  assert.equal(checkout(48, 3, 'double', costs(an)).at(-1).n, 16);
  assert.equal(costs(analyse(many(20, 1, 5))), 0);
});
test('Serie und Woche', () => {
  const now = +new Date(2026, 11, 30, 9), day = k => +new Date(2026, 11, 30 - k, 20);
  assert.equal(streak([day(1), day(2), day(4)], now), 2);
  assert.equal(streak([day(0), day(1)], now), 2);
  assert.equal(streak([day(2)], now), 0);
  const w = week([day(1)], now);
  assert.equal(new Date(w[0].t).getDay(), 1); assert.equal(w.filter(d => d.done).length, 1); assert.equal(w[2].today, true);
});
test('Beispieldaten sind vollständig und liegen vor heute', () => {
  const now = Date.now(), s = sample(now), an = analyse(s.flatMap(r => state(r).tries));
  assert.ok(s.every(r => state(r).phase === 'over' && dayKey(r.id) < dayKey(now)));
  assert.equal(s[0].drills[0].type, 'check'); assert.equal(s[1].drills.length, 4);
  console.log(ranking(an).slice(0, 5).map(x => `D${x.n} ${x.d?.h}/${x.d?.t}`).join('  '), 'avg', an.avg.toFixed(3));
});
