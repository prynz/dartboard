import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, BOARDS, inks, inkOn, contrast } from './design.js';
const ok = (a, b, min, what) => assert.ok(contrast(a, b) >= min, `${what}: ${contrast(a, b).toFixed(2)}`);
test('Zahlen sind auf jeder Scheibe lesbar (mind. 4,5:1)', () => {
  for (const [id, b] of Object.entries(BOARDS)) for (const k of ['s', 'd', 't', 'b']) b[k].forEach((c, i) => ok(c, inks(b, k)[i], 4.5, `${id}.${k}${i}`));
  for (const [id, b] of Object.entries(BOARDS)) ok(b.rim, inkOn(b.rim), 4.5, id + '.rim');
});
test('Texte sind in jedem App-Design lesbar (mind. 4,5:1)', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    for (const f of ['bg', 'up', 'up2']) for (const x of ['ink', 'dim']) ok(t[f], t[x], 4.5, `${id} ${x}/${f}`);
    for (const x of ['good', 'bad']) ok(t.bg, t[x], 4.5, `${id} ${x}/bg`);
    ok(t.acc, inkOn(t.acc), 4.5, id + ' acc'); ok(t.go, inkOn(t.go), 4.5, id + ' go');
  }
});
