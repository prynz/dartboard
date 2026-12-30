// App-Designs im Test. Inhalt und Funktionen sind überall gleich, nur Aussehen und Anordnung wechseln.
// Neues Design: hier eintragen, CSS unter [data-look=id] in looks.css, Farbwelt und Scheibe in design.js.
// Optional ersetzt ein Design einzelne Ansichten (home, banner); fehlen sie, gilt die Original-Ansicht.
// Farbwelt und Scheibe merkt sich die App je Design getrennt.

/** Dart in der Scheibe steckend: Spitze bei x/y (Koordinaten der Scheibe), a = Drehung in Grad. */
const dart = (x, y, a, c, c2, i) => `<g transform="translate(${x} ${y}) rotate(${a})"><g class="dt" style="--i:${i}"><path d="M0 0L-4-62H4Z" fill="#dfe5e1"/><rect x="-14" y="-182" width="28" height="124" rx="11" fill="#2c3833"/><path d="M-14-158h28M-14-140h28M-14-122h28M-14-104h28M-14-86h28" stroke="#8fa298" stroke-width="5"/><rect x="-6" y="-262" width="12" height="84" fill="#f6f2e4"/><path d="M0-226L-62-276V-366L0-340L62-366V-276Z" fill="${c}"/><path d="M0-226L16-276V-348L0-340Z" fill="${c2}"/></g></g>`;
const DARTS = dart(490, 252, -48, '#e4573d', '#a83524', 0) + dart(514, 262, 32, '#ffffff', '#c9cfca', 1) + dart(716, 352, 62, '#e4573d', '#a83524', 2);
const withDarts = (svg, d = DARTS) => svg.replace('</svg>', d + '</svg>');
// Hero: alle drei in der Triple 20
const HERO = dart(478, 263, -48, '#e4573d', '#a83524', 0) + dart(500, 256, 28, '#ffffff', '#c9cfca', 1) + dart(521, 266, 62, '#e4573d', '#a83524', 2);
let walked = false, heroCls = '';
const two = s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
const cap1 = s => s[0].toUpperCase() + s.slice(1);
// Schriftgröße so, dass die Zeile die Kartenbreite füllt
const fill = (s, per, max) => `font-size:min(${max}cqw,${max > 20 && max < 40 ? '11cqh,' : ''}${(80 / Math.max(1, s.length * per)).toFixed(1)}cqw)`;

const poster = {
  home(h) {
    const { t, esc, icon, ava, title, names, desc, tile, me, last, run, cup } = h;
    // oben immer das Spiel, darunter die Aktion, egal in welcher Reihenfolge die Sprache sie nennt
    // Walk-on nur beim ersten Besuch, danach die kurze Fassung; während des Besuchs bleibt die Klasse stehen
    if (!document.querySelector('[data-key=home-poster]')) { heroCls = walked ? '' : ' walk'; walked = true; }
    const a = title(run ? run.cfg : h.setup), b = run ? t('resume', '').trim() : t('go'), who = run ? run.cfg.players : last || [];
    const chip = (act, v, ic, x) => `<button data-a="${act}" data-v="${v}"><i>${icon(ic)}</i>${x}</button>`;
    const card = k => `<button class="mc ${k}" data-a="mode" data-v="${k}"><b>${names[k]}</b><small>${desc(k)}</small><u aria-hidden="true">${tile[k]}</u></button>`;
    return `<div class="view" data-key="home-poster"><div class="page"><div class="ph"><button class="ico" role="switch" data-a="flag" data-v="on" aria-checked="${h.sound}" aria-label="${t('sound')}">${icon(h.sound ? 'sound' : 'mute')}</button><b>Wurflinie</b><button data-a="profile" aria-label="${t('profile')}">${ava(me.name, me.color)}</button></div>
    <button class="hero${heroCls}" data-a="${run ? 'resume' : last ? 'start' : 'mode'}" data-v="x01"><small>${t('hello', esc(me.name))}</small><b class="l1" style="${fill(a, .5, 27)}"><span>${a}</span></b><i class="cnt" aria-hidden="true"><u>60</u><u>120</u><u>180</u></i><b class="l2" style="${fill(b, .86, 13)}">${b}</b>${withDarts(h.board(), HERO)}<i class="lt" aria-hidden="true"></i><span class="glass"><span>${who.length ? who.map(p => esc(p.name)).join(', ') : t('kRow')}</span><i>${icon('fwd')}</i></span></button>
    <div class="cs">${chip('cup', '', 'trophy', cup ? esc(cup.name) : t('kTitle'))}${chip('sub', 'people', 'people', t('people'))}${chip('sub', 'look', 'look', t('look'))}${chip('sub', 'flow', 'flow', t('flow'))}</div>
    <h2>${t('match')}</h2><div class="mg">${card('x01')}${card('cricket')}</div>
    <h2>${t('training')}</h2><div class="mg"><button class="mc coach" data-a="coach"><b>${t('coach')}</b><small>${t('cRow')}</small><u aria-hidden="true">${icon('coach')}</u></button>${['clock', 'shanghai', 'bobs'].map(card).join('')}</div></div>${h.tabs('home')}</div>`;
  },
  /** Kopf der Spieleinrichtung: Name riesig Ton in Ton, davor die Scheibe. */
  banner: (h, name) => `<div class="ban" aria-hidden="true"><b style="${fill(two(name).reduce((x, y) => x.length > y.length ? x : y), .47, 60)}">${two(name)[0]}<br>${two(name)[1] || two(name)[0]}</b>${withDarts(h.board())}</div>`,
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

export const LOOKS = {
  original: { name: 'Original', theme: 'plum', board: 'lounge' },
  poster: { name: 'Poster', theme: 'market', board: 'market', fonts: 'Anton&family=Archivo:wdth,wght@125,900&family=Figtree:wght@400;600;700', ...poster },
  matchday: { name: 'Matchday', theme: 'matchday', board: 'matchday', fonts: 'Unbounded:wght@600&family=Hanken+Grotesk:wght@400;600;700', ...matchday },
  athlet: { name: 'Athlet', theme: 'athlet', board: 'athlet', fonts: 'Barlow+Condensed:wght@600;700&family=Outfit:wght@400;500;600;700', ...athlet },
};

const loaded = new Set();
/** Schriften eines Designs erst laden, wenn es gezeigt wird. */
export function useLook(id) {
  document.documentElement.dataset.look = id;
  const f = LOOKS[id].fonts; if (!f || loaded.has(id)) return; loaded.add(id);
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${f}&display=swap` }));
}
