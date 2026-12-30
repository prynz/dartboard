import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, THEMES, BOARDS } from './archiv.js';
import * as live from '../design.js';
import { LOOKS as NOW } from '../looks.js';
test('Archivierte Designs sind vollständig und nicht mehr in der App', () => {
  assert.deepEqual(Object.keys(LOOKS), ['original', 'matchday', 'athlet', 'glas']);
  for (const [id, x] of Object.entries(LOOKS)) {
    assert.ok(!NOW[id]); assert.equal(typeof x.home, 'function');
    assert.ok(THEMES[x.theme] || live.THEMES[x.theme]); assert.ok(BOARDS[x.board] || live.BOARDS[x.board]);
  }
});
