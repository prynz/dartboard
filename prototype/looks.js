// App-Designs im Test. Inhalt und Funktionen sind überall gleich, nur Aussehen und Anordnung wechseln.
// Neues Design: hier eintragen, CSS unter [data-look=id] in looks.css, Farbwelt und Scheibe in design.js.
// Optional ersetzt ein Design einzelne Ansichten (home, banner); fehlen sie, gilt die Original-Ansicht.
// Farbwelt und Scheibe merkt sich die App je Design getrennt.

import { dart, hero } from './hero.js';
import { figure } from './figures.js';
const DARTS = dart(490, 252, -48, '#e4573d', '#a83524', 0) + dart(514, 262, 32, '#ffffff', '#c9cfca', 1) + dart(716, 352, 62, '#e4573d', '#a83524', 2);
export const withDarts = svg => svg.replace('</svg>', DARTS + '</svg>');
const two = s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
export const cap1 = s => s[0].toUpperCase() + s.slice(1);
// Schriftgröße so, dass die Zeile die Kartenbreite füllt
const fill = (s, per, max) => `font-size:min(${max}cqw,${max > 20 && max < 40 ? '11cqh,' : ''}${(80 / Math.max(1, s.length * per)).toFixed(1)}cqw)`;

/** Start-Karte im Poster. Ganzer Auftritt nur beim ersten Besuch oder nach einem Wechsel, danach die kurze Fassung. */
let walked = '', full = true;
export const heroAgain = () => { walked = ''; };
export function heroCard(h, whole) {
  const { t, esc, icon, me, last, run } = h, who = run ? run.cfg.players : last || [];
  // oben immer das Spiel, darunter die Aktion, egal in welcher Reihenfolge die Sprache sie nennt
  return hero({ kind: h.hero, full: whole, a: h.title(run ? run.cfg : h.setup), b: run ? t('resume', '').trim() : t('go'), fit: fill, board: h.board(), visit: h.hero === 'mine' && h.visit(),
    top: t('hello', esc(me.name)), rest: t('hRest', run ? h.title(run.cfg) : ''),
    foot: `<span class="glass"><span>${who.length ? who.map(p => esc(p.name)).join(', ') : t('kRow')}</span><i>${icon('fwd')}</i></span>` });
}

// Motive der Kacheln: eine Serie im Stil des Startbereichs, jedes zeigt die Regel seines Spiels
// Uhrzeiger liegen über dem Bild, damit sie sich drehen können. Der Ausschnitt entspricht object-fit:cover.
const hands = (w, h, x, y, k, fit) => `<svg class="hands" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit} slice" aria-hidden="true"><g transform="translate(${x} ${y}) scale(${k})">${[['hh', -58, 125, 19], ['mh', 62, 200, 15]].map(([c, a, n, b]) => `<g class="${c}"><path transform="rotate(${a})" d="M${b * .55} 30L${b} ${-n * .8}L0 ${-n}L${-b} ${-n * .8}L${-b * .55} 30z"/></g>`).join('')}<circle r="19"/><circle class="pin" r="7"/></g></svg>`;
export const art = k => `<img class="tn" src="art/${k}-t.webp" alt="" draggable="false"><img class="or" src="art/${k}.webp" alt="" draggable="false">${k === 'clock' ? hands(580, 672, 385, 628, .8, 'xMidYMin') : ''}`;
/** Kachel X01 zum Durchwischen: das Bild bleibt, die erste Ziffer rollt wie ein Zählwerk (101, 301, 501, 701). --pg ist die Lage (auch zwischen zwei Seiten), Gesten in app.js. */
export const STARTS = [101, 301, 501, 701];
const pager = ({ t, setup }) => { const at = Math.max(0, STARTS.indexOf(setup.start)); return `<button class="mc x01 pg" data-a="mode" data-v="x01" style="--pg:${at}" aria-label="X01, ${setup.start}: ${t(`x${setup.start}`)}. ${t('pgHint')}">
  ${art('x01')}<span class="pt"><u>X01</u><span class="pd">${STARTS.map((_, i) => `<i data-p="${i}"></i>`).join('')}<em></em></span></span>
  <b><span class="pn">${STARTS.map((n, i) => `<i style="--i:${i}">${String(n)[0]}</i>`).join('')}</span>01</b><span class="px">${STARTS.map((n, i) => `<small style="--i:${i}">${t(`x${n}`)}</small>`).join('')}</span></button>`; };
const poster = {
  home(h) {
    const { t, esc, icon, ava, names, desc, me, last, run, cup } = h;
    // Während des Besuchs bleibt die Fassung stehen, sonst liefe die Animation bei jedem Neuzeichnen von vorn
    if (!document.querySelector('[data-key=home-poster]')) { full = !walked; walked = h.hero; }
    const c = heroCard(h, full);
    const chip = (act, v, ic, x) => `<button data-a="${act}" data-v="${v}"><i>${icon(ic)}</i>${x}</button>`;
    const card = k => `<button class="mc ${k}" data-a="mode" data-v="${k}">${art(k)}<b>${names[k]}</b><small>${desc(k)}</small></button>`;
    return `<div class="view" data-key="home-poster"><div class="page"><div class="ph"><button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${h.sound}" aria-label="${t('sound')}">${icon(h.sound ? 'sound' : 'mute')}</button><b>Wurflinie</b><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button></div>
    <button class="${c.cls}" data-a="${run ? 'resume' : last ? 'start' : 'mode'}" data-v="x01">${c.html}</button>${run ? `<button class="endg" data-a="endgame">${icon('x')}${t('lvEnd')}</button>` : ''}
    <div class="cs">${chip('sub', 'people', 'people', t('people'))}${chip('sub', 'look', 'look', t('look'))}${chip('sub', 'flow', 'flow', t('flow'))}</div>
    <h2>${t('match')}</h2><div class="mg${h.tiles === 'tint' ? ' tint' : ''}">${pager(h)}${card('cricket')}<button class="mc cup" data-a="cup" data-v="">${art('cup')}<b>${cup ? esc(cup.name) : t('kTitle')}</b><small>${cup ? h.cupInfo() : t('kRow')}</small></button></div>
    <h2>${t('training')}</h2><div class="mg${h.tiles === 'tint' ? ' tint' : ''}"><button class="mc coach" data-a="coach">${art('coach')}<b>${t('coach')}</b><small>${t('cRow')}</small></button>${['clock', 'shanghai', 'bobs'].map(card).join('')}</div><p class="dim sm holdh">${t('holdH')}</p></div>${h.tabs('home')}</div>`;
  },
  /** Kopf der Spieleinrichtung: dasselbe Motiv wie auf der Kachel, in voller Farbe. */
  banner: (h, name, k) => `<div class="ban ${k}" aria-hidden="true"><img src="art/${k}-w.webp" alt="">${k === 'clock' ? hands(1290, 800, 645, 760, 1.7, 'xMidYMax') : ''}</div>`,
};

const club = {
  /** Oben der Kartenfächer mit den Spielmodi, X01 in der Mitte (Bewegung in fan.js), darunter Zahlen, Woche und Karten mit Figuren. */
  home(h) {
    const { t, esc, icon, ava, names, desc, me, run, cup, li, title } = h, st = h.stats(), days = h.days(), n = h.streak(), modes = ['clock', 'cricket', 'x01', 'shanghai', 'bobs'], now = run ? run.cfg.mode : h.setup.mode;
    const day = (d, o) => new Date(d.t).toLocaleDateString(li ? 'en-GB' : 'de-DE', o);
    const stat = (ic, b, x, a) => `<button data-a="${a}"><b>${icon(ic)}${b}</b><small>${x}</small></button>`;
    return `<div class="view" data-key="home-club"><div class="page"><div class="bh"><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button><h1>${t('hello', esc(me.name))}</h1><button class="ico" data-a="sub" data-v="flow" aria-label="${t('flow')}">${icon('flow')}</button><button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${h.sound}" aria-label="${t('sound')}">${icon(h.sound ? 'sound' : 'mute')}</button></div>
    <div class="fan" role="group" aria-label="${t('fMode')}" data-now="${modes.indexOf(now)}"><div class="fs">${modes.map((k, i) => { const on = run?.cfg.mode === k; return `<button class="fc ${k}" data-a="fan" data-v="${i}" data-k="${on ? '' : k}"><span class="fi"><b>${on ? title(run.cfg) : names[k]}</b><small>${on ? run.cfg.players.map(p => esc(p.name)).join(', ') : desc(k)}</small>${figure(k)}<em>${on ? cap1(t('resume', '').trim()) : t('fPlay')}<i>${icon('fwd')}</i></em></span></button>`; }).join('')}</div><div class="fd" aria-hidden="true">${modes.map(() => '<i></i>').join('')}</div></div>
    ${run ? `<button class="endg" data-a="endgame">${icon('x')}${t('lvEnd')}</button>` : ''}<div class="bs">${stat('trophy', st.wins || 0, t('kWins'), 'stats')}${stat('flame', n, t(n === 1 ? 'fOne' : 'fDays'), 'coach')}${stat('stats', st.darts ? h.num(st.pts / st.darts * 3) : '–', t('sAvg'), 'stats')}</div>
    <h2>${t('fWeek')}</h2><div class="bw7">${days.map(d => `<button data-a="coach" class="${d.today ? 'now' : ''}${d.done ? ' done' : ''}" aria-label="${t('coach')}, ${day(d, {})}"><small>${day(d, { weekday: 'short' }).slice(0, 2)}</small><i></i><b>${new Date(d.t).getDate()}</b></button>`).join('')}</div>
    <button class="bc coach" data-a="coach"><span><small>${t('fDone', days.filter(d => d.done).length)}</small><b>${t('coach')}</b><em>${t('cRow')}</em></span>${figure('coach')}</button>
    <button class="bc cup" data-a="cup"><span><small>${h.cupInfo()}</small><b>${cup ? esc(cup.name) : t('kTitle')}</b><em>${t('kRow')}</em></span>${figure('cup')}</button>
    <button class="bc folk" data-a="sub" data-v="people"><span><b>${t('people')}</b></span><span class="fa">${h.folk().map(p => ava(p.name, p.color)).join('')}</span>${icon('fwd')}</button></div>${h.tabs('home')}</div>`;
  },
};

export const LOOKS = {
  poster: { name: 'Poster', theme: 'market', board: 'market', ...poster },
  club: { name: 'Club', theme: 'club', board: 'market', ...club },
};

export const useLook = id => { document.documentElement.dataset.look = id; };
