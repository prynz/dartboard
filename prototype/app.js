import { NUM } from './caller/numbers.js';
import { ORDER, CRICKET, MISS, BOTS, points, label, replay, undo, correct, suggest, checkout, botThrow, moment, apply } from './engine.js';
import { THEMES, BOARDS, COLORS, inks, inkOn, themeCss } from './design.js';
import { state, gameTries, analyse, ranking, plan, coDouble, costs, streak, week, rateOf, sample, dayKey, SURE } from './coach.js';
import { create as newCup, view as cupView, setResult, clearResult, fromGame, MAX as CUP_MAX } from './cup.js';
import { cupUi } from './cupui.js';
import { PAGES, LOOKS, art, useLook, heroCard, heroAgain } from './looks.js';
import { HEROES, dart } from './hero.js';
import { scrolling } from './scroll.js';
import { fanSync, fanPick, fanDrag } from './fan.js';
import { L, MODE_TEXT } from './i18n.js';
import { Sound } from './audio.js';
import { isIOS, Speaker } from './ios.js';
import { sync as syncNight, table as seasonTable, places, rename as renameGuest, key as guestKey } from './season.js';
import { drawCard, drawPoster, photo, A4 } from './card.js';
import { pdf } from './pdf.js';
import { pack, unpack, fileName, MAX_BYTES } from './backup.js';

/* ---------- Daten ---------- */
const BOT_AVG = [10, 17, 27, 42, 68];
const NAMES = { x01: 'X01', cricket: 'Cricket', clock: 'Around the Clock', shanghai: 'Shanghai', bobs: "Bob's 27" };
const KEY = 'wurflinie-v1';
const MOODS = {
  calm: { hit: true, caller: true, crowd: false, amb: 0, chant: false },
  pub: { hit: true, caller: true, crowd: true, amb: .35, chant: false },
  arena: { hit: true, caller: true, crowd: true, amb: .6, chant: true },
};
const d = t => t[0] === 'T' ? { n: +t.slice(1), m: 3 } : { n: +t, m: 1 };
/** Beispielspiel: nur für Kommentare zur Spielansicht, wenn hier noch keins läuft. Ungespielt verschwindet es wieder. */
const example = () => ({ cfg: { mode: 'x01', start: 501, in: 'single', out: 'double', legs: 3, sets: 1, demo: true, players: [{ name: 'Mia' }, { name: 'Jonas' }] },
    ev: 'T20 20 5 / 20 T19 1 / T20 T20 20 / T20 20 20 / 20 T20 1 / T19 19 7 / 20 T20'.split(' ').map(t => t === '/' ? 'next' : d(t)) });
const untouched = g => !!g?.cfg?.demo && JSON.stringify(g.ev) === JSON.stringify(example().ev);
const defaults = () => ({
  look: 'poster', looks: {}, values: true, auto: false, view: 'home', sub: null,
  people: [{ name: 'Mia', color: COLORS[0], nick: '' }, { name: 'Jonas', color: COLORS[1], nick: '' }],
  set: { lang: /^en/i.test(navigator.language || '') ? 'en' : 'de', theme: 'market', board: 'market', hand: 'right', fav: 0, hint: true, own: true, vib: true, on: true, vol: .7, callLang: 'en', hero: 'walk', big: true, tileLook: 'tint', ...MOODS.calm },
  setup: { mode: 'x01', start: 501, in: 'single', out: 'double', legs: 1, sets: 1, cut: false, field: 'any', rounds: 7, players: [{ name: 'Mia' }, { name: 'Jonas' }] },
  game: null,
  history: [],
  coach: { min: 10, sessions: [], run: null, demo: false },
  cup: null, cupSetup: { name: '', format: 'ko', mode: 'x01', start: 501, out: 'double', legs: 2, third: false, season: true, players: [] },
  pub: { name: '', logo: '', next: { title: '', date: '', time: '20:00', note: '', table: true } }, seasons: [{ id: Date.now(), name: `${/^en/i.test(navigator.language || '') ? 'Season' : 'Saison'} ${new Date().getFullYear()}`, best: 0, nights: [] }],
});
let store = defaults();
const load = o => {
  if (!o?.setup) return;
  const base = defaults();
  // Stand der ersten Prototyp-Version: nur Namen, keine Profile
  if (!o.people) o.people = (o.names || []).map((name, i) => ({ name, color: COLORS[i % COLORS.length], nick: '' }));
  if (!o.people.length) o.people = base.people;
  store = { ...base, ...o, set: { ...base.set, ...o.set }, coach: { ...base.coach, ...o.coach }, cupSetup: { ...base.cupSetup, ...o.cupSetup } };
  if (untouched(store.game)) store.game = null; // stand früher beim ersten Öffnen da
  store.set.callLang = 'en'; // Caller Scotty spricht vorerst nur Englisch
  if (!['photo', 'tint'].includes(store.set.tileLook)) store.set.tileLook = 'tint';
  store.pub = { ...base.pub, ...store.pub, next: { ...base.pub.next, ...store.pub?.next } };
  if (!store.seasons?.length) store.seasons = base.seasons;
  if (!HEROES[store.set.hero]) store.set.hero = 'walk';
  // Archivierte Designs: weiter mit Poster und dessen Farben
  if (!LOOKS[store.look]) { store.look = 'poster'; Object.assign(store.set, store.looks.poster || { theme: LOOKS.poster.theme, board: LOOKS.poster.board }); }
  if (!THEMES[store.set.theme]) store.set.theme = LOOKS[store.look].theme;
  if (!BOARDS[store.set.board]) store.set.board = LOOKS[store.look].board;
};
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}
load(window.claude?.hot?.data);
try { window.claude?.hot?.snapshot(() => store); } catch {}
// Zweiter Tab mit #tv zeigt nur an: Er folgt dem gespeicherten Stand des ersten und schreibt nie.
const tvTab = () => location.hash === '#tv';
const save = () => { if (!tvTab()) try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

const app = document.getElementById('app'), scrolled = scrolling(document.getElementById('app')), fx = document.getElementById('fx');
const li = () => store.set.lang === 'en' ? 1 : 0;
const t = (k, ...a) => L[k][li()].replace(/\{(\d)\}/g, (_, i) => a[i]);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const num = (x, k = 1) => Number.isFinite(x) ? x.toLocaleString(li() ? 'en-GB' : 'de-DE', { minimumFractionDigits: k, maximumFractionDigits: k }) : '–';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const ICON = {
  tv: 'M3 5h18v12H3zM8 21h8', trophy: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 15v5M8 20h8',
  go: 'M8 5l11 7-11 7z', flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500-2 0-5 2-9.500z', gear: 'M10.3 5.2L10.4 2.3L13.6 2.3L13.7 5.2L15.6 6.0L17.7 4.1L19.9 6.3L18.0 8.4L18.8 10.3L21.7 10.4L21.7 13.6L18.8 13.7L18.0 15.6L19.9 17.7L17.7 19.9L15.6 18.0L13.7 18.8L13.6 21.7L10.4 21.7L10.3 18.8L8.4 18.0L6.3 19.9L4.1 17.7L6.0 15.6L5.2 13.7L2.3 13.6L2.3 10.4L5.2 10.3L6.0 8.4L4.1 6.3L6.3 4.1L8.4 6.0ZM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H8', x: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', plus: 'M12 5v14M5 12h14',
  play: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 12h.01', coach: 'M4 17l5-5 4 3 7-8M15 7h5v5', check: 'M5 13l4 4L19 7', stats: 'M5 20v-7M12 20V4M19 20v-11', profile: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c0-4 3.500-6 8-6s8 2 8 6',
  look: 'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3c0-5-4-9-9-9M8 9h.01M12 7h.01M16 9h.01M7 13h.01', sound: 'M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4',
  install: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M12 7v7M9 11.500l3 3l3-3M10.500 18h3',
  paper: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
  flow: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', people: 'M9 5a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7M2.500 20c0-4 3-5.500 6.500-5.500s6.500 1.500 6.500 5.500M16 5.500a3.500 3.500 0 0 1 0 6.500M18 14.800c2.500.7 3.500 2.500 3.500 5.200', data: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', edit: 'M4 20l1-5L16 4l4 4L9 19z', bot: 'M5 9h14v10H5zM12 9V5M9 14h.01M15 14h.01',
  cricket: 'M6 18L18 6M6 6l12 12M12 2.500a9.500 9.500 0 1 0 0 19a9.500 9.500 0 1 0 0-19', clock: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 3M21 5v7h-7',
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

const person = n => store.people.find(p => p.name === n);
/** Farben im Spiel: Profilfarbe, sonst die nächste freie. */
function colorsOf(players) {
  const used = players.map(p => !p.bot && person(p.name)?.color);
  return players.map((p, i) => {
    if (used[i] && used.indexOf(used[i]) === i) return used[i];
    return used[i] = COLORS.find(c => !used.includes(c)) || COLORS[i % COLORS.length];
  });
}
const ava = (n, c, cls = '') => `<span class="ava ${cls}" style="--c:${c}">${esc([...n][0]?.toUpperCase() || '?')}</span>`;

/* ---------- Klang ---------- */
let snd = null, lastSay = 0;
const sound = force => force || store.set.on ? snd : null; // null statt false, sonst greift ?. nicht
// Ton ist Beiwerk: Ein Fehler darin darf nie die Bedienung blockieren.
const guard = o => new Proxy(o, { get(_, k) { const v = o[k]; return typeof v !== 'function' ? v : (...a) => { try { return v.apply(o, a); } catch (e) { console.warn('Ton', k, e); } }; } });
const speaker = isIOS() ? new Speaker() : null;
function wake() { // Browser erlauben Ton erst nach einer Berührung
  try {
    // iPhone: vor dem ersten Klang als Medienwiedergabe anmelden (ios.js); nach Anrufen heißt der Zustand dort „interrupted“
    if (navigator.audioSession) try { navigator.audioSession.type = store.set.on ? 'playback' : 'auto'; } catch {}
    if (!snd) { snd = guard(new Sound(new (window.AudioContext || window.webkitAudioContext)())); if (speaker) snd.own(speaker); }
    speaker?.wake(store.set.on);
    if (snd.ctx.state !== 'running') snd.ctx.resume();
    snd.volume(store.set.vol); loadClips();
  } catch { snd = null; }
}
function ambience() {
  if (!snd) return;
  const s = store.set, live = (store.view === 'game' && S?.phase !== 'over' || store.view === 'train') && !document.hidden;
  snd.ambience(s.on && live ? s.amb : 0);
}
// Aufgenommene Ansagen von Caller Scotty: Schlüssel -> Anzahl Fassungen, sie wechseln sich ab.
const TAKES = { 180: 3, 177: 2, 174: 2, 171: 2, 150: 2, 140: 1, 45: 1, zero: 1, match: 1, nine: 1 }, clips = {}, turn = {};
let clipEnd = 0, waiting = 0;
// Lädt gleich beim Öffnen, damit schon die erste Ansage sitzt. Dekodieren geht auch vor der ersten Berührung.
function loadClips() {
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!Off) return;
  for (const id of [...Object.keys(TAKES).flatMap(k => Array.from({ length: TAKES[k] }, (_, i) => `${k}-${i + 1}`)), 'numbers']) {
    if (id in clips) continue;
    clips[id] = null; // lädt gerade
    fetch(`caller/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
      .then(b => new Promise((ok, no) => new Off(1, 1, 44100).decodeAudioData(b, ok, no)))
      .then(b => { clips[id] = b; }).catch(() => { delete clips[id]; }); // nächste Berührung versucht es erneut
  }
}
function clipFor(m, mode) {
  if (m.k === 'match') return 'match';
  if (m.k === 'perfect') return m.darts === 9 ? 'nine' : '';
  if (m.k === 'bust') return 'zero';
  if (!['visit', '100', '140', '180'].includes(m.k) || mode === 'cricket' || mode === 'clock') return '';
  if (mode === 'bobs') return String(m.left);
  return m.score ? String(m.score) : 'zero';
}
/** Spielt die Aufnahme und liefert ihre Länge; 0, wenn es keine gibt (dann spricht die Gerätestimme). */
function playClip(k, force) {
  const a = sound(force), n = TAKES[k]; if (!a || !force && !store.set.caller) return 0;
  let b, from = 0, len;
  if (n) {
    const i = turn[k] = (turn[k] ?? Math.floor(Math.random() * n)) % n + 1;
    b = clips[`${k}-${i}`] || Array.from({ length: n }, (_, j) => clips[`${k}-${j + 1}`]).find(Boolean); len = b?.duration;
  } else if (NUM[k]) { b = clips.numbers; [from, len] = NUM[k]; }
  if (!b) return 0;
  hush(); a.clip(b, from, len); clipEnd = Date.now() + len * 1000;
  return len;
}
/** Nackte Zahl ansagen, etwa die Restpunkte im Training. */
const sayNum = n => { if (!playClip(String(n))) say(String(n)); };
function hush() { clearTimeout(waiting); clipEnd = 0; snd?.stopClip(); try { speechSynthesis.cancel(); } catch {} snd?.speaking(false); }
function say(text, force) {
  if (!force && !(store.set.on && store.set.caller)) return;
  clearTimeout(waiting);
  if (clipEnd > Date.now()) { waiting = setTimeout(say, clipEnd - Date.now() + 150, text, force); return; } // nicht über die Aufnahme sprechen
  try {
    const en = store.set.callLang === 'en', u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    u.lang = en ? 'en-GB' : 'de-DE';
    const v = vs.find(x => x.lang.replace('_', '-') === u.lang) || vs.find(x => x.lang.startsWith(en ? 'en' : 'de'));
    if (v) u.voice = v;
    u.rate = 1; u.pitch = .85; u.volume = store.set.vol;
    u.onstart = () => snd?.speaking(true); u.onend = u.onerror = () => snd?.speaking(false);
    if (Date.now() - lastSay > 1200 || force) speechSynthesis.cancel();
    lastSay = Date.now(); speechSynthesis.speak(u);
  } catch {}
}
const callName = (p, full) => { const q = !p.bot && person(p.name); return p.name + (full && q?.nick ? `, ${q.nick}` : ''); };
function callFor(m, p, mode) {
  const en = store.set.callLang === 'en', n = callName(p);
  switch (m.k) {
    case 'perfect': return m.darts === 9 ? (en ? `Nine darter! ${n}! Unbelievable!` : `Neun-Darter! ${n}! Unglaublich!`) : (en ? `Perfect leg, ${n}!` : `Perfektes Leg, ${n}!`);
    case 'match': return en ? `Game shot, and the match, ${callName(p, 1)}!` : `Game Shot, und das Match geht an ${callName(p, 1)}!`;
    case 'set': return en ? `Game shot, and the set, ${n}!` : `Game Shot, Set für ${n}!`;
    case 'leg': return en ? `Game shot, and the leg, ${n}!` : `Game Shot, Leg für ${n}!`;
    case 'shanghai': return 'Shanghai!';
    case 'marks9': return en ? 'Nine marks!' : 'Neun Marks!';
    case '180': return en ? 'One hundred and eighty!' : 'Einhundertachtzig!';
    case 'bust': return en ? 'No score' : 'Bust';
    case 'end': case 'out': return '';
  }
  if (mode === 'cricket' || mode === 'clock') return '';
  if (mode === 'bobs') return String(m.left);
  return m.score ? String(m.score) + (m.score >= 140 ? '!' : '') : en ? 'No score' : 'Keine Punkte';
}
/** Caller, Publikum und Animation zu einer beendeten Aufnahme. */
function react(m, p, mode, force) {
  const s = store.set, a = sound(force), crowd = a && (force || s.crowd);
  const top = m.k === '140' && [177, 174, 171, 150].includes(m.score);
  const lvl = { perfect: 4, match: 3, 180: 3, shanghai: 3, marks9: 3, set: 2, leg: 2, 140: top && m.score > 150 ? 2 : 1 }[m.k] || 0;
  const len = playClip(clipFor(m, mode), force);
  if (crowd && lvl) a.cheer(lvl, a.ctx.currentTime + len * .55); // der Jubel wächst aus der Ansage heraus
  if (crowd && (m.k === 'bust' || m.k === 'out')) a.groan();
  if (a && lvl > 2 && (force ? m.k === 'perfect' : s.chant)) a.chant(a.ctx.currentTime + 1.6, .035);
  const nick = m.k === 'match' && !p.bot && person(p.name)?.nick, c = len ? nick : callFor(m, p, mode);
  if (c) say(c, force);
  const big = { 180: '180', perfect: m.darts === 9 ? '9-Darter' : t('perfLeg'), shanghai: 'Shanghai', marks9: t('marks9') }[m.k] || (m.finish >= 100 ? String(m.finish) : '');
  const party = (...a) => showy() && !force ? wait(420, () => celebrate(...a)) : celebrate(...a); // Dart zuerst stecken sehen
  if (top) party(String(m.score), p.name, 900);
  if (!big && m.k === 'match' && showy()) party('Game Shot', p.name, 1300);
  if (big) party(big, m.finish >= 100 && m.k !== 'perfect' ? `${t('hf')}, ${p.name}` : p.name, m.k === 'perfect' ? 2800 : 1200);
}
const later = [];
setInterval(() => { // gelegentlicher leiser Gesang
  if (store.set.on && store.set.chant && snd && store.view === 'game' && S?.phase !== 'over' && !document.hidden && Math.random() < .3) snd.chant(undefined, .014);
}, 25000);
document.addEventListener('visibilitychange', () => { ambience(); if (document.hidden) { hush(); speaker?.sleep(); } });
if (speaker) for (const x of ['touchend', 'click']) document.addEventListener(x, () => speaker.wake(store.set.on), true); // iOS zählt nicht jedes pointerup als Berührung

/* ---------- Effekte ---------- */
const spawn = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; fx.append(e); return e; };
function ripple(x, y) {
  if (calm.matches) return;
  const e = spawn('rip', ''); const b = fx.getBoundingClientRect(), k = b.width / fx.offsetWidth; // Handy-Rahmen kann verkleinert sein
  e.style.left = (x - b.left) / k + 'px'; e.style.top = (y - b.top) / k + 'px';
  e.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => e.remove();
}
/* Große Momente: Dart steckt kurz im Feld, Punkte fliegen von der Karte, Sieg bekommt einen Augenblick. Nichts davon sperrt die Eingabe. */
const showy = () => store.set.big && !calm.matches;
let tapAt = null, waits = [];
/** Dart x steckt an der getippten Stelle, sonst in der Mitte des Felds. */
function stick(x, color) {
  const at0 = tapAt, svg = document.getElementById('board'); tapAt = null; if (!showy() || !svg || !x.n) return;
  const g = geo(), b = svg.getBoundingClientRect(), f = fx.getBoundingClientRect(), k = f.width / fx.offsetWidth, a = ORDER.indexOf(x.n) * Math.PI / 10 + (Math.random() - .5) * .12;
  const r = x.n === 25 ? (x.m === 2 ? 0 : (g.b + g.o) / 2) : x.m === 3 ? (g.t0 + g.t1) / 2 : x.m === 2 ? (g.d0 + g.d1) / 2 : (g.t1 + g.d0) / 2;
  const [px, py] = at0 ? [(at0.x - b.left) / b.width * 1000, (at0.y - b.top) / b.width * 1000] : at(r, a);
  const e = spawn('stuck', `<svg viewBox="0 0 1000 1000"><path class="fl" fill-rule="evenodd" d="${segPath(g, x)}"/><g transform="translate(${px} ${py}) scale(.6)"><g class="fly">${dart(0, 0, px > 620 ? -34 : 34, color, `color-mix(in oklab,${color},#000 28%)`, 0)}</g></g></svg>`);
  e.style.cssText = `left:${(b.left - f.left) / k}px;top:${(b.top - f.top) / k}px;width:${b.width / k}px;height:${b.height / k}px`;
  setTimeout(() => e.remove(), 1000);
}
/** Differenz steigt von jeder Karte auf, deren Stand sich geändert hat. */
function floats(old) {
  if (!showy() || S.cfg.mode === 'clock') return;
  const f = fx.getBoundingClientRect(), k = f.width / fx.offsetWidth;
  app.querySelectorAll('.card').forEach((c, i) => {
    const d = S.players[i].score - old[i]; if (!d || !Number.isFinite(d)) return;
    const b = c.getBoundingClientRect(); if (b.right < f.left + 40 || b.left > f.right - 40) return;
    const e = spawn('delta', `${d > 0 ? '+' : '−'}${Math.abs(d)}`); e.style.left = (Math.min(b.right, f.right) - f.left) / k - 14 + 'px'; e.style.top = (b.top - f.top) / k + 10 + 'px';
    setTimeout(() => e.remove(), 950);
  });
}
const wait = (ms, fn) => waits.push(setTimeout(fn, ms));
const noWait = () => { waits.forEach(clearTimeout); waits = []; };
function toast(text) {
  fx.querySelectorAll('.toast').forEach(e => e.remove());
  const e = spawn('toast', esc(text)); setTimeout(() => e.remove(), 1900);
  if (!calm.matches) e.animate([{ opacity: 0, translate: '0 -14px' }, { opacity: 1, translate: '0 0' }], { duration: 220, easing: 'ease-out' });
}
function celebrate(big, small, ms) {
  fx.querySelectorAll('.cele').forEach(e => e.remove());
  const w = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, p = q => `${500 + 500 * Math.sin(q)} ${500 - 500 * Math.cos(q)}`; return `M500 500L${p(a - .157)}L${p(a + .157)}Z`; }).join('');
  const e = spawn('cele', `<svg viewBox="0 0 1000 1000"><path d="${w}"/></svg><b class="${big.length > 4 ? 'long' : ''}">${esc(big)}</b><span>${esc(small)}</span>`);
  setTimeout(() => e.remove(), ms);
  if (calm.matches) return;
  e.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
  e.querySelector('svg').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(18deg)' }], { duration: ms });
  e.querySelector('b').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.5,.4,1)' });
}
let counts = [];
function countUp(old) { // Punktestand läuft weich auf den neuen Wert
  if (calm.matches) return;
  app.querySelectorAll('.card strong').forEach((el, i) => {
    const a = +old[i], b = +el.textContent; if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return;
    const t0 = performance.now(), ms = showy() ? 520 : 320, job = { on: true }; counts.push(job); el.textContent = a;
    const step = now => { if (!job.on) return; const k = Math.min(1, (now - t0) / ms); el.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ---------- Dartscheibe ---------- */
// Zwei Geometrien: Werte-Ansicht mit breiten Ringen bis an den Rand, klassische Ansicht mit Zahlenkranz.
const GEO = { values: { b: 50, o: 108, t0: 214, t1: 302, d0: 412, d1: 497 }, classic: { b: 32, o: 74, t0: 232, t1: 288, d0: 378, d1: 432 } };
const geo = () => store.values ? GEO.values : GEO.classic;
const at = (r, a) => [(500 + r * Math.sin(a)).toFixed(1), (500 - r * Math.cos(a)).toFixed(1)];
const ring = (i, r0, r1) => {
  const a = (i - .5) * Math.PI / 10, b = (i + .5) * Math.PI / 10;
  return `M${at(r0, a)}L${at(r1, a)}A${r1} ${r1} 0 0 1 ${at(r1, b)}L${at(r0, b)}A${r0} ${r0} 0 0 0 ${at(r0, a)}Z`;
};
const circ = r => `M${500 - r} 500a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
function segPath(g, x) {
  if (x.n === 25) return x.m === 2 ? circ(g.b) : circ(g.o) + circ(g.b);
  const i = ORDER.indexOf(x.n);
  return x.m === 3 ? ring(i, g.t0, g.t1) : x.m === 2 ? ring(i, g.d0, g.d1) : ring(i, g.o, g.t0) + ring(i, g.t1, g.d0);
}
const outline = (g, x) => { const p = segPath(g, x); return `<path class="ol" stroke="#000" stroke-width="17" d="${p}"/><path class="ol" stroke="#fff" stroke-width="8" d="${p}"/>`; };
function boardSVG({ id = store.set.board, g, values, aim, active, fill, cls = '', attrs = '' }) {
  const b = BOARDS[id], ik = Object.fromEntries(['s', 'd', 't', 'b'].map(k => [k, inks(b, k)]));
  let segs = '', txt = '';
  const put = (x, k, i, spots) => {
    const off = active && !active(x) ? 'off' : '';
    segs += `<path class="${off}" data-l="${label(x)}" fill="${fill ? fill(x) : b[k][i]}" fill-rule="evenodd" d="${segPath(g, x)}"/>`;
    if (values) for (const [r, a, size] of spots) { const [px, py] = at(r, a); txt += `<text class="${off}" x="${px}" y="${py}" fill="${ik[k][i]}" style="font-size:${size}px">${points(x)}</text>`; }
  };
  ORDER.forEach((n, i) => {
    const a = i * Math.PI / 10, c = i % 2;
    put({ n, m: 1 }, 's', c, [[(g.t1 + g.d0) / 2, a, 62], [(g.o + g.t0) / 2 + 20, a, 36]]);
    put({ n, m: 3 }, 't', c, [[(g.t0 + g.t1) / 2, a, 48]]);
    put({ n, m: 2 }, 'd', c, [[(g.d0 + g.d1) / 2, a, 60]]);
    if (!values) { const [x, y] = at(466, a); txt += `<text x="${x}" y="${y}" fill="${fill ? 'var(--ink)' : inkOn(b.rim)}" style="font-size:56px">${n}</text>`; }
  });
  put({ n: 25, m: 1 }, 'b', 1, [[(g.b + g.o) / 2, 0, 40]]);
  put({ n: 25, m: 2 }, 'b', 0, [[0, 0, 50]]);
  return `<svg class="board ${cls}" viewBox="0 0 1000 1000" ${attrs}><circle cx="500" cy="500" r="499" fill="${fill ? 'none' : b.rim}"/><g stroke="${fill ? 'var(--bg)' : b.line}" stroke-width="3">${segs}</g>${aim ? outline(g, aim) : ''}<g class="hot"></g>${txt}</svg>`;
}
function hitTest(svg, e) {
  const b = svg.getBoundingClientRect(), k = 1000 / b.width, g = geo();
  const x = (e.clientX - b.left) * k - 500, y = 500 - (e.clientY - b.top) * k, r = Math.hypot(x, y);
  if (r > g.d1 + (store.values ? 25 : 60)) return null; // knapp daneben getippt gilt noch als Double
  if (r <= g.b) return { n: 25, m: 2 };
  if (r <= g.o) return { n: 25, m: 1 };
  const n = ORDER[Math.round(Math.atan2(x, y) / Math.PI * 10 + 20) % 20];
  return { n, m: r >= g.d0 ? 2 : r >= g.t0 && r <= g.t1 ? 3 : 1 };
}
const spoken = x => !x.n ? 'Miss' : x.n === 25 ? (x.m === 2 ? 'Bull' : 'Single Bull') : ['', 'Single', 'Double', 'Triple'][x.m] + ' ' + x.n;

/* ---------- Spielansicht ---------- */
let S = null, T = null, own = 0, edit = null, sheet = true, timer = 0, cursor = null, ui = {};
const title = c => c.mode === 'x01' ? String(c.start) : c.mode === 'cricket' && c.cut ? 'Cut Throat' : NAMES[c.mode];
function afterThrow() {
  const old = S.players.map(p => p.score), won = S.phase !== 'over', slow = showy();
  noWait(); sheet = !slow; render();
  const end = won && S.phase === 'over';
  if (S.event !== 'bust') floats(old); else if (slow) app.querySelector('.card.cur')?.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });
  const m = moment(S); if (m) react(m, S.players[m.p], S.cfg.mode);
  // Sieg: erst der steckende Dart, dann der Auftritt, dann das Ergebnis
  if (slow) end ? wait(1900, () => { sheet = true; if (store.view === 'game') render(); }) : sheet = true;
}
function dartIn(x) {
  if (store.view === 'train') return trainDart(x);
  const g = store.game;
  if (edit !== null) { g.ev = correct(g.cfg, g.ev, edit, x); edit = null; }
  else if (S.phase === 'throw') g.ev.push(x);
  else return;
  feel(x); stick(x, colorsOf(S.players)[S.cur]); afterThrow();
}
function feel(x) {
  if (store.set.vib) try { navigator.vibrate?.(x.m > 1 ? [10, 30, 14] : 12); } catch {}
  if (store.set.hit) x.n ? sound()?.hit(x.m) : sound()?.miss();
}
function next() {
  if (store.view === 'train') return trainNext();
  edit = null; store.game.ev.push('next'); render();
  const p = S.players[S.cur];
  if (S.cfg.mode === 'x01' && p.in && checkout(p.score, 3, S.cfg.out)) say(store.set.callLang === 'en' ? `${callName(p)}, you require ${p.score}` : `${callName(p)}, Rest ${p.score}`);
}
function archive() { // Fertiges Spiel genau einmal in den Verlauf; nach Rückgängig wieder heraus
  const g = store.game, k = g.cfg.cup, c = store.cup;
  if (k && c?.id === k.id) { // Turnierspiel: Ergebnis eintragen, nach Rückgängig wieder heraus
    const m = cupView(c).find(k.match);
    if (S.phase === 'over' && !g.id && m) { const r = fromGame(S, c, m); setResult(c, m.id, r.legs, { st: r.st, game: true }); }
    else if (S.phase !== 'over' && g.id) clearResult(c, k.match);
  }
  if (S.phase === 'over' && !g.id) { g.id = Date.now(); store.history.unshift({ id: g.id, cfg: g.cfg, ev: g.ev.slice() }); store.history.length = Math.min(store.history.length, 60); }
  else if (S.phase !== 'over' && g.id) { store.history = store.history.filter(h => h.id !== g.id); delete g.id; }
}
function schedule() {
  clearTimeout(timer);
  if (tvTab()) return;
  if (store.view === 'train' && T.phase === 'next' && store.auto && !ui.ask && !ui.leave) timer = setTimeout(next, 1800);
  if (store.view !== 'game' || edit !== null || ui.ask || ui.leave) return;
  const bot = S.players[S.cur].bot;
  if (S.phase === 'throw' && bot) timer = setTimeout(() => { const x = botThrow(S); stick(x, colorsOf(S.players)[S.cur]); store.game.ev.push(x); if (store.set.hit) x.n ? sound()?.hit(x.m) : sound()?.miss(); afterThrow(); }, 800);
  else if ((S.phase === 'next' && (bot || store.auto)) || (S.phase === 'legwon' && S.players.every(p => p.bot))) timer = setTimeout(next, 1800);
}
const roundInfo = () => {
  const c = S.cfg, p = S.players[S.cur], parts = c.demo ? [t('example')] : c.cup && store.cup?.id === c.cup.id ? [esc(store.cup.name)] : [], total = c.mode === 'bobs' ? 21 : c.rounds;
  if (c.mode === 'shanghai' || c.mode === 'bobs') parts.push(t('round', Math.min(p.visits + (S.phase === 'throw' ? 1 : 0), total), total));
  else { if (c.sets > 1) parts.push(t('set', S.set + 1)); parts.push(c.legs > 1 || c.sets > 1 ? t('legOf', S.leg + (S.phase === 'throw' || S.phase === 'next' ? 1 : 0) || 1, c.legs) : t('oneLeg')); }
  return parts.join(' · ');
};
const tgt = n => n === 25 ? 'Bull' : n;
function cardSub(p) {
  const c = S.cfg, won = c.sets > 1 ? `${p.sets} S ${p.legs} L` : c.legs > 1 ? `${p.legs} Legs` : '';
  const main = c.mode === 'x01' ? (p.in ? 'Ø ' + num(p.st.pts / p.st.darts * 3) : t('needD')) : c.mode === 'cricket' ? 'MPR ' + num(p.st.marks / p.st.darts * 3, 2) : p.out ? t('gone') : c.mode === 'clock' ? t('nextUp') : t('target', (c.mode === 'bobs' && p.target < 25 ? 'D' : '') + tgt(p.target));
  return [main, won].filter(Boolean).join(' · ');
}
const mark = k => k ? `<svg data-key="m${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5${k > 1 ? 'M5 5l14 14' : ''}"/>${k > 2 ? '<circle cx="12" cy="12" r="10"/>' : ''}</svg>` : '';
const cricketTable = cs => `<div class="crick"><span class="h"></span>${CRICKET.map(n => `<span class="h">${tgt(n)}</span>`).join('')}${S.players.map((p, i) =>
  `<span class="who"><em>${esc(p.name)}</em></span>${CRICKET.map(n => `<span role="img" aria-label="${p.marks[n]} Marks" style="--c:${cs[i]}" class="${S.players.every(q => q.marks[n] > 2) ? 'dead' : ''}">${mark(p.marks[n])}</span>`).join('')}`).join('')}</div>`;
function message(sug) {
  const p = S.players[S.cur], l = 3 - S.visit.darts.length;
  if (edit !== null) return ['bad', t('mEdit', edit + 1)];
  if (S.event === 'bust') return ['bad', t('mBust', p.score)];
  if (S.phase === 'over' && S.players[S.winner]) return ['good', t('wins', esc(S.players[S.winner].name))];
  if (S.event === 'out') return ['bad', t('mOut', esc(p.name))];
  if (S.event === 'set') return ['good', t('mSet', esc(p.name))];
  if (S.event === 'leg') return ['good', t('mLeg', esc(p.name))];
  if (S.phase === 'next') return ['', t('mPull')];
  if (S.phase === 'throw') {
    if (p.bot) return ['', t('mBot', esc(p.name))];
    if (S.cfg.mode === 'x01' && sug.length) {
      const nine = S.cfg.start === 501 && S.log.filter(x => x.p === S.cur && x.set === S.set && x.leg === S.leg).length === 2 && l === 3;
      return ['good', t(nine ? 'mNine' : 'mCheck', sug.map(label).join(', '))];
    }
    if (S.cfg.mode === 'x01' && !p.in) return ['', t('mIn')];
  }
  return ['', l === 1 ? t('mLeft1') : t('mLeft', l)];
}
const topTools = () => `<button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${store.set.on}" aria-label="${t('sound')}">${icon(store.set.on ? 'sound' : 'mute')}</button>
    <button class="sw" role="switch" data-a="values" aria-checked="${store.values}">${t('values')}<i></i></button>`;
const boardArea = (active, aim, free, hot = '') => `<div class="bwrap">${boardSVG({ g: geo(), values: store.values, active, aim, cls: (free ? '' : 'lock') + hot, attrs: `id="board" tabindex="0" role="application" aria-label="${t('board')}"` })}<div id="loupe" hidden></div></div>`;
const actBar = (canUndo, free, act, off, text) => `<div class="act${store.set.hand === 'left' ? ' l' : ''}"><button class="btn" data-a="undo" aria-label="${t('undo')}" ${canUndo ? '' : 'disabled'}>${icon('undo')}</button>
    <button class="btn" data-a="miss" ${free ? '' : 'disabled'}>Miss 0</button><button class="btn go" data-a="${act}" ${off ? 'disabled' : ''}>${text}</button></div>`;
function gameView() {
  const p = S.players[S.cur], v = S.visit, c = S.cfg, n = v.darts.length, cs = colorsOf(S.players), set = store.set;
  const sug = p.bot || (c.mode === 'x01' && !set.hint) ? [] : suggest(S, person(p.name) === store.people[0] ? set.fav || (set.own ? own : 0) : 0);
  const [mc, mt] = message(sug);
  const free = edit !== null || (S.phase === 'throw' && !p.bot);
  const active = c.mode === 'x01' ? null : c.mode === 'cricket' ? x => CRICKET.includes(x.n) && S.players.some(q => q.marks[x.n] < 3)
    : c.mode === 'bobs' || c.field === 'double' && c.mode === 'clock' ? x => x.n === p.target && x.m === 2 : x => x.n === p.target;
  let after = (S.cur + 1) % S.players.length; while (S.players[after].out && after !== S.cur) after = (after + 1) % S.players.length;
  const main = S.phase === 'throw' ? (p.bot ? t('botThrows') : t('dartOf', n + 1)) : S.phase === 'over' ? t('result') : S.phase === 'legwon' ? t('nextLeg') : S.players.length > 1 ? t('next', esc(S.players[after].name)) : t('nextVisit');
  return `<div class="view" data-key="game" style="--c:${cs[S.cur]}">
  <div class="top"><button class="ico" data-a="leave" aria-label="${t('back')}">${icon('back')}</button>
    <div><b>${full(c)}</b><small class="dim">${roundInfo()}</small></div>
    ${topTools()}</div>
  <div class="cards">${S.players.map((q, i) => `<div class="card${i === S.cur ? ' cur' : ''}${q.out ? ' gone' : ''}" style="--c:${cs[i]}"><div class="nm">${esc(q.name)}</div><strong>${c.mode === 'clock' ? tgt(q.target) : q.score}</strong><div class="subl">${cardSub(q)}</div></div>`).join('')}</div>
  ${c.mode === 'cricket' ? cricketTable(cs) : ''}
  <div class="visit">${[0, 1, 2].map(i => {
    const x = v.darts[i], g = c.mode === 'x01' && sug[i - n];
    if (x) return `<button data-key="d${i}${label(x)}" class="slot set${edit === i ? ' edit' : ''}" data-a="edit" data-v="${i}" ${p.bot ? 'disabled style="opacity:1"' : ''} aria-label="Dart ${i + 1}: ${spoken(x)}, ${t('fix')}"><b>${x.n ? label(x) : 'Miss'}</b><small>${points(x)}</small></button>`;
    return `<div data-key="e${i}" class="slot${i === n && S.phase === 'throw' ? ' now' : ''}${g ? ' ghost' : ''}"><b>${g ? label(g) : ''}</b><small>${g ? t('tip') : 'Dart ' + (i + 1)}</small></div>`;
  }).join('')}<div class="slot sum"><b>${v.bust ? 0 : c.mode === 'clock' ? '+' + v.score : v.score}</b><small>${t(c.mode === 'clock' ? 'hits' : 'visit')}</small></div></div>
  <div class="msg ${mc}" role="status">${mt}</div>
  ${boardArea(active, edit === null && c.mode === 'x01' ? sug[0] : null, free, edit === null && c.mode === 'x01' && sug.length ? sug.length === 1 ? ' co last' : ' co' : '')}
  ${actBar(store.game.ev.length, free, S.phase === 'over' ? 'result' : 'next', S.phase === 'throw' || edit !== null, main)}
  </div>${S.phase === 'over' && sheet && edit === null ? resultSheet() : ''}`;
}
const inCup = () => S.cfg.cup && store.cup?.id === S.cfg.cup.id;
function rowsFor(s) {
  const r = [], m = s.cfg.mode, st = f => s.players.map(p => f(p.st, p));
  if (s.cfg.sets > 1) r.push(['Sets', st((_, p) => p.sets)]);
  else if (s.cfg.legs > 1) r.push(['Legs', st((_, p) => p.legs)]);
  if (m === 'x01') r.push([t('sAvg'), st(x => num(x.pts / x.darts * 3))], [t('sF9'), st(x => num(x.f9p / x.f9d * 3))], ...(s.cfg.out === 'double' ? [[t('sCo'), st(x => x.coTry ? `${x.coHit}/${x.coTry}` : '–')]] : []), [t('sHf'), st(x => x.hiFin || '–')], [t('sBest'), st(x => x.hiVisit)], ['100+ / 140+ / 180', st(x => `${x.s100} / ${x.s140} / ${x.s180}`)]);
  else if (m === 'cricket') r.push([t('sPts'), st((_, p) => p.score)], [t('sMpr'), st(x => num(x.marks / x.darts * 3, 2))]);
  else r.push([t(m === 'clock' ? 'sNum' : 'sPts'), st((_, p) => p.score)], [t('sRate'), st(x => num(x.target / x.darts * 100, 0) + ' %')]);
  r.push([t('sDarts'), st(x => x.darts)]);
  return r;
}
const statTable = s => `<div style="overflow-x:auto"><table><tr><th></th>${s.players.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr>${rowsFor(s).map(([k, vs]) => `<tr><td>${k}</td>${vs.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
const headline = s => s.draw ? t('draw') : s.players.length === 1 ? t(s.players[0].out ? 'out1' : 'done1') : t(s.visit.shanghai ? 'shang' : 'wins', esc(s.players[s.winner].name));
const resultSheet = () => `<div class="sheet" data-key="result"><div role="dialog" aria-label="${t('result')}"><h2>${headline(S)}</h2><p class="dim">${title(S.cfg)}</p>${statTable(S)}<div class="two"><button class="btn line" data-a="undo">${icon('undo')} ${t('lastDart')}</button>${inCup() ? `<button class="btn go" data-a="cup">${t('kTo')}</button></div><button class="btn w" style="margin-top:8px" data-a="card" data-v="match">${t('cardB')}</button>` : `<button class="btn go" data-a="rematch">${t('rematch')}</button></div><div class="two" style="margin-top:8px"><button class="btn" data-a="card" data-v="match">${t('cardB')}</button><button class="btn" data-a="home">${t('overview')}</button></div>`}</div></div>`;

/* ---------- Bausteine ---------- */
const seg = (act, k, cur, opts) => { const i = opts.findIndex(o => o[0] === cur); return `<div class="segc${i < 0 ? ' no' : ''}" style="--n:${opts.length};--i:${Math.max(0, i)}">${opts.map(([v, x]) => `<button data-a="${act}" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${cur === v}">${x}</button>`).join('')}</div>`; };
const optRow = (x, hint, ctl) => `<div class="row wrap"><span><b>${x}</b>${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
const flag = (act, k, on, x, hint) => `<button class="row sw" role="switch" data-a="${act}" data-v="${k}" aria-checked="${on}"><span><b>${x}</b>${hint ? `<small>${hint}</small>` : ''}</span><i></i></button>`;
const link = (act, v, ic, x, val) => `<button class="row" data-a="${act}" data-v="${v}"><span class="tile">${icon(ic)}</span><span><b>${x}</b></span>${val ? `<span class="val">${val}</span>` : ''}${icon('fwd')}</button>`;
const TABS = [['home', 'play', 'play'], ['coach', 'coach', 'coach'], ['stats', 'stats', 'stats'], ['profile', 'profile', 'profile']];
const tabs = v => `<nav>${TABS.map(([k, ic, x]) => `<button data-a="${k}" ${v === k ? 'aria-current="page"' : ''}>${icon(ic)}<span>${t(x)}</span></button>`).join('')}</nav>`;
const page = (key, body) => `<div class="view" data-key="${key}"><div class="page">${body}</div>${tabs(key)}</div>`;
const sub = (key, head, body, foot = '') => `<div class="view sub" data-key="${key}"><div class="bar"><button class="ico" data-a="back" aria-label="${t('back')}">${icon('back')}</button>${key.startsWith('setup-') && LOOKS[store.look].banner ? `</div><div class="page">${LOOKS[store.look].banner(lookKit(), head, key.slice(6))}<h1>${head}</h1>` : `<h1>${head}</h1></div><div class="page">`}${body}</div>${foot}</div>`;

/* ---------- Spielen ---------- */
const TILE = { x01: '501', cricket: icon('cricket'), clock: icon('clock'), shanghai: 'S·D·T', bobs: '27' };
const who4 = ps => ps.map(p => esc(p.name)).join(', ');
/** Letzte eigene Aufnahme aus dem laufenden Spiel, sonst aus dem Verlauf. from/left nur, wenn der Rest in X01 noch gilt. */
function lastVisit() {
  const me = store.people[0].name, g = store.game, live = g && replay(g.cfg, g.ev);
  for (const s of [live, ...store.history.slice(0, 5).map(x => replay(x.cfg, x.ev))]) {
    const i = s ? s.players.findIndex(p => !p.bot && p.name === me) : -1; if (i < 0) continue;
    const now = s === live && s.phase !== 'over' && s.cfg.mode === 'x01', p = s.players[i], v = s.visit;
    if (s.phase === 'throw' && s.cur === i && v.darts.length) return { darts: v.darts.map(d => ({ ...d, p: points(d) })), from: now ? v.from : null, left: now ? p.score : null };
    const e = s.log.findLast(e => e.p === i && e.darts.length); if (!e) continue;
    const fits = now && e.set === s.set && e.leg === s.leg && e.left === p.score;
    return { darts: e.darts.map(d => ({ ...d, p: points(d) })), from: fits && !e.bust ? e.left + e.score : null, left: now ? p.score : null };
  }
  return null;
}
/** Bausteine, aus denen ein Design eigene Ansichten baut. */
const lookKit = () => {
  const g = store.game, run = g && replay(g.cfg, g.ev).phase !== 'over' ? g : null;
  return { t, esc, icon, ava, title, tabs, tile: TILE, names: NAMES, desc: k => MODE_TEXT[k][0][li()], me: store.people[0], setup: store.setup, store, last: store.setup.players.length ? store.setup.players : null, run, cup: store.cup, sound: store.set.on,
    state: run && (S = replay(run.cfg, run.ev)), li: li(), num, people: store.people.length, folk: () => store.people.slice(1, 5), stats: () => { const r = collect(store.people[0].name); return r.name === store.people[0].name ? r : { hits: {}, pts: 0, darts: 0 }; },
    days: () => week(coachData().sessions.map(r => r.id), Date.now()), streak: () => streak(coachData().sessions.map(r => r.id), Date.now()),
    goal: () => t('cMin', store.coach.min), minutes: () => !store.coach.run && todayPlan(coachData())[0].type !== 'check', // die erste Einheit ist ein fester Test
    cupInfo: () => { if (!store.cup) return t('aPlan'); const v = cupView(store.cup); return `${v.played}/${v.total}`; },
    tiles: store.set.tileLook, hero: store.set.hero, visit: lastVisit, score: p => S.cfg.mode === 'clock' ? tgt(p.target) : p.score, round: roundInfo,
    board: () => boardSVG({ g: GEO.classic, values: false, attrs: 'aria-hidden="true"' }) };
};
const homeView = () => LOOKS[store.look].home(lookKit());
function setupView() {
  const c = store.setup, m = c.mode, S1 = (k, o) => seg('opt', k, c[k], o), nums = a => a.map(n => [n, n]);
  const legs = optRow(t('legs'), '', S1('legs', nums([1, 2, 3, 5]))), sets = optRow(t('sets'), '', S1('sets', nums([1, 2, 3])));
  const main = { x01: optRow(t('start'), '', S1('start', nums([101, 301, 501, 701]))) + legs, cricket: optRow(t('scoring'), '', S1('cut', [[false, 'Standard'], [true, 'Cut Throat']])) + legs,
    clock: optRow(t('targets'), '', S1('field', [['any', t('anyField')], ['double', t('onlyD')]])) + legs, shanghai: optRow(t('rounds'), '', S1('rounds', nums([7, 10, 20]))), bobs: '' }[m];
  const extra = { x01: optRow(t('in'), '', S1('in', [['single', 'Straight In'], ['double', 'Double In']])) + optRow(t('out'), '', S1('out', [['single', 'Single'], ['double', 'Double'], ['master', 'Master']])) + sets, cricket: sets, clock: sets }[m];
  const cs = colorsOf(c.players), rest = store.people.filter(p => !c.players.some(q => q.name === p.name));
  const sum = m === 'x01' ? [c.in === 'double' ? 'Double In' : 'Straight In', { single: 'Single Out', double: 'Double Out', master: 'Master Out' }[c.out]].join(', ') : '';
  return sub('setup-' + m, NAMES[m], `
  <h2 style="margin-top:8px">${t('players')}</h2>
  ${c.players.length ? `<div class="rows">${c.players.map((p, i) => `<div class="row" data-key="p-${esc(p.name)}">${ava(p.name, cs[i], 's')}<span><b>${esc(p.name)}</b>${p.bot ? `<small>Bot, Ø ${BOT_AVG[p.bot - 1]}</small>` : ''}</span>${i ? `<button class="ico" data-a="up" data-v="${i}" aria-label="${t('up', esc(p.name))}">${icon('up')}</button>` : ''}<button class="ico" data-a="rm" data-v="${i}" aria-label="${t('remove', esc(p.name))}">${icon('x')}</button></div>`).join('')}</div>${c.players.length > 1 ? `<p class="dim sm" style="margin-top:8px">${t('playersHint')}</p>` : ''}` : `<p class="dim">${t('none')}</p>`}
  ${c.players.length > 7 ? `<p class="dim sm">${t('max8')}</p>` : `<div class="chips">${rest.map(p => `<button data-a="join" data-v="${esc(p.name)}">${ava(p.name, p.color, 's')}${esc(p.name)}</button>`).join('')}
    <button data-a="panel" data-v="new" aria-pressed="${ui.panel === 'new'}">${icon('plus')}${t('newPlayer')}</button><button data-a="panel" data-v="bot" aria-pressed="${ui.panel === 'bot'}">${icon('bot')}${t('bot')}</button></div>
    ${ui.panel === 'new' ? `<form class="add" data-key="new" data-f="new"><input type="text" id="newname" maxlength="16" placeholder="${t('name')}" aria-label="${t('name')}" autocomplete="off"><button class="btn go">${t('add')}</button></form>` : ''}
    ${ui.panel === 'bot' ? `<div data-key="bot" class="add" style="display:block"><p class="dim sm">${t('botHint')}</p><div class="chips">${BOTS.map(b => `<button data-a="bot" data-v="${b.level}">${b.name[li()]}<span class="dim">Ø ${BOT_AVG[b.level - 1]}</span></button>`).join('')}</div></div>` : ''}`}
  ${main ? `<h2>${t('game')}</h2><div class="rows">${main}</div>` : ''}
  ${extra ? `<details data-key="more"><summary><span>${t('more')}</span><small class="dim">${sum}</small>${icon('fwd')}</summary><div class="rows">${extra}</div></details>` : ''}
  <details data-key="rules"><summary><span>${t('rules')}</span>${icon('fwd')}</summary><div class="in"><ul>${MODE_TEXT[m][1][li()].map(r => `<li>${r}</li>`).join('')}</ul></div></details>`,
  `<div class="foot"><button class="btn go w" data-a="start" ${c.players.length ? '' : 'disabled'}>${t('go')}</button></div>`);
}

/* ---------- Statistik ---------- */
let who = null;
function collect(name) {
  const games = store.history.map(h => ({ id: h.id, s: replay(h.cfg, h.ev) }));
  const live = store.game && !store.game.id ? replay(store.game.cfg, store.game.ev) : null;
  const all = live && live.log.length ? [...games, { s: live }] : games;
  const names = [...new Set(all.flatMap(g => g.s.players.filter(p => !p.bot).map(p => p.name)))];
  const r = { games, names, hits: {}, pts: 0, darts: 0, hf: 0, s180: 0, tr: 0, ok: 0, thrown: 0, wins: 0, multi: 0 };
  r.name = names.includes(name) ? name : names[0];
  for (const g of all) {
    const i = g.s.players.findIndex(p => p.name === r.name && !p.bot); if (i < 0) continue;
    const p = g.s.players[i];
    for (const [k, n] of Object.entries(p.hits)) { r.hits[k] = (r.hits[k] || 0) + n; r.thrown += n; }
    if (g.s.cfg.mode === 'x01') { r.pts += p.st.pts; r.darts += p.st.darts; }
    r.hf = Math.max(r.hf, p.st.hiFin); r.s180 += p.st.s180; r.tr += p.st.coTry; r.ok += p.st.coHit;
    if (g.id && g.s.players.length > 1) { r.multi++; r.wins += g.s.winner === i; }
  }
  return r;
}
const kpis = a => `<div class="kpi">${a.map(([b, x]) => `<div><b>${b}</b><span>${x}</span></div>`).join('')}</div>`;
function statsView() {
  const r = collect(who ?? store.people[0].name); who = r.name;
  const real = Object.entries(r.hits).filter(([k]) => k !== '0'), max = Math.max(1, ...real.map(x => x[1]));
  const heat = x => { const k = r.hits[label(x)] || 0; return k ? `color-mix(in oklab,var(--acc) ${Math.round(30 + 70 * k / max)}%,var(--up2))` : 'var(--up)'; };
  const top = real.sort((a, b) => b[1] - a[1]).slice(0, 3);
  return page('stats', `<h1>${t('stats')}</h1>
  ${!r.names.length ? `<p class="dim" style="margin-top:12px">${t('noStats')}</p>` : `
  <div class="chips">${r.names.map(n => `<button data-a="who" data-v="${esc(n)}" aria-pressed="${n === who}">${esc(n)}</button>`).join('')}</div>
  ${kpis([[num(r.pts / r.darts * 3), t('sAvg')], [r.multi ? `${r.wins}/${r.multi}` : '–', t('kWins')], [r.hf || '–', t('sHf')], [r.tr ? num(r.ok / r.tr * 100, 0) + ' %' : '–', t('kCo')], [r.s180, t('k180')], [r.thrown, t('kDarts')]])}
  <h2>${t('heat')}</h2>${boardSVG({ g: GEO.classic, values: false, fill: heat, cls: 'heat', attrs: `role="img" aria-label="${t('heat')}"` })}
  <p class="dim sm" style="text-align:center;margin-top:8px">${top.length ? t('often', top.map(([k, n]) => `${k} (${n}×)`).join(', ')) : ''} ${t('misses', r.hits['0'] || 0)}</p>`}
  <h2>${t('finished')}</h2>
  ${r.games.map(({ id, s }) => `<details data-key="g${id}"><summary><span>${title(s.cfg)}: ${headline(s)}</span><small class="dim">${new Date(id).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'short' })}</small>${icon('fwd')}</summary><div class="in">${statTable(s)}</div></details>`).join('') || `<p class="dim">${t('noFin')}</p>`}`);
}

/* ---------- Coach ---------- */
// Bezieht sich immer auf das eigene Profil (people[0]).
let demoCache = null, bar = null;
const pct = x => num(x * 100, 0) + '\u00a0%';
function coachData(demo = store.coach.demo) {
  const today = dayKey(Date.now());
  if (demo && demoCache?.day !== today) demoCache = { day: today, runs: sample(Date.now()) };
  const mine = store.coach.sessions.filter(r => !!r.demo === demo), sessions = demo ? [...demoCache.runs, ...mine] : mine;
  const items = sessions.map(r => ({ id: r.id, tries: state(r).tries }));
  if (!demo) {
    const me = store.people[0].name, live = store.game && !store.game.id && !store.game.cfg.demo ? [{ id: Date.now(), ...store.game }] : [];
    for (const h of [...store.history, ...live]) {
      const i = h.cfg.players.findIndex(p => p.name === me && !p.bot); if (h.cfg.demo || i < 0) continue;
      items.push({ id: h.id, tries: gameTries(replay(h.cfg, h.ev), i) });
    }
  }
  return { sessions, an: analyse(items.sort((a, b) => a.id - b.id).flatMap(x => x.tries)) };
}
const drillName = d => d.type === 'score' ? t('dScore') : d.type === 'dbl' ? t('dDbl', d.n) : d.type === 'co' ? t('dCo', d.n, d.n2) : t('dCheck');
const drillTile = d => d.type === 'score' ? 'T20' : d.type === 'dbl' ? 'D' + d.n : d.type === 'co' ? icon('play') : 'D';
function why(d, an) {
  if (d.type === 'score') return t('wScore'); if (d.type === 'co') return t('wCo'); if (d.type === 'check') return '';
  const x = an.get(d.n); return !x ? t('wNone') : x.t < SURE ? t('wFew', x.t) : t('wDbl', x.h, x.t, pct(an.avg));
}
const minutes = p => Math.max(1, Math.round(p.reduce((a, d) => a + d.list.length, 0) * 27 / 60));
function todayPlan(cd) { return plan(cd.an, store.coach.min, cd.sessions.at(-1), dayKey(Date.now()) + cd.sessions.length); }
function coachView() {
  const c = store.coach, now = Date.now(), cd = coachData(), { an, sessions } = cd, ids = sessions.map(r => r.id), p = todayPlan(cd), first = p[0].type === 'check', n = streak(ids, now), done = ids.some(i => dayKey(i) === dayKey(now));
  const focus = p.filter(d => d.type === 'dbl').map(d => an.get(d.n)).find(d => d?.drift), dr = focus?.drift;
  const tip = dr && (dr.k === 'in' ? t('tIn', focus.n) : dr.k === 'out' ? t('tOut', focus.n) : t('tSide', focus.n, dr.n));
  const known = an.doubles.filter(d => d.n !== 25 && d.t >= 6).sort((a, b) => a.fair - b.fair), top = Math.max(.1, ...known.map(d => d.rate));
  const runs = sessions.slice(-12).map(r => ({ r, q: rateOf(r), x: state(r).tries })), hi = Math.max(.1, ...runs.map(x => x.q)), sel = runs[bar ?? runs.length - 1] || runs.at(-1);
  const date = i => new Date(i).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
  return page('coach', `<h1>${t('coach')}</h1>
  ${c.demo ? `<div class="note"><span>${t('cSampleOn')}</span><button data-a="sample">${t('cSampleOff')}</button></div>` : ''}
  <div class="week">${week(ids, now).map(d => `<div class="${d.done ? 'done' : ''}${d.today ? ' now' : ''}">${new Date(d.t).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { weekday: 'short' }).slice(0, 2)}<i>${d.done ? icon('check') : ''}</i></div>`).join('')}</div>
  <p class="sm dim" style="text-align:center;margin-top:10px">${n > 1 ? t('cStreak', n) : n ? t('cStreak1') : t('cStreak0')}</p>
  <div class="plan"><h2>${c.run ? t('cResume') : first ? t('cCheckT') : done ? t('cDone') : t('cToday')}</h2>
  ${first && !c.run ? `<p class="dim">${t('cCheck')}</p>` : ''}
  ${first || c.run ? '' : `<div style="margin-top:12px">${seg('cmin', '', c.min, [[5, t('cMin', 5)], [10, t('cMin', 10)], [20, t('cMin', 20)]])}</div>`}
  <div class="rows" style="margin-top:8px">${(c.run?.drills || (first ? [] : p)).map(d => `<div class="row"><span class="tile">${drillTile(d)}</span><span><b>${drillName(d)}</b><small>${why(d, an)}</small></span>${d.goal ? `<span class="val">${t('goal', d.goal)}</span>` : ''}</div>`).join('')}</div>
  <button class="btn go" style="margin-top:12px" data-a="train">${c.run ? t('cResume') : done ? t('cAgain') : t('cStart')}</button>
  <p class="dim sm" style="text-align:center;margin-top:8px">${c.run ? '' : t('cAbout', minutes(p))}</p>${c.run ? `<button class="btn line" data-a="droprun">${t('cDrop')}</button>` : ''}</div>
  ${!c.demo && first ? `<button class="btn line w" style="margin-top:14px" data-a="sample">${t('cSample')}</button>` : ''}
  ${tip ? `<p class="tip">${tip}</p>` : ''}
  ${known.length ? `<h2>${t('cDoubles')}</h2>${known.slice(0, 8).map(d => `<div class="hb"><b>D${d.n}</b><div class="${d.t < SURE ? 'few' : ''}"><i style="width:${(d.rate / top * 100).toFixed(1)}%"></i></div><span>${pct(d.rate)} <small>${t('cOf', d.h, d.t)}</small></span></div>`).join('')}<p class="dim sm" style="margin-top:8px">${t('cDoublesH')}</p>` : ''}
  ${runs.length > 1 ? `<h2>${t('cTrend')}</h2><p style="margin-bottom:10px"><b>${pct(sel.q)}</b><span class="dim"> · ${date(sel.r.id)}, ${t('cOf', sel.x.filter(x => x.d.n === x.n && x.d.m === 2).length, sel.x.length)}</span></p><div class="vb">${runs.map((x, i) => `<button data-a="bar" data-v="${i}" aria-pressed="${x === sel}" aria-label="${date(x.r.id)}: ${pct(x.q)}"><i style="height:${(x.q / hi * 100).toFixed(1)}%"></i></button>`).join('')}</div><p class="dim sm" style="margin-top:8px">${t('cTrendH')}</p>` : ''}
  <p class="dim sm" style="margin-top:22px">${t('cBasis')}</p>`);
}
function trainView() {
  const run = store.coach.run, s = T, d = run.drills[s.i], r = s.res[s.i], co = d.type === 'co', free = s.phase === 'throw', n = s.darts.length, c = store.people[0].color;
  const route = co && free ? checkout(s.rem, 3 - n, 'double', coDouble(d, s.target)) || [] : [], count = d.type === 'score' ? t('cMarks') : co ? t('sCo') : t('cHits');
  const active = co ? null : d.type === 'score' ? x => x.n === 20 : x => x.n === s.target && x.m === 2;
  const [mc, mt] = s.event === 'hit' ? ['good', t('mHit')] : s.event === 'bust' ? ['bad', t('mCoBust')] : !free ? ['', t('mPull')] : route.length ? ['good', t('mCheck', route.map(label).join(', '))] : ['', n === 2 ? t('mLeft1') : t('mLeft', 3 - n)];
  return `<div class="view" data-key="train" style="--c:${c}">
  <div class="top"><button class="ico" data-a="leave" aria-label="${t('back')}">${icon('back')}</button><div><b>${drillName(d)}</b><small class="dim">${t('cStep', s.i + 1, run.drills.length)}</small></div>${topTools()}</div>
  <div class="cards"><div class="card cur"><div class="nm">${t('cVisit', r.done + (free ? 1 : 0), d.list.length)}</div><strong>${co ? s.rem : d.type === 'score' ? 'T20' : 'D' + s.target}</strong></div>
  <div class="card" style="flex-grow:1.2"><div class="nm">${count}</div><strong>${r.hits}</strong><div class="subl">${d.goal ? t('goal', d.goal) : t('noGoal')}</div></div></div>
  <div class="steps">${s.res.map(x => `<i style="flex:${x.list.length}"><u style="width:${x.done / x.list.length * 100}%"></u></i>`).join('')}</div>
  <div class="visit">${[0, 1, 2].map(i => { const x = s.darts[i], g = route[i - n]; return x ? `<div data-key="d${i}${label(x)}" class="slot set"><b>${x.n ? label(x) : 'Miss'}</b><small>${points(x)}</small></div>` : `<div data-key="e${i}" class="slot${i === n && free ? ' now' : ''}${g ? ' ghost' : ''}"><b>${g ? label(g) : ''}</b><small>${g ? t('tip') : 'Dart ' + (i + 1)}</small></div>`; }).join('')}<div class="slot sum"><b>+${s.got}</b><small>${count}</small></div></div>
  <div class="msg ${mc}" role="status">${mt}</div>${boardArea(active, route[0], free)}
  ${actBar(run.ev.length, free, 'next', free, free ? t('dartOf', n + 1) : t('nextVisit'))}</div>${s.phase === 'over' ? trainSheet() : ''}`;
}
const reached = s => s.res.filter(r => r.goal && r.hits >= r.goal).length;
function trainSheet() {
  const goals = T.res.filter(r => r.goal).length;
  return `<div class="sheet" data-key="trained"><div role="dialog" aria-label="${t('cResult')}"><h2>${t('cResult')}</h2>${goals ? `<p class="dim">${t('cSaved', reached(T), goals)}</p>` : ''}<div style="margin:12px 0 20px">
  ${goals ? T.res.map(r => `<div class="goalr"><span>${drillName(r)}<br><small class="dim">${t('goal', r.goal)}</small></span><b>${r.hits}</b>${r.hits >= r.goal ? icon('check') : '<svg class="i" aria-hidden="true"></svg>'}</div>`).join('')
    : [...new Set(T.res[0].list)].map(n => { const a = T.tries.filter(x => x.n === n); return `<div class="goalr"><span>Double ${n}</span><b>${a.filter(x => x.d.n === n && x.d.m === 2).length}/${a.length}</b></div>`; }).join('')}</div>
  <div class="two"><button class="btn line" data-a="undo">${icon('undo')} ${t('lastDart')}</button><button class="btn go" data-a="trained">${t('cSave')}</button></div></div></div>`;
}
const callTarget = () => { if (T.phase === 'throw' && T.rem && !T.darts.length) sayNum(T.rem); };
function trainDart(x) {
  if (T.phase !== 'throw') return;
  store.coach.run.ev.push(x); feel(x); stick(x, store.people[0].color); render();
  if (T.phase === 'throw') return;
  const r = T.res[T.i], crowd = store.set.crowd && sound();
  if (T.event === 'hit') { say(store.set.callLang === 'en' ? 'Game shot!' : 'Game Shot!'); if (crowd) crowd.cheer(1); }
  else if (r.goal && r.hits >= r.goal && r.hits - T.got < r.goal) { toast(t('mGoal', drillName(r))); if (crowd) crowd.cheer(1); }
}
function trainNext() { store.coach.run.ev.push('next'); render(); callTarget(); }

/* ---------- Profil ---------- */
const moodOf = s => Object.keys(MOODS).find(k => Object.entries(MOODS[k]).every(([a, b]) => s[a] === b)) || 'own';
const MOODN = { calm: 'calm', pub: 'pubS', arena: 'arenaS', own: 'fine' };
function profileView() {
  const me = store.people[0], r = collect(me.name), s = store.set, mine = r.name === me.name, mood = moodOf(s);
  return page('profile', `<div class="head" style="justify-content:start;gap:16px">${ava(me.name, me.color, 'big')}<div><h1>${esc(me.name)}</h1>${me.nick ? `<p class="dim">${esc(me.nick)}</p>` : ''}</div></div>
  ${kpis([[mine ? num(r.pts / r.darts * 3) : '–', t('sAvg')], [mine && r.hf || '–', t('sHf')], [mine ? r.s180 : 0, t('k180')]])}
  <div class="rows" style="margin-top:24px">${link('person', 0, 'edit', t('edit'))}${link('sub', 'people', 'people', t('people'), store.people.length - 1)}</div>
  <div class="rows" style="margin-top:14px">${link('sub', 'look', 'look', t('look'), [...new Set([THEMES[s.theme].name[li()], BOARDS[s.board].name[li()]])].join(', '))}
  ${link('sub', 'sound', s.on ? 'sound' : 'mute', t('sound'), !s.on ? (li() ? 'Off' : 'Aus') : mood === 'own' ? '' : t(MOODN[mood]))}${link('sub', 'flow', 'flow', t('flow'))}</div>
  <div class="rows" style="margin-top:14px">${optRow(t('lang'), '', seg('pref', 'lang', s.lang, [['de', 'Deutsch'], ['en', 'English']]))}${link('sub', 'data', 'data', t('data'))}</div>${pwa ? `<div class="rows" style="margin-top:14px">${link('sub', 'install', 'install', t(pwa.installed ? 'iDone' : 'iGet'), pwa.offline === 'ready' ? t('iOff') : '')}</div>` : ''}`);
}
function personView() {
  const i = ui.person ?? 0, p = store.people[i], col = ui.color ?? p?.color ?? COLORS[i % COLORS.length], s = store.set;
  return sub('person-' + i, p ? esc(p.name) : t('newPlayer'), `<form data-f="person" id="pform">
  <div class="head" style="justify-content:start;gap:16px;margin-top:6px">${ava(p?.name || '?', col, 'big')}<label style="flex:1"><small class="dim">${t('name')}</small><input type="text" id="pname" maxlength="16" value="${esc(p?.name || '')}" autocomplete="off"></label></div>
  <h2>${t('color')}</h2><div class="dots">${COLORS.map((c, k) => `<button type="button" data-a="color" data-v="${c}" style="--c:${c}" aria-pressed="${c === col}" aria-label="${t('color')} ${k + 1}"></button>`).join('')}</div>
  <h2>${t('nick')}</h2><input type="text" id="pnick" maxlength="24" value="${esc(p?.nick || '')}" autocomplete="off" aria-label="${t('nick')}"><p class="dim sm" style="margin-top:6px">${t('nickHint')}</p></form>
  ${i === 0 ? `<h2>${t('myD')}</h2>${seg('pref', 'fav', s.fav, [[0, t('any')], [20, 'D20'], [16, 'D16'], [18, 'D18'], [12, 'D12'], [10, 'D10']])}<p class="dim sm" style="margin-top:6px">${t('myDHint')}</p>` : ''}
  ${i > 0 && p ? `<button class="btn line w" style="margin-top:28px;color:var(--bad)" data-a="delperson" data-v="${i}">${t('delP', esc(p.name))}</button>` : ''}`,
  `<div class="foot"><button class="btn go w" form="pform">${t('save')}</button></div>`);
}
const peopleView = () => sub('people', t('people'), `${store.people.length > 1 ? `<div class="rows">${store.people.map((p, i) => i ? `<button class="row" data-a="person" data-v="${i}">${ava(p.name, p.color)}<span><b>${esc(p.name)}</b>${p.nick ? `<small>${esc(p.nick)}</small>` : ''}</span>${icon('fwd')}</button>` : '').join('')}</div>` : `<p class="dim">${t('addPeople')}</p>`}`,
  `<div class="foot"><button class="btn go w" data-a="person" data-v="${store.people.length}">${icon('plus')}${t('newPlayer')}</button></div>`);
function heroPick() { // Vorschau startet bei jedem Antippen neu, dafür sorgt der wechselnde data-key
  const c = heroCard(lookKit(), true), k = store.set.hero;
  return `<div class="chips" style="margin:0 0 12px">${Object.entries(HEROES).map(([id, x]) => `<button data-a="hero" data-v="${id}" aria-pressed="${id === k}">${x[li()]}</button>`).join('')}</div>
  <div class="${c.cls} demo" data-key="hero-${k}-${ui.heroN || 0}" aria-hidden="true">${c.html}</div>
  <p class="dim sm" style="margin:10px 0">${HEROES[k][2 + li()]}</p><button class="btn line" data-a="hero" data-v="${k}">${t('replay')}</button>`;
}
const lookView = () => sub('look', t('look'), `
  <h2 style="margin-top:8px">${t('lookT')}</h2><div class="chips" style="margin-top:0">${Object.entries(LOOKS).map(([k, x]) => `<button data-a="look" data-v='"${k}"' aria-pressed="${k === store.look}">${x.name}</button>`).join('')}</div><p class="dim sm" style="margin-top:8px">${t('lookH')}</p>
  ${store.look === 'poster' ? `<h2>${t('tilesT')}</h2>${seg('pref', 'tileLook', store.set.tileLook, [['tint', t('tilesC')], ['photo', t('tilesP')]])}<div class="mg demo${store.set.tileLook === 'tint' ? ' tint' : ''}" aria-hidden="true" style="margin-top:12px">${['x01', 'cricket'].map(k => `<div class="mc ${k}">${art(k)}<b>${NAMES[k]}</b><small>${MODE_TEXT[k][0][li()]}</small></div>`).join('')}</div>` : ''}
  <h2>${t('heroT')}</h2>${store.look === 'poster' ? heroPick() : `<p class="dim sm">${t('heroH')}</p>`}
  <h2>${t('boardT')}</h2><div class="pick">${Object.entries(BOARDS).map(([k, b]) => `<button data-a="pref" data-k="board" data-v='"${k}"' aria-pressed="${store.set.board === k}">${boardSVG({ id: k, g: geo(), values: store.values, attrs: 'aria-hidden="true"' })}${b.name[li()]}</button>`).join('')}</div>
  <p class="dim sm" style="margin-top:10px">${t('clearHint')}</p>
  <h2>${t('app')}</h2><div class="pick">${Object.entries(THEMES).map(([k, x]) => `<button data-a="pref" data-k="theme" data-v='"${k}"' aria-pressed="${store.set.theme === k}"><div class="sw1" style="background:${x.bg};color:${x.ink}"><b>501</b><span><i style="background:${x.up2}"></i><i style="background:${x.acc}"></i><i style="background:${x.good}"></i></span></div>${x.name[li()]}</button>`).join('')}</div>
  <h2>${t('preview')}</h2><div style="max-width:400px;margin:auto">${boardSVG({ g: geo(), values: store.values, attrs: 'aria-hidden="true"' })}</div>`);
const slider = (k, v, x) => `<div class="row wrap"><span><b>${x}</b></span><input type="range" min="0" max="1" step="0.05" value="${v}" data-r="${k}" aria-label="${x}" style="flex:1 1 160px"></div>`;
function soundView() {
  const s = store.set, mood = moodOf(s);
  return sub('sound', t('sound'), `<div class="rows">${flag('flag', 'on', s.on, t('sOn'))}${slider('vol', s.vol, t('vol'))}</div>
  <h2>${t('mood')}</h2>${seg('mood', '', mood, [['calm', t('calm')], ['pub', t('pubS')], ['arena', t('arenaS')]])}<p class="dim sm" style="margin-top:8px">${t('mood_' + mood)}</p>
  <h2>${t('listen')}</h2><div class="chips" style="margin-top:0">${[['180', '180'], ['177', '177'], ['174', '174'], ['171', '171'], ['150', '150'], ['140', '140'], ['perfect', '9-Darter'], ['match', 'Game Shot'], ['bust', 'Bust'], ['amb', t('sAmb')], ['chant', t('sChant')]].map(([k, x]) => `<button data-a="demo" data-v="${k}">${x}</button>`).join('')}</div>
  <details data-key="fine"><summary><span>${t('fine')}</span>${icon('fwd')}</summary><div class="rows">
  ${flag('flag', 'hit', s.hit, t('sHit'))}${flag('flag', 'caller', s.caller, t('sCall'), t('sCallHint'))}
  ${flag('flag', 'crowd', s.crowd, t('sCrowd'), t('sCrowdHint'))}${slider('amb', s.amb, t('sAmb'))}${flag('flag', 'chant', s.chant, t('sChant'), t('sChantHint'))}</div></details>
  <p class="dim sm" style="margin-top:16px">${t('proto')}</p>`);
}
const flowView = () => sub('flow', t('flow'), `<div class="rows">${flag('values', '', store.values, t('vals'), t('valsHint'))}${flag('flag', 'hint', store.set.hint, t('tips'), t('tipsHint'))}${flag('flag', 'own', store.set.own, t('own'), t('ownHint'))}${flag('auto', '', store.auto, t('auto'), t('autoHint'))}${flag('flag', 'big', store.set.big, t('big'), t('bigHint'))}${flag('flag', 'vib', store.set.vib, t('vib'), t('vibHint'))}${optRow(t('hand'), t('handHint'), seg('pref', 'hand', store.set.hand, [['left', t('left')], ['right', t('right')]]))}</div>
  <h2>${t('gT')}</h2><div class="rows">${['gHold', 'gSwipe', 'gLens', 'gBack'].filter(k => k !== 'gHold' || store.look === 'poster').map(k => `<div class="row"><span><b>${t(k)}</b><small>${t(k + 'H')}</small></span></div>`).join('')}</div>`);
const nHist = () => store.history.length + store.coach.sessions.length;
/* Sicherung als Datei, nur auf der Webseite (im Artefakt sind Downloads gesperrt). OLD = Stand vor dem letzten Einlesen. */
const OLD = KEY + '-alt', hasOld = () => { try { return !!localStorage.getItem(OLD); } catch { return false; } }, dropOld = () => { try { localStorage.removeItem(OLD); } catch {} };
const day = ms => new Date(ms).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
async function backup() {
  const now = Date.now(), file = new File([pack(store, now)], fileName(), { type: 'application/json' });
  const done = () => { store.saved = now; render(); toast(t('bDone')); };
  if (isIOS() && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return done(); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'), url = URL.createObjectURL(file); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000); done();
}
/* Ergebnisbild: liegt als Datei bereit, bevor geteilt wird, denn Teilen klappt nur direkt beim Tippen. */
const longDay = d => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x).toLocaleDateString(li() ? 'en-GB' : 'de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); };
const full = c => title(c) + (c.mode === 'x01' ? ' ' + { double: 'Double Out', master: 'Master Out', single: 'Single Out' }[c.out] : '');
function cardModel(kind) {
  if (kind === 'notice') { const n = store.pub.next, s = store.seasons.at(-1), rows = n.table ? seasonTable(s).slice(0, 5).map(p => [p.rank, p.name, p.points]) : [];
    return { title: n.title.trim() || t('kEvening'), when: n.date ? longDay(n.date) : '', time: n.time ? t('poClock', n.time) : '', note: n.note.trim(), table: rows.length ? { name: `${t('sTitle')}, ${s.name}`, rows } : null, brand: store.pub.name.trim() }; }
  const brand = store.pub.name.trim(), names = (a, n) => a.map(p => p.name).join(', ').slice(0, n);
  if (kind === 'season') { const s = store.seasons[ui.season ?? store.seasons.length - 1] || store.seasons.at(-1), rows = seasonTable(s); return { kicker: t('sTitle'), title: s.name, rows: rows.slice(0, 8).map(p => [p.rank, p.name, p.points]), darts: [{ n: 20, m: 3 }], brand, date: day(Date.now()) }; }
  if (kind === 'cup') { const c = store.cup, pl = places(c), list = c.players.map((p, i) => ({ name: p.name, place: pl[i] })).sort((a, b) => a.place - b.place), st = cupView(c).podium.length;
    return { kicker: c.name, title: list[0].name, sub: t('cardWon', c.players.length), rows: list.slice(1, Math.max(3, st)).map(p => [p.place, p.name, '']), darts: [{ n: 20, m: 3 }, { n: 20, m: 3 }, { n: 20, m: 3 }], brand, date: day(c.id) }; }
  const w = S.winner !== null ? S.players[S.winner] : S.players[0], x = w.st, c = S.cfg, rest = S.players.filter(p => p !== w), duo = S.players.length === 2 && (c.legs > 1 || c.sets > 1);
  const stats = c.mode === 'x01' ? [[num(x.pts / x.darts * 3), t('sAvg')], x.hiFin ? [x.hiFin, t('sHf')] : [x.darts, t('sDarts')], x.s180 ? [x.s180, t('k180')] : [x.hiVisit, t('sBest')]]
    : c.mode === 'cricket' ? [[w.score, t('sPts')], [num(x.marks / x.darts * 3, 2), t('sMpr')], [x.darts, t('sDarts')]] : [[w.score, t(c.mode === 'clock' ? 'sNum' : 'sPts')], [num(x.target / x.darts * 100, 0) + ' %', t('sRate')], [x.darts, t('sDarts')]];
  const k = c.sets > 1 ? 'sets' : 'legs', sub = S.draw ? names(S.players, 60) : !rest.length ? t(w.out ? 'out1' : 'done1') : duo ? t('cardDuo', w[k], rest[0][k], rest[0].name) : t('cardVs', names(rest, 50));
  return { kicker: c.cup && store.cup?.id === c.cup.id ? `${store.cup.name}, ${full(c)}` : full(c), title: S.draw ? t('draw') : w.name, sub, stats, darts: S.visit.darts, brand, date: day(store.game.id || Date.now()) };
}
async function makeCard() {
  const k = ui.card, run = k.run = (k.run || 0) + 1, poster = store.look === 'poster';
  let logo = null; if (store.pub.logo) { logo = new Image(); logo.src = store.pub.logo; try { await logo.decode(); } catch { logo = null; } }
  const note = k.kind === 'notice', look = { light: k.format === 'light', colors: THEMES[store.set.theme], board: BOARDS[store.set.board], logo, photo: k.photo, num: poster ? '"Anton"' : '"Familjen Grotesk"', numWeight: poster ? 400 : 700, body: poster ? '"Figtree"' : '"Familjen Grotesk"', upper: poster };
  const blob = await (note ? drawPoster(k.model, look) : drawCard(k.format, k.model, look)).catch(() => null);
  if (ui.card !== k || run !== k.run) return;
  if (!blob) { ui.card = null; render(); return toast(t('cardBad')); }
  if (k.url) URL.revokeObjectURL(k.url); k.url = URL.createObjectURL(blob); k.file = new File([blob], `wurflinie-${{ match: 'match', cup: 'turnier', season: 'rangliste', notice: 'aushang' }[k.kind]}.${blob.type === 'image/jpeg' ? 'jpg' : 'png'}`, { type: blob.type });
  if (note) { const b = new Uint8Array(await blob.arrayBuffer()); if (ui.card !== k || run !== k.run) return; k.pdf = new File([pdf(b, ...A4)], 'wurflinie-aushang.pdf', { type: 'application/pdf' }); }
  render();
}
const cardSheet = k => { const note = k.kind === 'notice', name = t(note ? 'poT' : 'cardB'); return `<div class="sheet" data-key="card"><div role="dialog" aria-label="${name}"><div class="qh"><h2>${name}</h2><button class="ico" data-a="cardx" aria-label="${t('close')}">${icon('x')}</button></div>
  <div class="cardv ${k.format}">${k.url ? `<img src="${k.url}" alt="${name}: ${esc(k.model.title)}">` : ''}</div>
  ${seg('cardf', '', k.format, note ? [['color', t('poColor')], ['light', t('poLight')]] : [['post', t('cardPost')], ['story', t('cardStory')]])}
  <div class="two" style="margin-top:10px">${note ? `<button class="btn" data-a="cards" data-v="file" ${k.file ? '' : 'disabled'}>${t('poImg')}</button><button class="btn go" data-a="cards" data-v="pdf" ${k.file ? '' : 'disabled'}>${t('poPdf')}</button>` : `<button class="btn" data-a="cardp">${t(k.photo ? 'cardPx' : 'cardP')}</button><button class="btn go" data-a="cards" data-v="file" ${k.file ? '' : 'disabled'}>${t('cardGo')}</button>`}</div>
  <p class="dim sm" style="margin-top:10px">${t(!pwa ? 'cardHold' : note ? 'poH' : 'cardH')}</p></div></div>`; };
let picker = null;
function chooseFile(accept, fn) {
  picker?.remove(); picker = document.createElement('input'); picker.type = 'file'; picker.accept = accept; picker.hidden = true; document.body.append(picker);
  picker.onchange = () => { const f = picker.files[0]; if (f) fn(f); }; picker.click();
}
/** Logo auf höchstens 320 Pixel verkleinern; als neu gezeichnetes Bild enthält es nichts außer Pixeln. */
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode(); const w = img.naturalWidth || 320, h = img.naturalHeight || 320, k = Math.min(1, 320 / Math.max(w, h)) || 1, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } catch { return ''; } finally { URL.revokeObjectURL(url); }
}
function restore() {
  chooseFile('.json,application/json', async f => {
    let r;
    try { if (f.size > MAX_BYTES) throw new Error('format'); r = unpack(await f.text(), defaults()); } catch (e) { return toast(t(e.message === 'newer' ? 'bNewer' : 'bBad')); }
    ask(t('bAskT'), `${t('bAsk', r.saved ? day(r.saved) : '?', r.people, r.games)}${r.dropped ? ' ' + t('bDrop', r.dropped) : ''}`, t('bYes'), () => swap(r.store));
  });
}
function swap(next) {
  try { localStorage.setItem(OLD, JSON.stringify(store)); } catch { dropOld(); }
  hush(); clearTimeout(timer); edit = null; who = null; load(next); snd?.volume(store.set.vol); go('home'); toast(t('bBack'));
}
const dataView = () => sub('data', t('data'), `<p class="dim" style="margin-bottom:16px">${t('dataHint')}</p>${pwa ? `<div class="rows"><button class="row" data-a="backup"><span><b>${t('bSave')}</b><small>${store.saved ? t('bLast', day(store.saved)) : t('bSaveH')}</small></span></button><button class="row" data-a="restore"><span><b>${t('bLoad')}</b><small>${t('bLoadH')}</small></span></button>${hasOld() ? `<button class="row" data-a="older"><span><b>${t('bOld')}</b><small>${t('bOldH')}</small></span></button>` : ''}</div><h2>${t('del')}</h2>` : ''}<div class="rows"><button class="row" data-a="delhist" ${nHist() ? '' : 'disabled'}><span><b>${t('delH')}</b></span><span class="val">${nHist()}</span></button><button class="row" data-a="reset"><span><b style="color:var(--bad)">${t('delA')}</b></span></button></div>`);
/** Installation und Offline-Stand, nur auf der Webseite: website/pwa.js meldet sich über setPwa. */
let pwa = null;
export const setPwa = p => { pwa = { ...pwa, ...p }; if (store.view === 'profile') render(); };
const installView = () => { const p = pwa || {}, how = p.ios ? 'iIos' : 'iAnd';
  return sub('install', t(p.installed ? 'iDone' : 'iGet'), `<p class="dim" style="margin-bottom:16px">${t(p.installed ? 'iDoneH' : 'iWhy')}</p>
  ${p.installed ? '' : p.prompt ? `<button class="btn go" data-a="install" style="width:100%">${t('iBtn')}</button>` : `<div class="rows">${[1, 2, 3].map(i => `<div class="row"><span class="tile">${i}</span><span><b>${t(how + i)}</b>${t(how + i + 'H') ? `<small>${t(how + i + 'H')}</small>` : ''}</span></div>`).join('')}</div>${p.ios ? `<p class="dim sm" style="margin-top:14px">${t('iOwn')}</p>` : ''}`}
  <h2>${t('iOffT')}</h2><div class="rows"><div class="row"><span><b>${t({ ready: 'iReady', load: 'iLoad' }[p.offline] || 'iNo')}</b><small>${t({ ready: 'iReadyH', load: 'iLoadH' }[p.offline] || 'iNoH')}</small></span></div></div>`); };
const KU = cupUi({ store: () => store, t, esc, icon, num, seg, optRow, flag, link, sub, ava, title, colorsOf, mark, tgt, day });
const SUBS = { cup: () => store.cup ? KU.overview() : KU.setup(), season: () => KU.season(ui), regular: () => KU.regular(ui), pub: () => KU.pub(), notice: () => KU.notice(), setup: setupView, person: personView, people: peopleView, look: lookView, sound: soundView, flow: flowView, data: dataView, install: installView };
/** Schnellmenü beim Gedrückthalten einer Kachel. */
const quickSheet = m => { const ps = store.setup.players, cfg = { ...store.setup, mode: m };
  return `<div class="sheet" data-key="quick"><div role="dialog" aria-label="${NAMES[m]}"><div class="qh"><h2>${title(cfg)}</h2><button class="ico" data-a="qclose" aria-label="${t('close')}">${icon('x')}</button></div><p class="dim">${ps.length ? ps.map(p => esc(p.name)).join(', ') : t('none')}</p>
  <ul class="qr">${MODE_TEXT[m][1][li()].map(r => `<li>${r}</li>`).join('')}</ul><div class="two"><button class="btn" data-a="mode" data-v="${m}">${t('qSet')}</button><button class="btn go" data-a="qstart" ${ps.length ? '' : 'disabled'}>${t('qGo')}</button></div></div></div>`; };
const askSheet = a => `<div class="sheet" data-key="ask"><div role="alertdialog" aria-label="${a.title}"><h2>${a.title}</h2><p class="dim" style="margin-bottom:20px">${a.text}</p><div class="two"><button class="btn" data-a="no">${a.no || t('cancel')}</button><button class="btn go" data-a="yes">${a.yes}</button></div></div></div>`;
/** Zurück aus einem laufenden Spiel oder Training: pausieren oder ganz beenden. */
const leaveSheet = () => { const tr = store.view === 'train'; return `<div class="sheet" data-key="leave"><div role="dialog" aria-label="${t(tr ? 'lvTrT' : 'lvT')}"><div class="qh"><h2>${t(tr ? 'lvTrT' : 'lvT')}</h2><button class="ico" data-a="stay" aria-label="${t('close')}">${icon('x')}</button></div>
  <p class="dim" style="margin-bottom:20px">${t(tr ? 'lvTrH' : 'lvH')}</p><button class="btn go w" data-a="pause">${t('lvLater')}</button><button class="btn line w bad" style="margin-top:8px" data-a="quit">${t(tr ? 'lvTrEnd' : 'lvEnd')}</button></div></div>`; };

/* ---------- Darstellung ---------- */
// Gleicht das DOM an, statt es zu ersetzen: Übergänge, Fokus und Scrollposition bleiben erhalten.
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.key !== b.dataset?.key) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name) && x.name !== 'open') a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  kids(a, b);
}
function kids(a, b) {
  const x = [...a.childNodes].filter(n => n.nodeType !== 8), y = [...b.childNodes];
  y.forEach((n, i) => x[i] ? morph(x[i], n) : a.append(n));
  x.slice(y.length).forEach(n => n.remove());
}
/** Leiste über dem Handy-Rahmen: Designs durchklicken, der aktuelle Bildschirm bleibt stehen. */
const looksEl = document.getElementById('looks');
function drawLooks() {
  const x = document.createElement('template'), arr = (d, l) => `<button class="arr" data-step="${d}" aria-label="${l}">${icon(d < 0 ? 'back' : 'fwd')}</button>`;
  x.innerHTML = arr(-1, li() ? 'Previous design' : 'Vorheriges Design') + `<div>${Object.entries(LOOKS).map(([k, l], i) => `<button data-look-id="${k}" aria-pressed="${k === store.look}">${i + 1} ${l.name}</button>`).join('')}</div>` + arr(1, li() ? 'Next design' : 'Nächstes Design');
  kids(looksEl, x.content);
}
looksEl.addEventListener('click', e => {
  const b = e.target.closest('button'), ids = Object.keys(LOOKS); if (!b) return;
  setLook(b.dataset.lookId || ids[(ids.indexOf(store.look) + +b.dataset.step + ids.length) % ids.length]);
  looksEl.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' });
});
function setLook(id) {
  if (id === store.look || !LOOKS[id]) return;
  store.looks[store.look] = { theme: store.set.theme, board: store.set.board };
  store.look = id; Object.assign(store.set, store.looks[id] || { theme: LOOKS[id].theme, board: LOOKS[id].board }); render();
}
function render() {
  useLook(store.look); drawLooks();
  counts.forEach(j => j.on = false); counts = [];
  if (store.view === 'game' && !store.game) store.view = 'home';
  if (store.view === 'train' && !store.coach.run) store.view = 'coach';
  const wasGame = app.dataset.v === store.view, old = [...app.querySelectorAll('.card strong')].map(e => e.textContent);
  document.documentElement.lang = store.set.lang; document.documentElement.style.cssText = themeCss(THEMES[store.set.theme]);
  if (store.view === 'game') { S = replay(store.game.cfg, store.game.ev); archive(); }
  if (store.cup) syncNight(store.seasons, store.cup);
  if (store.view === 'train') T = state(store.coach.run);
  const tpl = document.createElement('template');
  const html = store.view === 'game' ? gameView() : store.view === 'train' ? trainView() : store.sub && SUBS[store.sub] ? SUBS[store.sub]() : { home: homeView, stats: statsView, coach: coachView, profile: profileView }[store.view]();
  tpl.innerHTML = (html + (ui.match && store.cup && store.sub === 'cup' ? KU.matchSheet(ui) : '') + (ui.quick ? quickSheet(ui.quick) : '') + (ui.card ? cardSheet(ui.card) : '') + (ui.leave ? leaveSheet() : '') + (ui.ask ? askSheet(ui.ask) : '')).replace(/>\s+</g, '><');
  kids(app, tpl.content);
  if (document.documentElement.classList.contains('tv-on')) drawTv();
  app.dataset.v = store.view;
  app.classList.toggle('big', store.set.big);
  if (store.view === 'game') {
    if (wasGame) countUp(old);
    const row = app.querySelector('.cards'), cur = app.querySelector('.card.cur');
    row.scrollTo({ left: cur.offsetLeft - row.offsetLeft - 10, behavior: wasGame && !calm.matches ? 'smooth' : 'auto' });
  }
  if (store.view === 'train' && wasGame) countUp(old);
  schedule(); fanSync(app); scrolled(); track();
  ambience(); save();
}
function drawTv() { const x = document.createElement('template'); x.innerHTML = KU.tv().replace(/>\s+</g, '><'); kids(document.getElementById('tvs'), x.content); }
addEventListener('tv', drawTv);
let tvWas = 0;
setInterval(() => { if (!document.documentElement.classList.contains('tv-on')) return; const p = KU.tvPage(); if (p !== tvWas) { tvWas = p; drawTv(); } }, 1000);
addEventListener('storage', e => { if (!tvTab() || e.key !== KEY || !e.newValue) return; try { load(JSON.parse(e.newValue)); render(); } catch {} });
const go = (view, s = null) => { if (view !== 'game') hush(); store.view = view; store.sub = s; edit = null; ui = {}; if (view === 'game') own = costs(coachData(false).an); render(); };
/** Für die Kommentare auf der Webseite (website/notes.js): aktuelle Ansicht nennen und wieder öffnen. */
export const screenState = () => ({ look: store.look, view: store.view, sub: store.sub || '', mode: store.setup.mode });
export function showScreen(s) {
  if (NAMES[s.mode]) store.setup.mode = s.mode;
  if (s.view !== 'game') { if (untouched(store.game)) store.game = null; } else if (!store.game) store.game = example();
  setLook(s.look); go(['home', 'game', 'train', 'coach', 'stats', 'profile'].includes(s.view) ? s.view : 'home', Object.hasOwn(SUBS, s.sub) ? s.sub : null);
}
/** Neues Spiel starten; vorher fragen, falls ein anderes läuft. */
function launch(cfg) {
  const g = store.game;
  if (g && !g.cfg.demo && g.ev.length && replay(g.cfg, g.ev).phase !== 'over') ask(t('discardT'), t('discard', title(g.cfg)), t('discardY'), () => startGame(cfg));
  else startGame(cfg);
}
function addGuest(name, extra = {}) {
  const p = store.cupSetup.players; name = name.trim(); if (!name || p.length >= CUP_MAX) return false;
  if (p.some(q => q.name.toLowerCase() === name.toLowerCase())) { toast(t('taken')); return false; }
  p.push({ name, ...extra }); return true;
}
function startGame(cfg) {
  store.game = { cfg: structuredClone(cfg), ev: [] }; sheet = true; go('game');
  const p = S.players[0], en = store.set.callLang === 'en';
  if (S.players.length > 1) say(en ? `${callName(p)} to throw first. Game on!` : `${callName(p)} beginnt. Game on!`); else say('Game on!');
}
const ask = (title, text, yes, fn, no) => { ui.ask = { title, text, yes, fn, no }; render(); };
function savePerson(name, nick) {
  const i = ui.person ?? 0, p = store.people[i];
  name = name.trim(); if (!name) return;
  const lower = name.toLowerCase();
  if (store.people.some((q, k) => k !== i && q.name.toLowerCase() === lower) || [...store.setup.players, ...store.game?.cfg.players || []].some(q => q.bot && q.name.toLowerCase() === lower)) return toast(t('taken'));
  const color = ui.color ?? p?.color ?? COLORS[i % COLORS.length];
  if (p && p.name !== name) // Umbenennen zieht Statistik und laufendes Spiel mit
    for (const c of [store.setup, store.game?.cfg, ...store.history.map(h => h.cfg)]) for (const q of c?.players || []) if (!q.bot && q.name === p.name) q.name = name;
  store.people[i] = { name, color, nick: nick.trim() };
  go('profile', i ? 'people' : null); toast(t('saved'));
}
const ACT = {
  look: v => setLook(JSON.parse(v)), hero(v) { store.set.hero = v; ui.heroN = (ui.heroN || 0) + 1; heroAgain(); render(); }, home: () => go('home'), stats: () => go('stats'), profile: () => go('profile'), resume: () => go('game'),
  sub: v => go('profile', v), back() { if (store.sub === 'regular') { const s = ui.season; go('home', 'season'); ui.season = s; return render(); } if (['season', 'pub', 'notice'].includes(store.sub)) return go('home', 'cup'); store.view === 'home' ? store.sub === 'setup' ? morphTo(store.setup.mode, () => go('home')) : go('home') : go('profile', store.sub === 'person' && (ui.person ?? 0) > 0 ? 'people' : null); },
  person(v) { go('profile', 'person'); ui.person = +v; render(); }, color(v) { ui.color = v; render(); },
  values() { store.values = !store.values; render(); }, auto() { store.auto = !store.auto; render(); },
  flag(v) { store.set[v] = !store.set[v]; if (v === 'on' && !store.set.on || v === 'caller') hush(); if (v === 'on') speaker?.wake(store.set.on); render(); }, pref(v, k) { store.set[k] = JSON.parse(v); render(); },
  mood(v) { Object.assign(store.set, MOODS[JSON.parse(v)], { on: true }); render(); },
  demo(v) {
    hush(); const p = store.people[0], a = snd; if (!a) return;
    if (v === 'chant') return a.chant(undefined, .035);
    if (v === 'amb') { a.ambience(store.set.amb || .5); clearTimeout(later[0]); later[0] = setTimeout(ambience, 4500); return; }
    react({ k: +v && v !== '180' ? '140' : v, score: +v || 0, darts: 9, finish: v === 'perfect' ? 141 : 0 }, p, 'x01', true);
  },
  leave() {
    const tr = store.view === 'train', g = store.game;
    if (tr ? !store.coach.run.ev.length : !g.ev.length || untouched(g)) return ACT.quit(true); // noch kein Wurf: nichts zu verlieren
    if ((tr ? T : S).phase === 'over') return ACT.pause();
    ui.leave = true; render();
  },
  stay() { ui.leave = null; render(); }, pause: () => go(store.view === 'train' ? 'coach' : 'home'),
  quit(quiet) {
    clearTimeout(timer); hush(); const tr = store.view === 'train', k = store.game?.cfg.cup;
    if (tr) { store.coach.run = null; go('coach'); } else { store.game = null; go('home', k && store.cup?.id === k.id ? 'cup' : null); }
    if (quiet !== true) toast(t(tr ? 'lvTrOk' : 'lvOk'));
  },
  endgame: () => ask(t('lvEndT'), t('lvH'), t('lvEnd'), () => ACT.quit(), t('lvKeep')),
  coach: () => morphTo('coach', () => go('coach')), bar(v) { bar = +v; render(); }, cmin(v) { store.coach.min = JSON.parse(v); render(); },
  sample() { const c = store.coach; if (c.demo) { c.sessions = c.sessions.filter(r => !r.demo); if (c.run?.demo) c.run = null; } c.demo = !c.demo; bar = null; render(); app.querySelector('.page').scrollTop = 0; },
  train() { const c = store.coach; c.run ??= { id: Date.now(), demo: c.demo, drills: todayPlan(coachData()), ev: [] }; go('train'); callTarget(); },
  trained() { const c = store.coach; c.sessions.push(c.run); c.run = null; bar = null; go('coach'); toast(t('saved')); },
  droprun: () => ask(t('cDrop'), t('cDropT'), t('del'), () => { store.coach.run = null; render(); }),
  miss: () => dartIn({ ...MISS }), next, undo() {
    if (store.view === 'train') { const e = store.coach.run.ev; while (e.length && e.pop() === 'next'); hush(); return render(); }
    const g = store.game; edit = null; hush(); g.ev = undo(g.cfg, g.ev); render(); },
  edit(v) { edit = edit === +v ? null : +v; render(); }, result() { sheet = true; render(); }, install() { pwa?.prompt?.(); },
  rematch() { const c = structuredClone(store.game.cfg); delete c.demo; c.players.push(c.players.shift()); startGame(c); },
  fan(v, k) { if (fanPick(app, +v, !calm.matches)) k ? ACT.mode(k) : ACT.resume(); },
  mode(v) { morphTo(v, () => { store.setup.mode = v; go('home', 'setup'); }); }, qclose() { ui.quick = null; render(); }, qstart() { const m = ui.quick; ui.quick = null; store.setup.mode = m; launch(store.setup); }, opt(v, k) { store.setup[k] = JSON.parse(v); render(); },
  up(v) { const p = store.setup.players; p.splice(v - 1, 0, p.splice(v, 1)[0]); render(); }, rm(v) { store.setup.players.splice(v, 1); render(); },
  join(v) { store.setup.players.push({ name: v }); render(); },
  panel(v) { ui.panel = ui.panel === v ? null : v; render(); if (ui.panel === 'new') document.getElementById('newname').focus(); },
  bot(v) {
    const p = store.setup.players, base = BOTS[v - 1].name[li()]; let n = base, k = 1;
    while ([...p, ...store.people].some(q => q.name === n)) n = `${base} ${++k}`;
    p.push({ name: n, bot: +v }); ui.panel = null; render();
  },
  start: () => launch(store.setup),
  cup: () => morphTo('cup', () => go('home', 'cup')), kopt(v, k) { store.cupSetup[k] = JSON.parse(v); render(); }, kthird() { store.cupSetup.third = !store.cupSetup.third; render(); },
  kjoin(v) { addGuest(v); render(); }, kout(v) { store.cupSetup.players.splice(v, 1); render(); },
  kbot() { // reihum verschieden starke Bots
    const p = store.cupSetup.players, k = p.filter(q => q.bot).length, b = BOTS[(k + 2) % 5], base = b.name[li()]; let n = base, i = 1;
    while (p.some(q => q.name === n)) n = `${base} ${++i}`;
    addGuest(n, { bot: b.level }); render();
  },
  kcreate() {
    const s = store.cupSetup, x01 = s.mode === 'x01';
    store.cup = { season: s.season, ...newCup({ name: s.name.trim() || t('kEvening'), format: s.format, third: s.third, players: s.players, cfg: { mode: s.mode, start: x01 ? s.start : 501, in: 'single', out: x01 ? s.out : 'double', legs: s.legs, sets: 1, cut: false } }) };
    go('home', 'cup');
  },
  kmatch(v) { ui.match = v; ui.first = 0; render(); }, kfirst(v) { ui.first = JSON.parse(v); render(); }, kclose() { ui.match = null; render(); },
  kplay() {
    const c = store.cup, m = cupView(c).find(ui.match), ps = [c.players[m.a], c.players[m.b]]; if (ui.first) ps.reverse();
    ui.match = null; launch({ ...c.cfg, players: ps, cup: { id: c.id, match: m.id } });
  },
  ksim() {
    const c = store.cup, m = cupView(c).find(ui.match), s = replay({ ...c.cfg, players: [c.players[m.a], c.players[m.b]] }, []);
    for (let i = 0; s.phase !== 'over' && i < 50000; i++) apply(s, s.phase === 'throw' ? botThrow(s) : 'next');
    if (s.phase === 'over') { const r = fromGame(s, c, m); setResult(c, m.id, r.legs, { st: r.st }); }
    ui.match = null; render();
  },
  kres(v) { dropCupGame(ui.match); setResult(store.cup, ui.match, v.split(',').map(Number)); ui.match = null; render(); }, kclear() { clearResult(store.cup, ui.match); ui.match = null; render(); },
  kend() {
    const end = () => { if (store.game?.cfg.cup) store.game = null; store.cup = null; go('home', 'cup'); };
    cupView(store.cup).done ? end() : ask(t('kEnd'), t('kEndT'), t('kEnd'), end);
  },
  kcounts() { const c = store.cup || store.cupSetup; c.season = !c.season; render(); }, ksub: v => go('home', v),
  sseason(v) { ui.season = +v; render(); }, sbest(v) { store.seasons.at(-1).best = JSON.parse(v); render(); }, sreg(v) { const s = ui.season; go('home', 'regular'); ui.reg = v; ui.season = s; render(); },
  sdel(v) { const s = store.seasons[ui.season ?? store.seasons.length - 1], n = s.nights.find(x => x.id === +v); if (n) ask(t('sDelT'), t('sDelH', esc(n.name), day(n.id)), t('del'), () => { s.nights = s.nights.filter(x => x !== n); if (store.cup?.id === n.id) store.cup.season = false; render(); }); },
  snew: () => ask(t('sNew'), t('sNewH', esc(store.seasons.at(-1).name)), t('sNewY'), () => { store.seasons.push({ id: Date.now(), name: t('sNo', store.seasons.length + 1), best: store.seasons.at(-1).best, nights: [] }); ui.season = undefined; render(); }),
  async sshare() {
    const text = KU.shareText(ui);
    if (navigator.share) try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast(t('sCopied')); } catch { toast(t('sNoCopy')); }
  },
  card(v) { ui.card = { kind: v, format: v === 'notice' ? 'color' : 'post', model: cardModel(v) }; render(); makeCard(); }, cardx() { if (ui.card?.url) URL.revokeObjectURL(ui.card.url); ui.card = null; render(); },
  cardf(v) { ui.card.format = JSON.parse(v); ui.card.file = null; render(); makeCard(); },
  cardp() { const k = ui.card; if (k.photo) { k.photo = null; k.file = null; render(); return makeCard(); } chooseFile('image/*', async f => { const p = await photo(f); if (!p) return toast(t('pBad')); if (ui.card !== k) return; k.photo = p; k.file = null; render(); makeCard(); }); },
  poTable() { const n = store.pub.next; n.table = !n.table; render(); },
  async cards(v) {
    const f = ui.card?.[v]; if (!f) return;
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    if (!pwa) return toast(t('cardHold'));
    const a = document.createElement('a'), url = URL.createObjectURL(f); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); toast(t(v === 'pdf' ? 'poOk' : 'cardOk'));
  },
  plogo() { chooseFile('image/*', async f => { const l = await shrink(f); if (!l) return toast(t('pBad')); store.pub.logo = l; render(); }); }, plogox() { store.pub.logo = ''; render(); },
  ktv: () => dispatchEvent(new CustomEvent('tv-toggle')),
  who(v) { who = v; render(); }, no() { ui.ask = null; render(); }, yes() { const f = ui.ask.fn; ui.ask = null; f(); },
  backup, restore, older: () => ask(t('bOld'), t('bOldQ'), t('bYes'), () => { let o = null; try { o = JSON.parse(localStorage.getItem(OLD)); } catch {} if (o) swap(o); else render(); }),
  delhist: () => ask(t('delH'), t('delHT', nHist()), t('del'), () => { dropOld(); store.history = []; store.coach.sessions = []; store.coach.run = null; if (store.game?.id) store.game = null; render(); }),
  reset: () => ask(t('delA'), t('delAT'), t('del'), () => { dropOld(); const lang = store.set.lang; store = defaults(); store.set.lang = lang; store.game = null; who = null; go('home'); }),
  delperson(v) { const p = store.people[v]; ask(t('delP', esc(p.name)), t('delPT'), t('del'), () => { store.people.splice(v, 1); store.setup.players = store.setup.players.filter(q => q.bot || q.name !== p.name); go('profile', 'people'); }); },
};
/** Wird ein Ergebnis von Hand eingetragen, entfällt das dazu laufende Spiel. */
function dropCupGame(id) { const g = store.game; if (g?.cfg.cup?.id === store.cup.id && g.cfg.cup.match === id && !g.id) store.game = null; }
/** Kachel wächst zum Kopf der nächsten Seite und zurück. Ohne Unterstützung wechselt die Seite direkt. */
function morphTo(k, fn) {
  const tile = () => app.querySelector(`.mg:not(.demo) .mc.${k}`), from = tile();
  if (!document.startViewTransition || calm.matches || store.look !== 'poster' || ui.quick || !(from || app.querySelector('.ban'))) return fn();
  if (from) from.style.viewTransitionName = 'kopf';
  let done = false; const run = () => { if (done) return; done = true; fn(); };
  const v = document.startViewTransition(() => {
    run(); const to = tile(); if (!to) return;
    to.scrollIntoView({ block: 'center' }); to.style.viewTransitionName = 'kopf'; // zurück: in die Kachel schrumpfen
  });
  v.ready.catch(() => {}); v.updateCallbackDone.catch(run); v.finished.finally(() => tile()?.style.removeProperty('view-transition-name'));
}

/* ---------- Gesten ---------- */
let mute = 0; // nach einer Geste den nachfolgenden Klick verschlucken
let drag = null;
/** Wischbare Kachel: auf Seite i stellen und den Wert übernehmen (Einstellungen in PAGES). */
const pageOf = el => PAGES[el.dataset.v], pageAt = el => { const p = pageOf(el); return Math.max(0, p.vals.indexOf(store[p.at][p.key])); };
function flip(el, i) {
  const p = pageOf(el), o = store[p.at]; i = Math.max(0, Math.min(p.vals.length - 1, i)); el.classList.remove('drag'); el.style.setProperty('--pg', i);
  if (o[p.key] === p.vals[i]) return;
  o[p.key] = p.vals[i]; if (store.set.vib) try { navigator.vibrate?.(8); } catch {} render();
}
const dragEnd = () => { if (!drag) return; clearTimeout(drag.timer); if (drag.swipe) flip(drag.el, drag.from); drag.el.classList.remove('hold'); drag.move?.style.removeProperty('transform'); drag.row?.classList.remove('away'); drag = null; };
app.addEventListener('pointerdown', e => {
  dragEnd(); if (e.button || !e.isPrimary) return;
  const tile = e.target.closest('.mg:not(.demo) .mc'), row = e.target.closest('.visit');
  if (tile) {
    drag = { el: tile, x: e.clientX, y: e.clientY }; tile.classList.add('hold');
    if (tile.dataset.a === 'mode') drag.timer = setTimeout(() => { const m = tile.dataset.v; dragEnd(); mute = Infinity; ui.quick = m; if (store.set.vib) navigator.vibrate?.(12); render(); }, 480);
  } else if (row && canUndo()) { const s = [...row.querySelectorAll('.slot.set')]; drag = { el: row, row, move: s.at(-1) || row, x: e.clientX, y: e.clientY, k: row.getBoundingClientRect().width / row.offsetWidth }; }
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (Date.now() < mute) mute = Date.now() + 60; }, true); // nur der Klick direkt nach dem Loslassen
const canUndo = () => store.view === 'train' ? !!store.coach.run?.ev.length : store.view === 'game' && !!store.game?.ev.length;
addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (drag.swipe) { const x = drag.from - dx / drag.w, end = pageOf(drag.el).vals.length - 1; drag.dx = dx; return drag.el.style.setProperty('--pg', x < 0 ? x / 4 : x > end ? end + (x - end) / 4 : x); }
  if (!drag.row && drag.el.matches('.pg') && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
    clearTimeout(drag.timer); drag.el.classList.remove('hold'); drag.el.classList.add('drag'); Object.assign(drag, { swipe: true, dx, from: pageAt(drag.el), w: Math.min(190, drag.el.getBoundingClientRect().width), t: Date.now() }); mute = Infinity; return;
  }
  if (!drag.row) { if (Math.hypot(dx, dy) > 10) dragEnd(); return; }
  if (!drag.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return dragEnd(); if (Math.abs(dx) < 10) return; drag.on = true; }
  const d = Math.min(0, dx / drag.k); drag.away = d < -56; drag.move.style.transform = `translateX(${d}px)`; drag.row.classList.toggle('away', drag.away);
});
addEventListener('pointerup', () => { if (!drag) return; if (drag.swipe) { const { el, dx, w, t: t0, from } = drag, far = Math.abs(dx) > w * .3 || Math.abs(dx) > 24 && Date.now() - t0 < 300; drag = null; mute = Date.now() + 60; return flip(el, from - (far ? Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / w)) : 0)); } const { on, away } = drag; dragEnd(); if (on) mute = Date.now() + 60; if (on && away) { wake(); if (store.set.hit) sound()?.tap(); ACT.undo(); } });
addEventListener('pointercancel', dragEnd);
app.addEventListener('contextmenu', e => { const m = e.target.closest('.mg:not(.demo) .mc'); if (!m) return; e.preventDefault(); if (m.dataset.a === 'mode' && !ui.quick) { dragEnd(); ui.quick = m.dataset.v; render(); } });

/* ---------- Zurück ---------- */
// Ein einziger Verlaufseintrag steht für „nicht auf einer Hauptseite“. So gehen Wischen vom Rand und die Zurück-Taste eine Ebene zurück statt aus der App.
const inner = () => store.view === 'game' || store.view === 'train' || !!store.sub || store.view !== 'home' || !!(ui.ask || ui.leave || ui.card || ui.quick || ui.match);
let inside = !!history.state?.in;
function track() {
  if (tvTab()) return;
  try { if (inner() && !inside && (navigator.userActivation?.hasBeenActive ?? true)) { history.pushState({ in: 1 }, ''); inside = true; } else if (!inner() && inside) { inside = false; history.back(); } } catch {}
}
addEventListener('popstate', () => {
  if (history.state?.in) { inside = true; return; } if (location.hash) return;
  inside = false; if (!inner()) return;
  if (ui.ask) ACT.no(); else if (ui.leave) ACT.stay(); else if (ui.card) ACT.cardx(); else if (ui.quick) ACT.qclose(); else if (ui.match) ACT.kclose(); else if (edit !== null) ACT.edit(edit);
  else if (store.view === 'train' || store.view === 'game') ACT.leave(); else if (store.sub) store.view === 'home' && !['season', 'regular', 'pub', 'notice'].includes(store.sub) ? go('home') : ACT.back(); else go('home');
});

const QUIET = new Set(['miss', 'demo']);
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (Date.now() < mute) return;
  if (!b) { if (e.target.classList.contains('sheet') && ui.ask) ACT.no(); else if (e.target.classList.contains('sheet') && ui.leave) ACT.stay(); else if (e.target.classList.contains('sheet') && ui.card) ACT.cardx(); else if (e.target.classList.contains('sheet') && ui.quick) ACT.qclose(); else if (e.target.classList.contains('sheet') && ui.match) ACT.kclose(); return; }
  if (b.disabled) return;
  const dot = e.target.closest('[data-p]'); if (dot) { wake(); if (store.set.hit) sound()?.tap(); return flip(b, +dot.dataset.p); }
  wake(); if (store.set.hit && !QUIET.has(b.dataset.a)) sound()?.tap();
  ACT[b.dataset.a](b.dataset.v, b.dataset.k);
});
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.dataset.f === 'person') return savePerson(document.getElementById('pname').value, document.getElementById('pnick').value);
  if (e.target.dataset.f === 'guest') { const g = document.getElementById('guest'); if (addGuest(g.value)) g.value = ''; render(); return g.focus(); }
  if (e.target.dataset.f === 'rename') {
    const s = store.seasons[e.target.dataset.s], from = e.target.dataset.n, to = document.getElementById('rname').value.trim(), c = store.cup; if (!to) return;
    if (!renameGuest(s, from, to)) return toast(t('sSame'));
    const q = c && s.nights.some(n => n.id === c.id) && c.players.find(p => !p.bot && guestKey(p.name) === from); // offener, fertiger Abend zieht mit
    if (q) { q.name = to; if (store.game?.cfg.cup?.id === c.id) store.game = null; }
    ui.reg = guestKey(to); render(); return toast(t('saved'));
  }
  const i = document.getElementById('newname'), n = i.value.trim(), c = store.setup; if (!n) return;
  if ([...store.people, ...c.players].some(p => p.name.toLowerCase() === n.toLowerCase())) return toast(t('taken'));
  store.people.push({ name: n, color: COLORS.find(x => !store.people.some(p => p.color === x)) || COLORS[store.people.length % COLORS.length], nick: '' });
  c.players.push({ name: n }); i.value = ''; ui.panel = null; render();
});
app.addEventListener('input', e => { const f = e.target.dataset?.t; if (f?.startsWith('next.')) { store.pub.next[f.slice(5)] = e.target.value; return save(); } if (f) { (f === 'pub' ? store.pub : f === 'season' ? store.seasons.at(-1) : store.cupSetup).name = e.target.value; if (document.documentElement.classList.contains('tv-on')) drawTv(); return save(); } const k = e.target.dataset?.r; if (!k) return; store.set[k] = +e.target.value; if (k === 'vol') snd?.volume(store.set.vol); });
app.addEventListener('change', e => { if (e.target.dataset?.t) return render(); if (!e.target.dataset?.r) return; wake(); sound()?.hit(1); render(); });

// Drücken zeigt das Feld vergrößert, Ziehen korrigiert, Loslassen wirft. Außerhalb loslassen bricht ab.
if (store.game) try { own = costs(coachData(false).an); } catch {}
let press = null;
app.addEventListener('mousedown', e => { if (e.target.closest('#board')) e.preventDefault(); }); // kein Fokusrahmen beim Tippen
// Jede Berührung beendet die Animation sofort, niemand muss warten
addEventListener('pointerdown', () => { fx.querySelectorAll('.cele').forEach(e => e.remove()); if (waits.length) { noWait(); if (!sheet) wait(250, () => { sheet = true; if (store.view === 'game') render(); }); } }, true);
const canThrow = () => store.view === 'train' ? T?.phase === 'throw' : store.view === 'game' && (edit !== null || (S?.phase === 'throw' && !S.players[S.cur].bot));
function show(x, e) {
  const svg = document.getElementById('board'), lp = document.getElementById('loupe'); if (!svg) return;
  svg.querySelector('.hot').innerHTML = x ? outline(geo(), x) : '';
  lp.hidden = !x; if (!x) return;
  const zoom = e && press?.zoom; lp.classList.toggle('lens', !!zoom);
  if (zoom) {
    if (!lp.querySelector('svg')) lp.innerHTML = `<svg class="board">${svg.innerHTML}</svg><i></i><b></b>`;
    const r = svg.getBoundingClientRect(), u = 1000 / r.width, X = (e.clientX - r.left) * u, Y = (e.clientY - r.top) * u;
    lp.firstChild.setAttribute('viewBox', `${X - 95} ${Y - 95} 190 190`); lp.querySelector('.hot').innerHTML = outline(geo(), x);
    lp.lastChild.textContent = `${label(x) === '0' ? 'Miss' : label(x)}${x.m > 1 || x.n === 25 ? ' = ' + points(x) : ''}`;
  } else lp.innerHTML = `${points(x)}<small>${spoken(x)}</small>`;
  const b = svg.parentNode.getBoundingClientRect();
  const w = svg.parentNode.offsetWidth, k = b.width / w;
  const px = e ? (e.clientX - b.left) / k : w / 2, py = e ? (e.clientY - b.top) / k - (zoom ? 54 : 46) : 70;
  lp.style.left = Math.min(w - (zoom ? 82 : 62), Math.max(zoom ? 82 : 62, px)) + 'px'; lp.style.top = py + 'px';
}
app.addEventListener('pointerdown', e => {
  const svg = e.target.closest('#board'); if (!svg || !canThrow() || press || e.button) return;
  const x = hitTest(svg, e); if (!x) return;
  press = { id: e.pointerId, x, e, x0: e.clientX, y0: e.clientY };
  const mine = press; setTimeout(() => { if (press === mine && mine.x) { mine.zoom = true; show(mine.x, mine.e); } }, 220); // kurz tippen wirft sofort, länger halten öffnet die Lupe
  try { svg.setPointerCapture(e.pointerId); } catch {} show(x, e);
});
fanDrag(app);
// Lebendige Scheibe: neigt sich zum Finger
app.addEventListener('pointermove', e => {
  const h = e.target.closest?.('.hero.k-live'); if (!h || calm.matches) return;
  const b = h.getBoundingClientRect(), f = (p, a, l) => Math.max(-1, Math.min(1, (p - a) / l * 2 - 1)).toFixed(2);
  h.style.setProperty('--x', f(e.clientX, b.left, b.width)); h.style.setProperty('--y', f(e.clientY, b.top, b.height));
});
for (const x of ['pointerleave', 'pointercancel', 'pointerup']) app.addEventListener(x, e => { if (x !== 'pointerup' || e.pointerType !== 'mouse') app.querySelectorAll('.k-live').forEach(h => h.removeAttribute('style')); }, true);
app.addEventListener('pointermove', e => { const svg = document.getElementById('board'); if (press?.id === e.pointerId && svg) { press.x = hitTest(svg, e); press.e = e; if (Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 9) press.zoom = true; show(press.x, e); } });
app.addEventListener('pointerup', e => { if (press?.id === e.pointerId) { const x = press.x; press = null; show(null); if (x && canThrow()) { wake(); if (showy()) tapAt = { x: e.clientX, y: e.clientY }; else ripple(e.clientX, e.clientY); dartIn(x); tapAt = null; } } });
app.addEventListener('pointercancel', e => { if (press?.id === e.pointerId) { press = null; show(null); } });
app.addEventListener('keydown', e => {
  if (e.target.matches('.pg') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); return flip(e.target, pageAt(e.target) + (e.key === 'ArrowRight' ? 1 : -1)); }
  if (e.target.id !== 'board' || !canThrow()) return;
  const k = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  const RING = [[25, 2], [25, 1], [0, 1], [0, 3], [0, 2]];
  cursor ??= { i: 0, r: 2 };
  const cur = () => { const [n, m] = RING[cursor.r]; return { n: n || ORDER[cursor.i], m }; };
  if (k) { cursor.i = (cursor.i + k[0] + 20) % 20; cursor.r = Math.min(4, Math.max(0, cursor.r + k[1])); show(cur()); e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); show(null); dartIn(cur()); }
});
try { render(); } catch (e) { // unlesbarer gespeicherter Stand: Einstellungen und Verlauf behalten, laufendes Spiel verwerfen
  console.warn('Neustart ohne laufendes Spiel', e);
  store.game = store.coach.run = store.sub = null; store.view = 'home'; render();
}
if (!tvTab()) loadClips();
