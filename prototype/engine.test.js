import test from 'node:test';
import assert from 'node:assert/strict';
import { replay, checkout, points, label, undo, correct, botThrow, apply, MISS, BOTS, moment } from './engine.js';

const D = t => t === '0' ? MISS : t === 'Bull' ? { n: 25, m: 2 } : t === '25' ? { n: 25, m: 1 }
  : /^[DT]/.test(t) ? { n: +t.slice(1), m: t[0] === 'D' ? 2 : 3 } : { n: +t, m: 1 };
const ev = str => str.split(' ').map(t => t === '/' ? 'next' : D(t));
const two = [{ name: 'A' }, { name: 'B' }];
const play = (cfg, str) => replay({ players: two, ...cfg }, ev(str));
const x = (cfg, str) => play({ mode: 'x01', ...cfg }, str);

test('Aufnahme hat genau drei Darts, Fehlwurf zählt als Dart', () => {
  let s = x({}, 'T20 0');
  assert.equal(s.phase, 'throw');
  s = x({}, 'T20 0 5');
  assert.equal(s.phase, 'next'); assert.equal(s.players[0].score, 436);
  assert.equal(x({}, 'T20 0 5 T20').players[0].score, 436, 'vierter Dart wird ignoriert');
  assert.equal(x({}, 'T20 0 5 /').cur, 1);
});
test('Überworfen: unter 0, Rest 1 und 0 ohne Doppel setzen auf Aufnahmebeginn zurück', () => {
  for (const [start, darts] of [[41, '20 T20'], [41, '20 20'], [40, '20 20']]) {
    const s = x({ start }, darts);
    assert.equal(s.event, 'bust'); assert.equal(s.phase, 'next'); assert.equal(s.players[0].score, start);
  }
});
test('Finish-Regeln: Double, Master, Single Out, Bull als Doppel', () => {
  assert.equal(x({ start: 40 }, 'D20').winner, 0);
  assert.equal(x({ start: 50 }, 'Bull').winner, 0);
  assert.equal(x({ start: 25 }, '25').event, 'bust');
  assert.equal(x({ start: 60 }, 'T20').event, 'bust');
  assert.equal(x({ start: 60, out: 'master' }, 'T20').winner, 0);
  assert.equal(x({ start: 20, out: 'master' }, '20').event, 'bust');
  assert.equal(x({ start: 21, out: 'single' }, '20 1').winner, 0);
});
test('Double In: Punkte erst ab dem ersten Doppel, Bust nimmt auch den Einstieg zurück', () => {
  assert.equal(x({ in: 'double' }, 'T20 D10 5').players[0].score, 476);
  const s = x({ in: 'double', start: 101 }, 'D20 T20');
  assert.equal(s.players[0].score, 101); assert.equal(s.players[0].in, false);
});
test('Legs und Sätze: Anwurf wechselt', () => {
  let s = x({ start: 40, legs: 2, sets: 2 }, 'D20 /');
  assert.equal(s.cur, 1); assert.equal(s.players[0].legs, 1);
  s = x({ start: 40, legs: 2, sets: 2 }, 'D20 / 0 0 0 / D20');
  assert.equal(s.event, 'set'); assert.equal(s.players[0].sets, 1); assert.equal(s.players[0].legs, 0);
  apply(s, 'next'); assert.equal(s.cur, 1, 'zweiten Satz beginnt B');
});
test('Checkouts: genau die sieben Bogey-Zahlen unter 171 sind nicht möglich', () => {
  const none = [];
  for (let r = 2; r <= 180; r++) {
    const c = checkout(r);
    if (!c) { none.push(r); continue; }
    assert.equal(c.reduce((a, d) => a + points(d), 0), r); assert.equal(c.at(-1).m, 2);
  }
  assert.deepEqual(none, [159, 162, 163, 165, 166, 168, 169, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180]);
  assert.equal(checkout(170).map(label).join(' '), 'T20 T20 Bull');
  assert.equal(checkout(100).map(label).join(' '), 'T20 D20');
  assert.equal(checkout(50, 1).map(label).join(' '), 'Bull');
  assert.equal(checkout(1), null);
});
test('Cricket: schließen, punkten, tote Zahl, Bull', () => {
  let s = play({ mode: 'cricket' }, 'T20 T20 5');
  assert.equal(s.players[0].score, 60);
  s = play({ mode: 'cricket' }, 'T20 0 0 / T20 T20 0');
  assert.equal(s.players[1].score, 0, 'beide zu: keine Punkte');
  s = play({ mode: 'cricket' }, 'Bull Bull 0');
  assert.equal(s.players[0].marks[25], 3); assert.equal(s.players[0].score, 25);
});
test('Cricket: Sieg nur mit allen Zahlen und mindestens Punktgleichstand', () => {
  const close = 'T19 T18 T17 / 0 0 0 / T16 T15 Bull / 0 0 0 / ';
  assert.equal(play({ mode: 'cricket' }, 'T20 0 0 / 0 0 0 / ' + close + '25').winner, 0);
  const s = play({ mode: 'cricket' }, '0 0 0 / T20 T20 0 / T20 0 0 / 0 0 0 / ' + close + '25');
  assert.equal(s.winner, null); assert.equal(s.phase, 'throw');
  const t = apply(s, D('25')); apply(t, D('Bull'));
  assert.equal(t.winner, 0, '75 zu 60'); 
});
test('Cut Throat: Punkte gehen an die Gegner', () => {
  const s = play({ mode: 'cricket', cut: true }, 'T20 20 0');
  assert.equal(s.players[0].score, 0); assert.equal(s.players[1].score, 20);
});
test('Rund um die Uhr: Reihenfolge, Doppelvariante, Bull zum Schluss', () => {
  assert.equal(play({ mode: 'clock' }, '1 D2 4').players[0].target, 3);
  assert.equal(play({ mode: 'clock', field: 'double' }, '1 D1 2').players[0].target, 2);
  const solo = { mode: 'clock', players: [{ name: 'A' }] };
  const seq = []; for (let i = 1; i <= 20; i++) { seq.push(String(i)); if (i % 3 === 0) seq.push('/'); }
  assert.equal(play(solo, seq.join(' ') + ' 25').winner, 0);
});
test('Shanghai: Sofortsieg, Wertung nach Runden, Unentschieden', () => {
  assert.equal(play({ mode: 'shanghai' }, 'T1 1 D1').winner, 0);
  assert.equal(play({ mode: 'shanghai', rounds: 1 }, '1 0 0 / T1 0 0').winner, 1);
  assert.equal(play({ mode: 'shanghai', rounds: 1 }, '1 0 0 / 1 0 0').draw, true);
});
test("Bob's 27: Abzug, Ausscheiden, Ende nach Bull", () => {
  assert.equal(play({ mode: 'bobs' }, '0 0 0').players[0].score, 25);
  assert.equal(play({ mode: 'bobs' }, 'D1 D1 0').players[0].score, 31);
  const solo = { mode: 'bobs', players: [{ name: 'A' }] };
  const s = play(solo, Array(5).fill('0 0 0').join(' / ')); // 27-2-4-6-8-10 = -3
  assert.equal(s.players[0].score, -3); assert.equal(s.phase, 'over');
  const full = []; for (let i = 1; i <= 20; i++) full.push(`D${i} D${i} D${i}`); full.push('Bull Bull Bull');
  assert.equal(play(solo, full.join(' / ')).players[0].score, 1437, 'bekannte Höchstpunktzahl');
});
test('Rückgängig über Spielerwechsel und Bots hinweg, Korrektur', () => {
  const cfg = { mode: 'x01', players: two };
  let e = undo(cfg, ev('T20 T20 T20 /'));
  assert.equal(replay(cfg, e).players[0].score, 381);
  const bot = { mode: 'x01', players: [{ name: 'A' }, { name: 'B', bot: 1 }] };
  assert.equal(undo(bot, ev('1 2 3 / 4 5 6 /')).length, 2);
  e = correct(cfg, ev('1 T20 T20'), 0, D('T20'));
  assert.equal(replay(cfg, e).players[0].score, 321);
  e = correct({ ...cfg, start: 60 }, ev('5 5 5'), 0, D('T20'));
  assert.equal(e.length, 1); assert.equal(replay({ ...cfg, start: 60 }, e).event, 'bust');
});
test('Bots beenden jeden Modus; Spielstärke steigt', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const mode of ['x01', 'cricket', 'clock', 'shanghai', 'bobs']) for (const cut of [false, true]) for (const b of BOTS) {
    const s = replay({ mode, cut, players: [{ bot: b.level }, { bot: b.level }] }, []);
    let n = 0; while (s.phase !== 'over' && n++ < 20000) apply(s, s.phase === 'throw' ? botThrow(s, rnd) : 'next');
    assert.equal(s.phase, 'over', mode + b.level);
  }
  let prev = 0;
  for (const b of BOTS) {
    let p = 0, d = 0;
    for (let i = 0; i < 300; i++) {
      const s = replay({ mode: 'x01', players: [{ bot: b.level }] }, []);
      while (s.phase !== 'over') apply(s, s.phase === 'throw' ? botThrow(s, rnd) : 'next');
      p += s.players[0].st.pts; d += s.players[0].st.darts;
    }
    const avg = p / d * 3; console.log('Bot', b.level, avg.toFixed(1)); assert.ok(avg > prev); prev = avg;
  }
});

test('Momente: 180, 9-Darter, Leg, Bust, Shanghai, 9 Marks', () => {
  const k = (cfg, str) => moment(play(cfg, str));
  const x1 = { mode: 'x01' };
  assert.equal(moment(x({}, 'T20 T20')), null);
  assert.equal(k(x1, 'T20 T20 T20').k, '180');
  assert.equal(k(x1, 'T20 T20 T20').nineOn, false);
  const run = 'T20 T20 T20 / 1 1 1 / T20 T20 T20';
  assert.equal(k(x1, run).nineOn, true);
  const nine = k(x1, run + ' / 1 1 1 / T20 T19 D12');
  assert.equal(nine.k, 'perfect'); assert.equal(nine.darts, 9); assert.equal(nine.finish, 141);
  assert.equal(k({ ...x1, start: 40 }, 'D20').k, 'match');
  assert.equal(k({ ...x1, start: 40, legs: 2 }, 'D20').k, 'leg');
  assert.equal(k({ ...x1, start: 40 }, 'T20').k, 'bust');
  assert.equal(k({ mode: 'shanghai' }, 'T1 1 D1').k, 'shanghai');
  assert.equal(k({ mode: 'cricket' }, 'T20 T19 T18').k, 'marks9');
});
test('Lieblings-Double wird bevorzugt, Weg bleibt gültig', () => {
  assert.equal(checkout(52, 3, 'double', 16).at(-1).n, 16);
  for (let r = 2; r <= 170; r++) { const c = checkout(r, 3, 'double', 16); if (c) assert.equal(c.reduce((a, d) => a + points(d), 0), r); }
});
