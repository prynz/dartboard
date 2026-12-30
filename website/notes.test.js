import test from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode, merge, thin } from './notes-codec.js';
const note = (o = {}) => ({ id: 'abc123', name: 'Tom', at: 1000, upd: 1000, kind: 'arrow', key: 'home-poster', scr: { look: 'poster', view: 'home', sub: '', mode: 'x01' }, path: [0, 1, 2], pts: [.1, .2, .5, -.25], far: [.1, .2, .3, .4], text: 'Größer 🎯\n<b>', done: false, replies: [{ id: 'rrrr1', name: 'Mia', at: 2000, text: 'ja' }], ...o });
test('Kommentar übersteht den Weg durch den Link', async () => { const n = [note(), note({ id: 'zzzz9', kind: 'pin', pts: [.5, .5], far: [.5, .5] })]; assert.deepEqual(await decode(await encode(n)), n); });
test('Kaputte und manipulierte Links richten nichts an', async () => {
  for (const s of ['', 'z', 'zAAAA', 'j!!!', 'x123', null, 'j' + btoa('{"a":1}'), 'j' + btoa('[1,[null,1,[],["x"]]]')]) assert.deepEqual(await decode(s), []);
  const raw = v => 'j' + Buffer.from(JSON.stringify([1, [v]])).toString('base64url'), ok = ['abc123', 'T', 1, 1, 0, 'home', ['poster', 'home', '', 'x01'], [0], [1, 1], [1, 1], 't', 0, []];
  assert.equal((await decode(raw(ok))).length, 1);
  for (const [i, v] of [[0, '"><img>'], [4, 9], [8, [1]], [8, ['a', 'b']], [9, []]]) assert.equal((await decode(raw(ok.with(i, v)))).length, 0);
  assert.equal((await decode(raw(ok.with(5, '"]<x'))))[0].key, ''); assert.equal((await decode(raw(ok.with(10, 'x'.repeat(9999)))))[0].text.length, 1500);
});
test('Zusammenführen: neuer Stand gewinnt, Antworten beider bleiben, Gelöschtes kommt nicht zurück', () => {
  const m = merge([note()], [note({ upd: 3000, done: true, replies: [{ id: 'ssss2', name: 'Jo', at: 1500, text: 'nein' }] }), note({ id: 'weg00' })], ['weg00']);
  assert.equal(m.length, 1); assert.equal(m[0].done, true); assert.deepEqual(m[0].replies.map(r => r.id), ['ssss2', 'rrrr1']);
});
test('Lange Freihandlinie wird kurz und behält die Enden', () => { const p = Array.from({ length: 900 }, (_, i) => [i, 40 * Math.sin(i / 9)]).flat(), q = thin(p); assert.ok(q.length <= 120); assert.deepEqual([q[0], q[1]], [p[0], p[1]]); assert.deepEqual(q.slice(-2), p.slice(-2)); });
