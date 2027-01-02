import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.CSS = { supports: () => true }; globalThis.matchMedia = () => ({ matches: false });
const { phase, steer } = await import('./scroll.js');
test('Elemente sind unten und oben draußen weg, dazwischen ganz da', () => {
  assert.equal(phase(800, 200, 800), -1); assert.equal(phase(500, 200, 800), 0); assert.equal(phase(-200, 200, 800), 1); assert.equal(phase(-140, 200, 800), .5);
  assert.equal(phase(770, 30, 800), 0); assert.equal(phase(-500, 2000, 800), 0);
});
test('Navigation weicht beim Runterscrollen und kommt beim Hochscrollen und am Ende zurück', () => {
  const s = { y: 0, sum: 0, down: false }, go = (...ys) => ys.map(y => steer(s, y, 1000)).at(-1);
  assert.equal(go(20, 50), false); assert.equal(go(80, 100), true); assert.equal(go(95, 92), true); assert.equal(go(80), false); assert.equal(go(85), false); assert.equal(go(200, 990), false);
});
