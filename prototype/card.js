// Ergebnisbild zum Teilen, auf dem Gerät gezeichnet. Formate: post 4:5, story 9:16.
import { ORDER } from './engine.js';
import { inks } from './design.js';
import { dart, spot } from './hero.js';

export const FORMATS = { post: [1080, 1350], story: [1080, 1920] };
const PAD = 72;

const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Foto aus der Kamera: richtig gedreht und höchstens 1920 Pixel groß. */
export async function photo(file) {
  const url = URL.createObjectURL(file);
  try {
    const i = await load(url), k = Math.min(1, 1920 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
    if (!i.naturalWidth) return null;
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

function board(c, cx, cy, R, b) {
  const seg = (i, r0, r1, f) => { const a = (i - .5) * Math.PI / 10 - Math.PI / 2, e = a + Math.PI / 10; c.beginPath(); c.arc(0, 0, r1, a, e); c.arc(0, 0, r0, e, a, true); c.closePath(); c.fillStyle = f; c.fill(); c.stroke(); };
  const disc = (r, f) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = f; c.fill(); c.stroke(); };
  c.save(); c.translate(cx, cy); c.scale(R / 500, R / 500); c.strokeStyle = b.line; c.lineWidth = 3; disc(498, b.rim);
  ORDER.forEach((n, i) => { const k = i % 2; seg(i, 74, 232, b.s[k]); seg(i, 232, 288, b.t[k]); seg(i, 288, 378, b.s[k]); seg(i, 378, 432, b.d[k]); });
  disc(74, b.b[1]); disc(32, b.b[0]); c.restore();
}

/** Scheibe auf Strahlen bis zur Kante `edge`; der letzte Dart liegt mittig zwischen `from` und `edge`. */
async function scene(c, W, edge, R, from, darts, o) {
  const C = o.colors, cx = W / 2, ds = (darts || []).filter(d => d.n), mid = (from + edge) / 2;
  // Ausschnitt so legen, dass der letzte Dart zu sehen ist
  const last = ds.at(-1), cy = edge < from + 200 || !last ? edge * .75 : mid - (spot(last, ds.length - 1)[1] - 500) / 500 * R;
  c.save(); c.beginPath(); c.rect(0, 0, W, edge); c.clip(); c.fillStyle = C.acc; c.fillRect(0, 0, W, edge);
  c.fillStyle = '#ffffff'; c.globalAlpha = .16; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 2400, a, a + Math.PI / 12); c.fill(); } c.globalAlpha = 1;
  board(c, cx, cy, R, o.board);
  const b = o.board, rim = inks({ ...b, s: [b.rim, b.rim], ink: undefined }, 's')[0]; c.font = `${o.numWeight} ${R * .115}px ${o.num}`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = rim;
  ORDER.forEach((n, i) => { const a = i * Math.PI / 10, r = R * .932; c.fillText(n, cx + r * Math.sin(a), cy - r * Math.cos(a)); });
  if (ds.length) { // Die letzten Darts stecken dort, wo sie getroffen haben
    const TURN = [-38, 24, 58], col = [['#e4573d', '#a83524'], ['#ffffff', '#c9cfca'], ['#e4573d', '#a83524']];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(4 * R)}" height="${Math.round(4 * R)}" viewBox="-500 -500 2000 2000"><style>.sh{display:none}</style>${ds.map((d, i) => dart(...spot(d, i), TURN[i], ...col[i], i)).join('')}</svg>`;
    const pic = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)).catch(() => null);
    if (pic) c.drawImage(pic, cx - 2 * R, cy - 2 * R, 4 * R, 4 * R);
  }
  c.restore();
}

/** m: {kicker, title, sub, stats: [[Wert, Name]], rows: [[Rang, Name, Wert]], darts, brand, date}; o: {colors, board, logo, photo, num, body, upper} */
export async function drawCard(format, m, o) {
  const [W, H] = FORMATS[format], cv = document.createElement('canvas'), c = cv.getContext('2d'), C = o.colors; cv.width = W; cv.height = H;
  await Promise.all([document.fonts.load(`80px ${o.num}`, 'Aä1'), document.fonts.load(`600 30px ${o.body}`, 'Aä1'), document.fonts.load(`700 30px ${o.body}`, 'Aä1')]).catch(() => {});
  const numW = o.numWeight, up = s => o.upper ? s.toUpperCase() : s, font = (w, px, f) => { c.font = `${w} ${px}px ${f}`; };
  const fit = (s, max, px, w, f) => { do font(w, px, f); while (c.measureText(s).width > max && (px -= 2) > 20); return px; };
  const text = (s, x, y, col, align = 'left') => { c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const list = m.rows || [], stats = m.stats || [], lineH = list.length > 5 ? 84 : 96;
  // Höhe des Textblocks von unten her
  const foot = H - (format === 'story' ? 150 : 76), blockRows = list.length * lineH, statH = stats.length ? 170 : 0;
  const titlePx = fit(up(m.title), W - 2 * PAD, list.length > 5 ? 150 : o.photo ? 180 : 250, numW, o.num), subH = m.sub ? 74 : 0;
  const top = foot - 90 - blockRows - statH - subH - titlePx * .98 - 64; // Oberkante der kleinen Zeile über dem Titel

  const headY = format === 'story' ? 150 : 56;
  c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
  if (o.photo) {
    const p = o.photo, k = Math.max(W / p.width, H / p.height), w = p.width * k, h = p.height * k;
    c.drawImage(p, (W - w) / 2, (H - h) * .25, w, h);
    const g = c.createLinearGradient(0, top - 130, 0, top + 110); g.addColorStop(0, C.bg + '00'); g.addColorStop(1, C.bg + 'f2'); c.fillStyle = g; c.fillRect(0, top - 130, W, H);
  } else {
    await scene(c, W, top - 46, 480, headY + 160, m.darts, o);
  }

  // Kopf: Logo oder Name der Kneipe links, Datum rechts
  const chip = (x, w, h) => { c.fillStyle = C.bg; c.beginPath(); c.roundRect(x, headY, w, h, 28); c.fill(); };
  let x = PAD;
  if (o.logo) { const k = Math.min(200 / o.logo.width, 92 / o.logo.height), w = o.logo.width * k, h = o.logo.height * k; chip(x, w + 40, 124); c.drawImage(o.logo, x + 20, headY + (124 - h) / 2, w, h); x += w + 56; }
  font(700, 32, o.body); const dw = c.measureText(m.date).width; chip(W - PAD - dw - 48, dw + 48, 70); text(m.date, W - PAD - 24, headY + 46, C.ink, 'right');
  if (m.brand) { const max = W - PAD - dw - 48 - 24 - x - 48; fit(m.brand, max, 36, 700, o.body); const w = c.measureText(m.brand).width; chip(x, w + 48, 70); text(m.brand, x + 24, headY + 47, C.ink); }

  // Textblock
  let y = top; fit(m.kicker, W - 2 * PAD, 38, 700, o.body); text(m.kicker, PAD, y + 38, C.acc); y += 64 + titlePx * .98;
  font(numW, titlePx, o.num); text(up(m.title), PAD - titlePx * .02, y, C.ink);
  if (m.sub) { y += subH; fit(m.sub, W - 2 * PAD, 46, 600, o.body); text(m.sub, PAD, y, C.ink); }
  y += 20;
  for (const [rank, name, val] of list) {
    y += lineH; const first = String(rank) === '1', base = y - lineH * .3;
    font(numW, 54, o.num); text(String(rank), PAD, base, first ? C.acc : C.dim); text(String(val), W - PAD, base, first ? C.acc : C.ink, 'right'); const vw = c.measureText(String(val)).width;
    fit(name, W - 2 * PAD - 90 - vw - 30, 46, 700, o.body); text(name, PAD + 84, base, C.ink);
    c.fillStyle = C.up2; c.fillRect(PAD, y - 3, W - 2 * PAD, 2);
  }
  if (stats.length) stats.slice(0, 3).forEach(([v, l], i) => { const w = (W - 2 * PAD - 40) / 3, sx = PAD + i * (w + 20); fit(String(v), w - 10, 92, numW, o.num); text(String(v), sx, y + 112, C.acc); fit(l, w - 6, 30, 600, o.body); text(l, sx, y + 156, C.dim); });
  font(600, 28, o.body); text('Wurflinie Dartzähler', PAD, foot, C.dim);
  return new Promise(r => cv.toBlob(r, o.photo ? 'image/jpeg' : 'image/png', .9));
}

/** Aushang in A4 (200 dpi). m: {title, when, time, note, table: {name, rows}, brand}; o wie oben, light = tintensparend. */
export const A4 = [1654, 2339];
export async function drawPoster(m, o) {
  const [W, H] = A4, P = 120, cv = document.createElement('canvas'), c = cv.getContext('2d'), T = o.colors; cv.width = W; cv.height = H;
  const C = o.light ? { bg: '#ffffff', ink: '#111111', dim: '#555555', up2: '#cccccc', acc: '#ffffff', hi: '#111111' } : { ...T, hi: T.acc };
  await Promise.all([document.fonts.load(`80px ${o.num}`, 'Aä1'), document.fonts.load(`600 30px ${o.body}`, 'Aä1'), document.fonts.load(`700 30px ${o.body}`, 'Aä1')]).catch(() => {});
  const font = (w, px, f) => { c.font = `${w} ${px}px ${f}`; }, up = s => o.upper ? s.toUpperCase() : s;
  const fit = (s, max, px, w, f) => { do font(w, px, f); while (c.measureText(s).width > max && (px -= 2) > 24); return px; };
  const text = (s, x, y, col, align = 'left') => { c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const wrap = (s, max) => { const out = []; let l = ''; for (const w of s.split(/\s+/)) { const n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > max) { out.push(l); l = w; } else l = n; } return l ? [...out, l] : out; };
  const rows = m.table?.rows || [], max = W - 2 * P, titlePx = fit(up(m.title), max, 400, o.numWeight, o.num);
  const whenPx = m.when ? fit(up(m.when), max, 150, o.numWeight, o.num) : 0, timePx = m.time ? 110 : 0;
  font(600, 56, o.body); const notes = wrap(m.note, max).slice(0, 3);
  const foot = H - 90, tableH = rows.length ? 150 + rows.length * 84 : 0, top = foot - 80 - tableH - notes.length * 74 - (notes.length ? 30 : 0) - timePx * 1.25 - whenPx * 1.2 - titlePx * 1.02;
  c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
  const head = 80, edge = Math.max(560, top - 20); await scene(c, W, edge, rows.length ? 640 : 740, head + 240, [{ n: 20, m: 3 }, { n: 20, m: 3 }, { n: 20, m: 3 }], { ...o, colors: C });
  if (o.light) { c.fillStyle = C.ink; c.fillRect(P, edge, max, 8); }
  let x = P; const chip = (w, h, f = C.bg) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, head, w, h, 40); c.fill(); };
  if (o.logo) { const k = Math.min(360 / o.logo.width, 170 / o.logo.height), w = o.logo.width * k, h = o.logo.height * k; chip(w + 70, 220, T.bg); c.drawImage(o.logo, x + 35, head + (220 - h) / 2, w, h); x += w + 100; }
  if (m.brand) { fit(m.brand, W - P - x - 90, 68, 700, o.body); chip(c.measureText(m.brand).width + 90, 128); text(m.brand, x + 45, head + 86, C.ink); }
  let y = Math.max(top, edge + 20) + titlePx * .95; font(o.numWeight, titlePx, o.num); text(up(m.title), P - titlePx * .02, y, C.ink);
  if (m.when) { y += whenPx * 1.2; font(o.numWeight, whenPx, o.num); text(up(m.when), P, y, C.hi); }
  if (m.time) { y += timePx * 1.25; font(o.numWeight, timePx, o.num); text(up(m.time), P, y, C.ink); }
  if (notes.length) { y += 20; font(600, 56, o.body); for (const l of notes) { y += 74; text(l, P, y, C.ink); } }
  if (rows.length) {
    y += 110; fit(m.table.name, max, 46, 700, o.body); text(m.table.name, P, y, o.light ? C.dim : C.hi); y += 10;
    for (const [rank, name, val] of rows) { y += 84; const b = y - 22; font(o.numWeight, 58, o.num); text(String(rank), P, b, C.dim); text(String(val), W - P, b, C.ink, 'right'); fit(name, max - 260, 50, 700, o.body); text(name, P + 110, b, C.ink); c.fillStyle = C.up2; c.fillRect(P, y, max, 2); }
  }
  font(600, 32, o.body); text('Wurflinie Dartzähler', P, foot, C.dim);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
}
