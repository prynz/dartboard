// Kleinstes PDF: eine A4-Seite, die ein JPEG randlos zeigt. Kommt ohne fremde Bibliothek aus.
export function pdf(jpeg, w, h) {
  const enc = new TextEncoder(), parts = [], at = []; let n = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; };
  const obj = (i, head, data) => { at[i] = n; put(`${i} 0 obj\n${head}`); if (data) { put('\nstream\n'); put(data); put('\nendstream'); } put('\nendobj\n'); };
  const page = 'q 595.28 0 0 841.89 0 0 cm /B Do Q';
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</B 5 0 R>>>>/Contents 4 0 R>>');
  obj(4, `<</Length ${page.length}>>`, page);
  obj(5, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>`, jpeg);
  const x = n; put(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  const out = new Uint8Array(n); let p = 0; for (const b of parts) { out.set(b, p); p += b.length; } return out;
}
