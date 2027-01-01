// Kommentare auf der Webseite: Punkt, Pfeil, Rahmen, Marker. Hängt an Elementen der App, damit Marken auf jeder Bildschirmgröße sitzen.
import { screenState, showScreen } from './app.js';
import { encode, decode, merge, thin } from './notes-codec.js';

const KEY = 'wurflinie-kommentare', scr = document.getElementById('screen'), app = document.getElementById('app');
const T = { open: ['Kommentieren', 'Comment'], pin: ['Punkt', 'Pin'], arrow: ['Pfeil', 'Arrow'], box: ['Rahmen', 'Frame'], mark: ['Marker', 'Marker'], hand: ['Bedienen', 'Use app'], goon: ['Weiter kommentieren', 'Keep commenting'], list: ['Liste', 'List'], close: ['Fertig', 'Done'], flip: ['Leiste verschieben', 'Move toolbar'],
  hpin: ['Tippe auf die Stelle, um die es geht', 'Tap the spot you mean'], harrow: ['Ziehe einen Pfeil zur Stelle', 'Drag an arrow to the spot'], hbox: ['Ziehe einen Rahmen auf', 'Drag a frame around it'], hmark: ['Übermale die Stelle mit dem Finger', 'Paint over the spot'],
  what: ['Was soll sich ändern?', 'What should change?'], name: ['Dein Name', 'Your name'], save: ['Speichern', 'Save'], cancel: ['Abbrechen', 'Cancel'], reply: ['Antworten', 'Reply'], rph: ['Deine Antwort', 'Your reply'], done: ['Erledigt', 'Done'], undone: ['Wieder öffnen', 'Reopen'], del: ['Löschen', 'Delete'], sure: ['Wirklich löschen', 'Really delete'],
  all: ['Kommentare', 'Comments'], none: ['Noch keine Kommentare. Wähle unten Punkt, Pfeil, Rahmen oder Marker und zeig, was du meinst.', 'No comments yet. Pick pin, arrow, frame or marker below and show what you mean.'], send: ['Kommentare senden', 'Send comments'], copy: ['Link kopieren', 'Copy link'], copied: ['Link kopiert', 'Link copied'],
  hint: ['Deine Kommentare stecken im Link. Erst wenn du ihn schickst, können andere sie sehen.', 'Your comments are inside the link. Others see them only once you send it.'], got: ['{0} neue Kommentare geladen', '{0} new comments loaded'], got1: ['1 neuer Kommentar geladen', '1 new comment loaded'], upd: ['Antworten aktualisiert', 'Replies updated'], old: ['Diese Kommentare hast du schon', 'You already have these comments'], bad: ['Dieser Kommentar-Link ist unvollständig', 'This comment link is incomplete'], away: ['Diese Ansicht gibt es bei dir gerade nicht. Die Marke lässt sich deshalb nicht zeigen.', 'You do not have this screen right now, so the mark cannot be shown.'], anon: ['Gast', 'Guest'], msg: ['Kommentare zur Dart-App', 'Comments on the darts app'], unsent: ['Noch nicht gesendet', 'Not sent yet'], prev: ['Vorheriger', 'Previous'], next: ['Nächster', 'Next'], link: ['Kopiere diesen Link', 'Copy this link'] };
const PLACE = { home: ['Startseite', 'Home'], game: ['Spiel', 'Game'], stats: ['Statistik', 'Stats'], coach: ['Coach', 'Coach'], train: ['Training', 'Practice'], profile: ['Profil', 'Profile'], setup: ['Spiel einrichten', 'Game setup'], cup: ['Kneipenmodus', 'Pub mode'], look: ['Design', 'Look'], sound: ['Sound', 'Sound'], flow: ['Spielablauf', 'Game flow'], people: ['Mitspieler', 'Players'], person: ['Profil bearbeiten', 'Edit profile'], data: ['Daten', 'Data'] };
const li = () => document.documentElement.lang === 'en' ? 1 : 0, t = (k, a) => T[k][li()].replace('{0}', a);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const ICON = { pin: 'M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12M12 9h.01', arrow: 'M5 19L19 5M9 5h10v10', box: 'M4 6h16v12H4z', mark: 'M4 20h7M14 4l6 6-9 9H7l-2-2v-4z', hand: 'M9 12V5a1.500 1.500 0 0 1 3 0v6M12 11V4a1.500 1.500 0 0 1 3 0v7M15 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2.500 7-6 7-3 0-4.500-1.500-6-4l-2-4c-.8-1.600 1.200-2.600 2.200-1.300L9 14', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', x: 'M6 6l12 12M18 6L6 18', chat: 'M4 5h16v11H11l-4.500 4V16H4zM12 8v5M9.500 10.500h5', flip: 'M12 4v16M7 9l5-5 5 5M7 15l5 5 5-5', back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', send: 'M4 12l16-8-5 16-3-7z' };
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');

let db = { notes: [], gone: [], name: '', dirty: false };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(o?.notes)) db = { ...db, ...o }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };

const root = document.createElement('div'); root.id = 'nt'; scr.append(root);
root.innerHTML = '<svg id="ntsvg" aria-hidden="true"></svg><div id="ntpins"></div><button id="ntfab"></button><div id="ntbar"></div><div id="ntcard"></div><div id="ntmsg" role="status"></div>';
const [svg, pins, fab, bar, card, msg] = root.children;
let on = false, tool = 'pin', top = false, draw = null, pend = null, open = null, panel = null, was = null, timer = 0, sure = false;

/* ---------- Geometrie ---------- */
const frame = () => { const r = scr.getBoundingClientRect(); return { r, k: r.width / scr.offsetWidth || 1, w: scr.offsetWidth, h: scr.offsetHeight }; };
const local = (e, f = frame()) => [(e.clientX - f.r.left) / f.k, (e.clientY - f.r.top) / f.k];
const rectOf = (el, f = frame()) => { const r = el.getBoundingClientRect(); return { x: (r.left - f.r.left) / f.k, y: (r.top - f.r.top) / f.k, w: r.width / f.k || 1, h: r.height / f.k || 1 }; };
const key = () => app.querySelector('.view')?.dataset.key || '';
/** Kleinstes Element, das die ganze Marke umfasst. Zeichnungen (SVG) gelten als ein Element. */
function anchor(p) {
  const f = frame(), xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
  let el = document.elementsFromPoint(f.r.left + (a + b) / 2 * f.k, f.r.top + (c + d) / 2 * f.k).find(e => app.contains(e)) || app;
  const s = el.closest('svg'); if (s && app.contains(s)) el = s;
  if (p.length > 2) for (; el !== app; el = el.parentNode) { const r = rectOf(el, f); if (a >= r.x - 6 && b <= r.x + r.w + 6 && c >= r.y - 6 && d <= r.y + r.h + 6) break; }
  const r = rectOf(el, f), path = []; for (let e = el; e !== app; e = e.parentNode) path.unshift([...e.parentNode.children].indexOf(e));
  return { path, pts: p.map((v, i) => i % 2 ? (v - r.y) / r.h : (v - r.x) / r.w), far: p.map((v, i) => i % 2 ? v / f.h : v / f.w) };
}
const find = n => { let e = app; for (const i of n.path) if (!(e = e.children[i])) return null; return e; };
const place = (n, f) => { const el = find(n), r = el && rectOf(el, f); return r ? n.pts.map((v, i) => i % 2 ? r.y + v * r.h : r.x + v * r.w) : n.far.map((v, i) => i % 2 ? v * f.h : v * f.w); };
const headAt = (n, p) => n.kind === 'box' ? [Math.min(p[0], p[2]), Math.min(p[1], p[3])] : [p[0], p[1]];

function shape(kind, p) {
  if (kind === 'pin') return '';
  if (kind === 'box') { const [a, b, c, d] = p, r = `x="${Math.min(a, c)}" y="${Math.min(b, d)}" width="${Math.abs(c - a)}" height="${Math.abs(d - b)}" rx="10"`; return `<rect class="nha" ${r}/><rect class="nln nfi" ${r}/>`; }
  if (kind === 'mark') { const d = 'M' + p.reduce((s, v, i) => s + (i ? i % 2 ? ' ' : 'L' : '') + v.toFixed(1), ''); return `<path class="nhl" d="${d}"/>`; }
  const [x, y, X, Y] = p, w = Math.atan2(Y - y, X - x), q = a => `${(X - 17 * Math.cos(w + a)).toFixed(1)} ${(Y - 17 * Math.sin(w + a)).toFixed(1)}`, d = `M${x} ${y}L${X} ${Y}M${q(.55)}L${X} ${Y}L${q(-.55)}`;
  return `<path class="nha" d="${d}"/><path class="nln" d="${d}"/>`;
}
const here = () => { const k = key(); return db.notes.filter(n => n.key === k); };
let last = '';
function paint() {
  if (!on) return;
  const f = frame(); let s = '', b = '';
  for (const n of here()) {
    const p = place(n, f), [x, y] = headAt(n, p), i = db.notes.indexOf(n) + 1, c = `${n.done ? ' ok' : ''}${open === n.id ? ' on' : ''}`;
    s += `<g class="nsh${c}">${shape(n.kind, p)}</g>`;
    b += `<button class="np${c}" data-n="${n.id}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" aria-label="${t('all')} ${i}: ${esc(n.text.slice(0, 80))}">${i}</button>`;
  }
  const cur = pend || draw; if (cur) { const p = pend ? place(pend, f) : draw.p; s += `<g class="nsh on">${shape(cur.kind, p)}</g>`; if (cur.kind === 'pin' || pend) { const [x, y] = headAt(cur, p); b += `<span class="np on" style="left:${x}px;top:${y}px">+</span>`; } }
  if (s + b === last) return; last = s + b; svg.innerHTML = s; pins.innerHTML = b;
}

/* ---------- Oberfläche ---------- */
const btn = (a, ic, x, o = '') => `<button data-n="${a}" ${o}>${ic ? icon(ic) : ''}${x ? `<span>${x}</span>` : ''}</button>`;
const when = d => new Date(d).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'short' });
const who = n => esc(n || t('anon')), where = n => (PLACE[n.scr.sub] || PLACE[n.scr.view] || PLACE.home)[li()];
const field = (id, ph) => `<textarea id="${id}" rows="3" maxlength="1500" placeholder="${ph}" aria-label="${ph}"></textarea>`;
const nameField = () => `<input id="ntname" type="text" maxlength="40" autocomplete="off" placeholder="${t('name')}" aria-label="${t('name')}" value="${esc(db.name)}">`;
function ui() {
  root.className = (on ? 'on ' : '') + (top ? 'ntop ' : '') + (tool === 'hand' ? 'use ' : '') + (on && tool !== 'hand' && !panel ? 'aim' : '');
  fab.innerHTML = icon('chat') + (db.notes.length ? `<b>${db.notes.length}</b>` : ''); fab.setAttribute('aria-label', t('open'));
  bar.innerHTML = !on ? '' : tool === 'hand' ? `<div class="nh">${btn('tool:pin', 'chat', t('goon'), 'class="ngo"')}${btn('flip', 'flip', '', `aria-label="${t('flip')}"`)}${btn('close', '', t('close'), 'class="nd"')}</div>` : `<div class="nh"><span>${t('h' + tool)}</span>${btn('flip', 'flip', '', `aria-label="${t('flip')}"`)}${btn('close', '', t('close'), 'class="nd"')}</div><div class="nt5" role="group">${['pin', 'arrow', 'box', 'mark', 'hand'].map(k => btn('tool:' + k, k, t(k), `aria-pressed="${tool === k}"`)).join('')}${btn('list', 'list', `${t('list')}${db.notes.length ? ' ' + db.notes.length : ''}`, db.dirty ? 'class="dirty"' : '')}</div>`;
  let h = ''; const n = db.notes.find(n => n.id === open);
  if (panel === 'new') h = `<h3>${t('what')}</h3>${field('nttext', t('what'))}${nameField()}<div class="n2">${btn('cancel', '', t('cancel'))}${btn('save', '', t('save'), 'class="go"')}</div>`;
  if (panel === 'note' && n) { const i = db.notes.indexOf(n);
    h = `<div class="nc"><b>${i + 1}</b><span><strong>${who(n.name)}</strong><small>${where(n)}, ${when(n.at)}</small></span>${btn('step:-1', 'back', '', `aria-label="${t('prev')}"`)}${btn('step:1', 'fwd', '', `aria-label="${t('next')}"`)}${btn('cancel', 'x', '', `aria-label="${t('close')}"`)}</div>
    ${n.key !== key() ? `<p class="aw">${t('away')}</p>` : ''}<p class="tx">${esc(n.text)}</p>${n.replies.map(r => `<div class="re"><strong>${who(r.name)}</strong><p class="tx">${esc(r.text)}</p></div>`).join('')}
    <textarea id="ntre" rows="1" maxlength="1500" placeholder="${t('rph')}" aria-label="${t('rph')}"></textarea>${db.name ? '' : nameField()}<div class="n3">${btn('reply', '', t('reply'), 'class="go"')}${btn('done', '', t(n.done ? 'undone' : 'done'))}${btn('del', '', t(sure ? 'sure' : 'del'), sure ? 'class="bad"' : '')}</div>`; }
  if (panel === 'list') h = `<div class="nc"><span><h3>${t('all')}</h3></span>${btn('cancel', 'x', '', `aria-label="${t('close')}"`)}</div>${db.notes.length ? `<div class="nl">${db.notes.map((n, i) => `<button data-n="${n.id}"${n.done ? ' class="ok"' : ''}><b>${i + 1}</b><span><strong>${esc(n.text)}</strong><small>${who(n.name)}, ${where(n)}${n.replies.length ? ` · ${n.replies.length} ↩` : ''}</small></span></button>`).join('')}</div><p class="hi">${db.dirty ? `<strong>${t('unsent')}.</strong> ` : ''}${t('hint')}</p><div class="n2">${btn('copy', '', t('copy'))}${btn('send', 'send', t('send'), 'class="go"')}</div>` : `<p class="hi">${t('none')}</p>`}`;
  if (panel === 'url') h = `<div class="nc"><span><h3>${t('link')}</h3></span>${btn('cancel', 'x', '', `aria-label="${t('close')}"`)}</div><textarea id="nturl" rows="4" readonly aria-label="${t('link')}">${esc(url)}</textarea>`;
  card.innerHTML = h; card.className = h ? 'show' + (panel === 'new' || panel === 'note' ? low() ? ' up' : '' : ' big') : '';
  last = ''; paint();
}
/** Liegt die Marke unten, erscheint die Karte oben, damit sie nichts verdeckt. */
const low = () => { const n = pend || db.notes.find(n => n.id === open), f = frame(); if (!n) return false; const p = place(n, f), y = p.filter((_, i) => i % 2); return (Math.min(...y) + Math.max(...y)) / 2 > f.h * .46; };
let mt = 0; const say = x => { msg.textContent = x; msg.className = 'show'; clearTimeout(mt); mt = setTimeout(() => { msg.className = ''; }, 2600); };

/* ---------- Ablauf ---------- */
function start() { if (on) return; on = true; was = screenState(); tool = 'pin'; timer = setInterval(paint, 200); ui(); }
function stop() { on = false; clearInterval(timer); pend = draw = open = panel = null; const w = was; was = null; svg.innerHTML = pins.innerHTML = last = ''; if (w && moved) showScreen(w); moved = false; ui(); }
let moved = false;
/** Rollt nur die Bereiche der App, nie den Handyrahmen selbst. */
function reveal(el) {
  const f = frame();
  for (let p = el.parentNode; p && p !== app.parentNode; p = p.parentNode) {
    const s = getComputedStyle(p), a = rectOf(el, f), b = rectOf(p, f);
    if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight) p.scrollTop += a.y + a.h / 2 - b.y - b.h * .42;
    if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth) p.scrollLeft += a.x + a.w / 2 - b.x - b.w / 2;
  }
}
function show(id) {
  const n = db.notes.find(n => n.id === id); if (!n) return; if (!on) start();
  open = id; pend = null; sure = false; panel = 'note';
  if (n.key !== key()) { moved = true; showScreen(n.scr); }
  const el = find(n); if (el && n.key === key()) { const a = rectOf(el), f = frame(), y = place(n, f)[1]; if (a.h < f.h * .8 ? a.y < 60 || a.y + a.h > f.h - 90 || a.x < 0 || a.x + a.w > f.w : y < 60 || y > f.h - 90) reveal(el); }
  ui(); setTimeout(() => open === id && paint(), 420);
}
const val = id => document.getElementById(id)?.value.trim() || '';
const keepName = () => { const e = document.getElementById('ntname'); if (e) db.name = e.value.trim().slice(0, 40); };
let url = '';
const makeUrl = async () => { url = location.origin + location.pathname + '#k=' + await encode(db.notes); return url; };
const sent = () => { db.dirty = false; save(); ui(); };
const copy = async () => { const p = makeUrl(); // Safari erlaubt Kopieren nur direkt beim Antippen, darum das Versprechen übergeben
  try { if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': p.then(u => new Blob([u], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await p); say(t('copied')); sent(); }
  catch { await p; panel = 'url'; db.dirty = false; save(); ui(); document.getElementById('nturl').select(); } };
const DO = {
  close: stop, flip() { top = !top; ui(); }, list() { pend = open = null; panel = panel === 'list' ? null : 'list'; if (panel) makeUrl(); ui(); },
  tool(k) { tool = k; pend = open = panel = null; ui(); }, cancel() { pend = open = panel = null; sure = false; ui(); },
  save() {
    const x = val('nttext'); if (!x) return document.getElementById('nttext').focus();
    keepName(); const d = Date.now(); db.notes.push({ ...pend, id: uid(), name: db.name, at: d, upd: d, text: x, done: false, replies: [] });
    db.dirty = true; pend = panel = null; save(); ui();
  },
  reply() { const n = db.notes.find(n => n.id === open), x = val('ntre'); if (!x) return document.getElementById('ntre').focus(); keepName(); n.replies.push({ id: uid(), name: db.name, at: Date.now(), text: x }); db.dirty = true; save(); ui(); },
  done() { const n = db.notes.find(n => n.id === open); n.done = !n.done; n.upd = Date.now(); db.dirty = true; save(); ui(); },
  del() { if (!sure) { sure = true; const x = val('ntre'); ui(); document.getElementById('ntre').value = x; return; } db.notes = db.notes.filter(n => n.id !== open); db.gone = [...db.gone, open].slice(-300); open = panel = null; sure = false; save(); ui(); },
  step(d) { const l = db.notes, i = l.findIndex(n => n.id === open); show(l[(i + +d + l.length) % l.length].id); },
  copy,
  async send() { if (!navigator.share || !url) return copy(); try { await navigator.share({ title: t('msg'), text: t('msg'), url }); sent(); } catch (e) { if (e.name !== 'AbortError') copy(); } },
};
root.addEventListener('click', e => {
  msg.className = '';
  if (e.target.closest('#ntfab')) return start();
  const a = e.target.closest('[data-n]')?.dataset.n; if (!a) return; const [k, v] = a.split(':');
  if (Object.hasOwn(DO, k)) DO[k](v); else show(a);
});

svg.addEventListener('pointerdown', e => {
  if (!on || tool === 'hand' || panel || e.button) return; e.preventDefault(); svg.setPointerCapture(e.pointerId);
  draw = { id: e.pointerId, kind: tool, p: local(e) }; if (tool !== 'pin') draw.p = [...draw.p, ...draw.p]; paint();
});
// Sonst schickt das Handy nach dem Tippen noch einen Klick hinterher, der die App darunter trifft
for (const k of ['touchstart', 'touchend']) svg.addEventListener(k, e => e.preventDefault(), { passive: false });
svg.addEventListener('pointermove', e => {
  if (draw?.id !== e.pointerId) return; const [x, y] = local(e), p = draw.p;
  if (draw.kind === 'mark') p.push(x, y); else draw.p = draw.kind === 'pin' ? [x, y] : [p[0], p[1], x, y]; paint();
});
svg.addEventListener('pointerup', e => {
  if (draw?.id !== e.pointerId) return; let { kind, p } = draw; draw = null; const f = frame();
  const xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2), size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (kind !== 'pin' && size < 14) { kind = 'pin'; p = p.slice(0, 2); } // nur getippt: Punkt setzen
  p = p.map((v, i) => Math.max(0, Math.min(i % 2 ? f.h : f.w, v))); if (kind === 'mark') p = thin(p);
  pend = { kind, key: key(), scr: screenState(), ...anchor(p) }; open = null; panel = 'new'; ui(); document.getElementById('nttext').focus({ preventScroll: true });
});
svg.addEventListener('pointercancel', () => { draw = null; paint(); });
svg.addEventListener('wheel', e => { const p = app.querySelector('.page'); if (p) { p.scrollTop += e.deltaY; paint(); } }, { passive: true });
root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') panel ? DO.cancel() : stop(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && panel === 'new') DO.save(); });
app.addEventListener('scroll', paint, { capture: true, passive: true }); addEventListener('resize', () => on && ui());
new MutationObserver(() => { if (!on) fab.setAttribute('aria-label', t('open')); }).observe(document.documentElement, { attributeFilter: ['lang'] });

async function load() {
  if (!location.hash.startsWith('#k=')) return;
  const got = await decode(location.hash.slice(3)); history.replaceState(history.state, '', location.pathname + location.search);
  if (!got.length) return say(t('bad'));
  const had = new Set(db.notes.map(n => n.id)), re = n => n.reduce((a, x) => a + x.replies.length + x.upd, 0), old = re(db.notes); db.notes = merge(db.notes, got, db.gone); save();
  const fresh = db.notes.filter(n => !had.has(n.id)).length; start(); panel = 'list'; ui();
  if (fresh) say(fresh === 1 ? t('got1') : t('got', fresh)); else say(t(re(db.notes) === old ? 'old' : 'upd'));
}
addEventListener('hashchange', load);
ui(); load();
