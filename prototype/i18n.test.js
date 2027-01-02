import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { L } from './i18n.js';
const dir = new URL('.', import.meta.url), src = readFileSync(new URL('i18n.js', dir), 'utf8').split('export const MODE_TEXT')[0];
test('Kein Text hat einen doppelten Namen', () => {
  const keys = [...src.matchAll(/(?:^|[ ,{])([A-Za-z]\w*): \[/gm)].map(m => m[1]); assert.ok(keys.length > 300);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
test('Jeder Text steht auf Deutsch und Englisch da und wird gefunden', () => {
  for (const [k, v] of Object.entries(L)) assert.equal(v.length, 2, k);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/(?<![\w.])t\('(\w+)'/g)) if (!m[1].endsWith('_')) assert.ok(L[m[1]], `${f}: ${m[1]}`);
});
