// Archivierte Designs: Original, Matchday, Athlet, Glas. Die App lädt diesen Ordner nicht. Zurückholen: siehe README.md.
import { withDarts, cap1 } from '../looks.js';

const original = {
  home(h) {
    const { t, esc, icon, ava, title, names, desc, tile, me, last, run, cup } = h, who = ps => ps.map(p => esc(p.name)).join(', ');
    const modes = ks => `<div class="rows modes">${ks.map(k => `<button class="row" data-a="mode" data-v="${k}"><span class="tile"${k === 'shanghai' ? ' style="font-size:19px"' : ''}>${tile[k]}</span><span><b>${names[k]}</b><small>${desc(k)}</small></span>${icon('fwd')}</button>`).join('')}</div>`;
    const link = (a, ic, x, y) => `<div class="rows" style="margin:10px 0"><button class="row" data-a="${a}"><span class="tile">${icon(ic)}</span><span><b>${x}</b><small>${y}</small></span>${icon('fwd')}</button></div>`;
    const top = (a, x, y) => `<button class="card0" data-a="${a}"><span><b>${x}</b><small>${y}</small></span>${icon('fwd')}</button>`;
    return `<div class="view" data-key="home"><div class="page"><div class="head"><h1>${t('hello', esc(me.name))}</h1><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button></div>
    ${run ? top('resume', t('resume', title(run.cfg)), who(run.cfg.players)) : last ? top('start', t('again'), `${title(h.setup)} · ${who(last)}`) : ''}
    <h2>${t('match')}</h2>${modes(['x01', 'cricket'])}${link('cup', 'trophy', cup ? esc(cup.name) : t('kTitle'), t('kRow'))}<h2>${t('training')}</h2>${link('coach', 'coach', t('coach'), t('cRow'))}${modes(['clock', 'shanghai', 'bobs'])}</div>${h.tabs('home')}</div>`;
  },
};

const matchday = {
  home(h) {
    const { t, esc, icon, ava, title, names, desc, tile, me, last, run, state: s, cup } = h;
    const ps = run ? s.players : last || [], act = run ? 'resume' : last ? 'start' : 'mode', label = run ? t('resume', '').trim() : t('go');
    const rows = ps.slice(0, 4).map((p, i) => `<span class="sr${run && i === s.cur ? ' on' : ''}"><em>${esc(p.name)}</em><strong>${run ? h.score(p) : h.setup.mode === 'x01' ? h.setup.start : 0}</strong></span>`).join('');
    const mode = k => `<button data-a="mode" data-v="${k}"><span><b>${names[k]}</b><small>${desc(k)}</small></span><u aria-hidden="true">${tile[k]}</u></button>`;
    const quick = (a, ic, x, y) => `<button data-a="${a}">${icon(ic)}<b>${x}</b><small>${y}</small></button>`;
    return `<div class="view" data-key="home-matchday"><div class="page"><div class="head"><h1>${t('hello', esc(me.name))}</h1><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button></div>
    <button class="sb" data-a="${act}" data-v="x01"><span class="st"><b>${title(run ? run.cfg : h.setup)}</b>${run ? `<i>${h.round()}</i>` : ''}</span>${rows}<span class="sg">${cap1(label)}${icon('fwd')}</span></button>
    <div class="qk">${quick('cup', 'trophy', cup ? esc(cup.name) : t('kTitle'), t('kRow'))}${quick('coach', 'coach', t('coach'), t('cRow'))}</div>
    <h2>${t('match')}</h2><div class="ml">${['x01', 'cricket'].map(mode).join('')}</div><h2>${t('training')}</h2><div class="ml">${['clock', 'shanghai', 'bobs'].map(mode).join('')}</div></div>${h.tabs('home')}</div>`;
  },
};

const athlet = {
  /** Startseite als Schaltpult: Modus oben wählen, rot startet, Zahnrad öffnet die Einstellungen. */
  home(h) {
    const { t, esc, icon, ava, title, names, tile, desc, me, run, state: s, setup, cup, li } = h;
    const st = h.stats(), days = h.days(), n = h.streak(), live = run && run.cfg.mode === setup.mode && !run.cfg.cup, p = live && s.players[s.cur];
    // Verteilung aller Würfe des Profils auf Triple, Double und Single
    const sum = { T: 0, D: 0, S: 0 }; let all = 0;
    for (const [k, v] of Object.entries(st.hits)) { all += v; if (k !== '0') sum[k[0] === 'T' ? 'T' : k[0] === 'D' || k === 'Bull' ? 'D' : 'S'] += v; }
    const part = [['Triple', sum.T], ['Double', sum.D], ['Single', sum.S]].map(([k, v]) => [k, all ? v / all * 100 : 0]);
    const big = live ? h.score(p) : setup.mode === 'x01' ? setup.start : tile[setup.mode], cap = live ? t('mBot', esc(p.name)) : desc(setup.mode);
    const card = (a, v, ic, x, val, k) => `<button class="ac ${k}" data-a="${a}" data-v="${v}"><b>${x}</b><span><i>${icon(ic)}</i>${val}</span></button>`;
    return `<div class="view" data-key="home-athlet"><div class="page"><div class="ah"><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button><span><b>Ø ${h.num(st.pts / st.darts * 3)}</b><b class="fl${n ? '' : ' no'}">${icon('flame')}${n}<small>${t(n === 1 ? 'aDay' : 'aDays')}</small></b></span>
    <button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${h.sound}" aria-label="${t('sound')}">${icon(h.sound ? 'sound' : 'mute')}</button><button class="ico" data-a="sub" data-v="flow" aria-label="${t('flow')}">${icon('flow')}</button></div>
    <h1>${t('hello', esc(me.name))}</h1>
    <div class="ap" role="group" aria-label="${t('game')}">${Object.keys(names).map(k => `<button data-a="opt" data-k="mode" data-v='"${k}"' aria-pressed="${k === setup.mode}">${names[k]}${run?.cfg.mode === k ? '<i></i>' : ''}</button>`).join('')}</div>
    <div class="aw">${days.map(d => `<button data-a="coach" class="${d.today ? 'now' : ''}${d.done ? ' done' : ''}" aria-label="${t('coach')}, ${new Date(d.t).toLocaleDateString(li ? 'en-GB' : 'de-DE')}"><b>${new Date(d.t).getDate()}</b>${new Date(d.t).toLocaleDateString(li ? 'en-GB' : 'de-DE', { weekday: 'short' }).slice(0, 2)}</button>`).join('')}</div>
    <div class="am">${withDarts(h.board())}<button class="ago" data-a="${live ? 'resume' : 'start'}" ${live || setup.players.length ? '' : 'disabled'}>${icon('go')}<span>${live ? cap1(t('resume', '').trim()) : t('go')}</span></button>
    <div class="an"><strong>${big}</strong><span>${cap}</span></div>
    <div class="ag"><div class="gt">${part.map(([k, v], i) => `<span style="flex:${v.toFixed(1)}">${v >= 8 ? `${k}<b>${Math.round(v)} %</b>` : ''}</span>`).join('')}<span style="flex:${(100 - part.reduce((a, x) => a + x[1], 0)).toFixed(1)}"></span></div>
    <div class="gb"><div role="img" aria-label="${part.map(([k, v]) => `${k} ${Math.round(v)} %`).join(', ')}">${part.map(([, v]) => `<i style="flex:${v.toFixed(1)}"></i>`).join('')}<i style="flex:${all ? (100 - part.reduce((a, x) => a + x[1], 0)).toFixed(1) : 1}"></i></div><button data-a="mode" data-v="${setup.mode}" aria-label="${t('aSet', names[setup.mode])}">${icon('gear')}</button></div></div></div>
    <div class="acs">${run && !live ? card('resume', '', 'go', title(run.cfg), cap1(t('resume', '').trim()), 'gy') : ''}${card('coach', '', 'coach', t('coach'), h.goal(), 'rd1')}${card('cup', '', 'trophy', cup ? esc(cup.name) : t('kTitle'), h.cupInfo(), 'bl')}${card('sub', 'people', 'people', t('people'), h.people - 1, 'or')}</div></div>${h.tabs('home')}</div>`;
  },
};

const glas = {
  /** Scheibe im Zifferblatt: Das Glassegment zeigt, wie weit die Partie ist, der Chip den Stand. Darunter gestapelte Glaskarten. */
  home(h) {
    const { t, esc, icon, ava, title, names, desc, tile, me, last, run, state: s, setup, cup } = h;
    const st = h.stats(), cfg = run ? run.cfg : setup, p = run && (s.players.find(p => !p.bot && p.name === me.name) || s.players[s.cur]);
    const part = !p ? 0 : cfg.mode === 'x01' ? 1 - p.score / cfg.start : cfg.mode === 'clock' ? (p.target - 1) / 21 : 0, a = Math.max(0, Math.min(.995, part)) * 2 * Math.PI;
    const x = 110 + 104 * Math.sin(a), y = 110 - 104 * Math.cos(a), big = a > Math.PI ? 1 : 0, act = run ? 'resume' : last ? 'start' : 'mode', who = run ? run.cfg.players : last || [];
    const val = p ? h.score(p) : cfg.mode === 'x01' ? cfg.start : tile[cfg.mode], label = run ? cap1(t('resume', '').trim()) : t('go');
    const row = (d, v, ic, b, sm, k = '') => `<button class="gc${k}" data-a="${d}" data-v="${v}"><i>${ic}</i><span><b>${b}</b><small>${sm}</small></span><i>${icon('fwd')}</i></button>`;
    const box = (d, v, b, sm, x, k = '') => `<button class="gx${k}" data-a="${d}" data-v="${v}"><strong>${b}</strong><small>${sm}</small><b>${x}</b></button>`;
    return `<div class="view" data-key="home-glas"><div class="page"><div class="gh"><button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${h.sound}" aria-label="${t('sound')}">${icon(h.sound ? 'sound' : 'mute')}</button><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button></div>
    <h1>${t('hello', esc(me.name))}</h1><p class="dim">${title(cfg)}${run ? ' · ' + h.round() : ''}</p>
    <div class="gd" aria-hidden="true"><svg class="gr" viewBox="0 0 220 220">${a ? `<path class="f" d="M110 110V6A104 104 0 ${big} 1 ${x.toFixed(1)} ${y.toFixed(1)}Z"/>` : ''}<circle cx="110" cy="110" r="104"/>${a ? `<path class="p" pathLength="1" d="M110 6A104 104 0 ${big} 1 ${x.toFixed(1)} ${y.toFixed(1)}"/>` : ''}</svg><div class="gp">${h.board()}</div>
    <span class="gv" style="left:${(x / 2.2).toFixed(1)}%;top:${(y / 2.2).toFixed(1)}%"><b>${val}</b>${p ? `<small>${esc(p.name)}</small>` : ''}</span></div>
    <div class="gs">${row(act, 'x01', icon('go'), label, who.length ? who.map(p => esc(p.name)).join(', ') : desc('x01'), ' on')}${['x01', 'cricket'].map(k => row('mode', k, tile[k], names[k], desc(k))).join('')}</div>
    <div class="gb2">${box('stats', '', st.darts ? h.num(st.pts / st.darts * 3) : '–', t('sAvg'), t('stats'), ' on')}${box('coach', '', h.streak(), t(h.streak() === 1 ? 'aDay' : 'aDays'), t('coach'))}${box('cup', '', h.cupInfo(), cup ? esc(cup.name) : t('kRow'), t('kTitle'), ' wide')}</div>
    <h2>${t('training')}</h2><div class="gs">${['clock', 'shanghai', 'bobs'].map(k => row('mode', k, tile[k], names[k], desc(k))).join('')}</div></div>${h.tabs('home')}</div>`;
  },
};

export const LOOKS = {
  original: { name: 'Original', theme: 'plum', board: 'lounge', ...original },
  matchday: { name: 'Matchday', theme: 'matchday', board: 'matchday', fonts: 'Unbounded:wght@600&family=Hanken+Grotesk:wght@400;600;700', ...matchday },
  athlet: { name: 'Athlet', theme: 'athlet', board: 'athlet', fonts: 'Barlow+Condensed:wght@600;700&family=Outfit:wght@400;500;600;700', ...athlet },
  glas: { name: 'Glas', theme: 'glas', board: 'glas', fonts: 'Montserrat:wght@400;500;600;700', ...glas },
};
export const THEMES = {
  matchday: { name: ['Matchday', 'Matchday'], dark: false, bg: '#f7f8fd', up: '#e7ebf9', up2: '#d3dbf5', line: '#8794cf', ink: '#111c63', dim: '#465193', acc: '#ff6a35', go: '#1f37d1', good: '#0c6b58', bad: '#b8260f' },
  athlet: { name: ['Athlet', 'Athlete'], dark: true, bg: '#232427', up: '#2f3135', up2: '#42464d', line: '#686d76', ink: '#ffffff', dim: '#b6bac1', acc: '#dc292b', go: '#dc292b', good: '#7db4ff', bad: '#ff9a85' },
  glas: { name: ['Glas', 'Glass'], dark: true, bg: '#151a19', up: '#2b3130', up2: '#3b4240', line: '#75807b', ink: '#ffffff', dim: '#bfc7c2', acc: '#dcf65f', go: '#dcf65f', good: '#dcf65f', bad: '#ffa794' },
};
export const BOARDS = {
  matchday: { name: ['Matchday', 'Matchday'], s: ['#1b2b9e', '#ffffff'], d: ['#ff6a35', '#a9bcff'], t: ['#ff6a35', '#a9bcff'], b: ['#ff6a35', '#a9bcff'], line: '#111c63', rim: '#111c63' },
  athlet: { name: ['Athlet', 'Athlete'], s: ['#2c2e32', '#dcdee2'], d: ['#dc292b', '#5a9bff'], t: ['#dc292b', '#5a9bff'], b: ['#dc292b', '#ff8a3c'], line: '#141517', rim: '#141517' },
  glas: { name: ['Glas', 'Glass'], s: ['#343b39', '#e9ebe8'], d: ['#dcf65f', '#8d9793'], t: ['#dcf65f', '#8d9793'], b: ['#dcf65f', '#ffffff'], line: '#1b2120', rim: '#f3f4f1' },
};
