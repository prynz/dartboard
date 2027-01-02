import test from 'node:test';
import assert from 'node:assert/strict';
import { pdf } from './pdf.js';
test('PDF: Verweise zeigen auf die Objekte, das Bild steht unverändert darin', () => {
  const jpg = Uint8Array.from({ length: 999 }, (_, i) => i % 256), b = Buffer.from(pdf(jpg, 10, 20)), s = b.toString('latin1'), x = +s.match(/startxref\n(\d+)/)[1];
  assert.equal(s.slice(x, x + 4), 'xref');
  const offs = [...s.slice(x).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => +m[1]); assert.equal(offs.length, 5);
  offs.forEach((o, i) => assert.ok(s.startsWith(`${i + 1} 0 obj`, o)));
  const k = b.indexOf('stream\n', offs[4]) + 7; assert.deepEqual(new Uint8Array(b.subarray(k, k + 999)), jpg); assert.match(s, /\/Width 10\/Height 20/);
});
