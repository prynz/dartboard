// Oberfläche des Kneipenmodus und Fernseher-Anzeige. `h` sind die Bausteine aus app.js.
import { view, highlights, MIN, MAX } from './cup.js';
import { seasonUi } from './seasonui.js';
import { key } from './season.js';
import { replay, moment, checkout, label, points, CRICKET } from './engine.js';

export function cupUi(h) {
  const { t, esc, icon, num, seg, optRow, sub, ava, title, colorsOf, mark, tgt } = h, store = () => h.store(), SU = seasonUi(h);
  const nm = (c, i) => i === null || i === undefined || i < 0 ? `<em>${t('kOpen')}</em>` : esc(c.players[i].name);
  const roundName = r => r.p3 ? t('kThird') : r.no ? t('kDay', r.no) : { 1: t('kF'), 2: t('kSF'), 4: t('kQF'), 8: t('kR16') }[r.left];
  const roundOf = (v, m) => roundName(v.rounds.find(r => r.matches.includes(m)));
  /** Match-ID des laufenden, noch nicht beendeten Spiels in diesem Turnier. */
  function running(c) {
    const g = store().game; if (!g || g.cfg.cup?.id !== c.id) return null;
    return replay(g.cfg, g.ev).phase === 'over' ? null : g.cfg.cup.match;
  }

  function box(c, m, live, next, tag) {
    const side = (i, k) => `<span class="${m.w !== null && m.w === i ? 'w' : m.l !== null && m.l === i ? 'l' : ''}"><b>${m.bye && k ? t('kBye') : nm(c, i)}</b><u>${m.res ? m.res.legs[k] : ''}</u></span>`;
    const cls = `mt${m.id === live ? ' live' : m.id === next ? ' nx' : ''}${m.bye ? ' bye' : ''}`;
    return tag === 'button' && !m.bye && m.a !== null && m.b !== null ? `<button class="${cls}" data-a="kmatch" data-v="${m.id}">${side(m.a, 0)}${side(m.b, 1)}</button>` : `<div class="${cls}">${side(m.a, 0)}${side(m.b, 1)}</div>`;
  }
  const bracket = (c, v, live, tag) => `<div class="bk">${v.rounds.map(r => `<div class="rd${r.p3 ? ' p3' : ''}"><h3>${roundName(r)}</h3><div class="ms">${r.matches.map(m => box(c, m, live, live ? null : v.queue[0]?.id, tag)).join('')}</div></div>`).join('')}</div>`;
  const league = (c, v) => `<table class="lg"><tr><th></th><th>${t('kPl')}</th><th>${t('kWins')}</th><th>Legs</th></tr>${v.table.map((x, k) => `<tr><td>${k + 1}. ${nm(c, x.i)}</td><td>${x.played}</td><td>${x.wins}</td><td>${x.won}:${x.lost}</td></tr>`).join('')}</table>`;
  function best(c) {
    const b = highlights(c), who = x => x.who.map(i => esc(c.players[i].name)).join(', ');
    return [[b.avg, x => num(x), t('kBestAvg')], [b.hf, String, t('sHf')], [b.s180, String, t('k180')]].filter(x => x[0]).map(([x, f, l]) => ({ v: f(x.value), who: who(x), l }));
  }
  const podium = (c, v) => `<div class="pod">${[1, 0, 2].filter(k => v.podium[k] !== undefined).map(k => `<div class="p${k + 1}"><b>${nm(c, v.podium[k])}</b><i>${k + 1}</i></div>`).join('')}</div>`;

  /* ---------- Handy ---------- */
  function setup() {
    const s = store().cupSetup, n = s.players.length, cs = colorsOf(s.players), nums = a => a.map(x => [x, x]);
    const rest = store().people.filter(p => !s.players.some(q => q.name === p.name)), guests = SU.guests(new Set([...s.players, ...store().people].map(p => key(p.name)))), o = (k, l) => seg('kopt', k, s[k], l);
    return sub('cup-setup', t('kTitle'), `<p class="dim" style="margin-bottom:14px">${t('kIntro')}</p>
    ${SU.links()}
    <h2>${t('players')}${n ? ` (${n})` : ''}</h2>
    <form class="add" data-f="guest" style="margin-top:0"><input type="text" id="guest" maxlength="16" placeholder="${t('kGuest')}" aria-label="${t('kGuest')}" autocomplete="off" enterkeyhint="next"><button class="btn go">${t('add')}</button></form>
    <div class="chips">${rest.map(p => `<button data-a="kjoin" data-v="${esc(p.name)}">${ava(p.name, p.color, 's')}${esc(p.name)}</button>`).join('')}${guests.map(g => `<button data-key="g-${esc(g)}" data-a="kjoin" data-v="${esc(g)}">${ava(g, 'var(--dim)', 's')}${esc(g)}</button>`).join('')}<button data-a="kbot">${icon('bot')}${t('bot')}</button></div>
    ${n ? `<div class="chips in">${s.players.map((p, i) => `<button data-key="k-${esc(p.name)}" data-a="kout" data-v="${i}" aria-label="${t('remove', esc(p.name))}">${ava(p.name, cs[i], 's')}${esc(p.name)}${icon('x')}</button>`).join('')}</div>` : ''}
    <p class="dim sm" style="margin-top:10px">${n < MIN ? t('kMin') : n >= MAX ? t('kMax') : t('kDraw')}</p>
    <h2>${t('game')}</h2><div class="rows">${optRow(t('kFormat'), t('kLeagueH'), o('format', [['ko', t('kKo')], ['league', t('kLeague')]]))}${optRow(t('game'), '', o('mode', [['x01', 'X01'], ['cricket', 'Cricket']]))}
    ${s.mode === 'x01' ? optRow(t('start'), '', o('start', nums([301, 501, 701]))) + optRow(t('out'), '', o('out', [['single', 'Single'], ['double', 'Double'], ['master', 'Master']])) : ''}
    ${optRow(t('legs'), '', o('legs', nums([1, 2, 3, 5])))}${s.format === 'ko' && n > 3 ? h.flag('kthird', '', s.third, t('kThird')) : ''}${h.flag('kcounts', '', s.season, t('sFlag'), t('sFlagH'))}</div>
    ${s.format === 'league' && n > 6 ? `<p class="dim sm" style="margin-top:8px">${t('kMany', n * (n - 1) / 2)}</p>` : ''}
    <h2>${t('kName')}</h2><input type="text" id="kname" data-t="name" maxlength="28" value="${esc(s.name)}" placeholder="${t('kEvening')}" aria-label="${t('kName')}" autocomplete="off">`,
    `<div class="foot"><button class="btn go w" data-a="kcreate" ${n < MIN ? 'disabled' : ''}>${t('kGo')}</button></div>`);
  }
  function overview() {
    const c = store().cup, v = view(c), live = running(c), m = live ? v.find(live) : v.queue[0], b = best(c);
    return sub('cup', esc(c.name), `<p class="dim" style="margin-bottom:14px">${title(c.cfg)}, ${t('kLegsTo', c.cfg.legs)} · ${t('kPlayed', v.played, v.total)}</p>
    ${v.done ? `<div class="plan"><h2 style="text-align:center">${t('wins', nm(c, v.podium[0]))}</h2>${podium(c, v)}<button class="btn go" style="margin-top:14px" data-a="card" data-v="cup">${t('cardB')}</button></div>`
      : m ? `<button class="card0" style="margin-top:0" data-a="${live ? 'resume' : 'kmatch'}" data-v="${m.id}"><span><small>${live ? t('kLive') : t('kNext')} · ${roundOf(v, m)}</small><b>${nm(c, m.a)} – ${nm(c, m.b)}</b></span>${icon('fwd')}</button>` : ''}
    <div class="rows" style="margin-top:12px">${h.link('ktv', '', 'tv', t('kTv'), '')}${h.flag('kcounts', '', !!c.season, t('sFlag'), t(c.season && v.done ? 'sIn' : 'sFlagH'))}</div>
    ${c.format === 'league' ? `<h2>${t('kTable')}</h2><div class="scroll">${league(c, v)}</div><h2>${t('kMatches')}</h2><div class="lm">${v.rounds.map(r => r.matches.map(x => box(c, x, live, live ? null : v.queue[0]?.id, 'button')).join('')).join('')}</div>` : `<h2>${t('kTree')}</h2>${bracket(c, v, live, 'button')}`}
    ${b.length ? `<h2>${t('kBest')}</h2><div class="kpi">${b.map(x => `<div><b>${x.v}</b><span>${x.l}<br>${x.who}</span></div>`).join('')}</div>` : ''}
    <h2>${t('sTitle')}</h2>${SU.links()}
    <p class="dim sm" style="margin-top:22px">${t('kHint')}</p><button class="btn line w" style="margin-top:14px" data-a="kend">${t(v.done ? 'kNew' : 'kEnd')}</button>`);
  }
  function matchSheet(ui) {
    const c = store().cup, v = view(c), m = v.find(ui.match); if (!m || m.a === null || m.b === null) return '';
    const L = c.cfg.legs, opts = []; for (let k = 0; k < L; k++) opts.push([L, k]); for (let k = L - 1; k >= 0; k--) opts.push([k, L]);
    const bots = c.players[m.a].bot && c.players[m.b].bot, live = running(c);
    return `<div class="sheet" data-key="kmatch"><div role="dialog" aria-label="${roundOf(v, m)}"><p class="dim">${roundOf(v, m)}</p><h2>${nm(c, m.a)} – ${nm(c, m.b)}</h2>
    ${m.res ? `<p style="font:800 54px/1.1 var(--num)">${m.res.legs.join(' : ')}</p>` : live === m.id ? `<button class="btn go w" style="margin-top:14px" data-a="resume">${t('kLive')}</button>` : `<p class="dim sm" style="margin:14px 0 6px">${t('kWho')}</p>${seg('kfirst', '', ui.first ?? 0, [[0, nm(c, m.a)], [1, nm(c, m.b)]])}
    <button class="btn go w" style="margin-top:12px" data-a="kplay">${t('kPlay')}</button>${bots ? `<button class="btn w" style="margin-top:8px" data-a="ksim">${t('kSim')}</button>` : ''}`}
    <p class="dim sm" style="margin:20px 0 0">${t(m.res ? 'kFix' : 'kEnter')}</p><div class="chips" style="margin-top:8px">${opts.map(o => `<button data-a="kres" data-v="${o}" aria-pressed="${m.res?.legs.join() === o.join()}">${o.join(' : ')}</button>`).join('')}</div>
    <div class="${m.res ? 'two' : ''}" style="margin-top:20px">${m.res ? `<button class="btn line" data-a="kclear">${t('kClear')}</button>` : ''}<button class="btn${m.res ? '' : ' w'}" data-a="kclose">${t('close')}</button></div></div></div>`;
  }

  /* ---------- Fernseher: 1280 x 720, wird als Ganzes skaliert ---------- */
  /** Solange kein Match läuft, wechseln Turnier und Saison-Rangliste: 16 Sekunden, 8 Sekunden. */
  const busy = () => { const st = store(), g = st.game, c = st.cup; if (!g) return false; const over = replay(g.cfg, g.ev).phase === 'over', mine = c && g.cfg.cup?.id === c.id; return c ? mine && (!over || !view(c).done) : !over; };
  const tvPage = () => !SU.hasTable() || busy() ? 0 : !store().cup && !store().game ? 1 : Date.now() / 1000 % 24 < 16 ? 0 : 1;
  function tv() {
    if (tvPage()) return `<div class="tv" data-key="season">${SU.head(esc(store().seasons.at(-1).name), t('sTitle'))}${SU.tvTable()}</div>`;
    const st = store(), g = st.game, c = st.cup, v = c && view(c);
    const s = g && replay(g.cfg, g.ev), mine = g && c && g.cfg.cup?.id === c.id;
    const play = s && (s.phase !== 'over' || (mine && !v.done) || (!c && s.phase === 'over'));
    const show = play && (!c || mine);
    const foot = c && !v.done ? v.queue.filter(m => !(show && m.id === g.cfg.cup.match)).slice(0, 3) : [];
    const head = !c && !show ? '' : SU.head(c ? esc(c.name) : title(g.cfg), c ? (show ? roundOf(v, v.find(g.cfg.cup.match)) : t('kPlayed', v.played, v.total)) : '');
    let main;
    if (show) main = score(s, c && c.format === 'ko' ? `<aside>${mini(c, v, g.cfg.cup.match)}</aside>` : c ? `<aside>${league(c, v)}</aside>` : '');
    else if (c && v.done) main = `<section class="end"><h1>${t('wins', nm(c, v.podium[0]))}</h1>${podium(c, v)}<div class="bst">${best(c).map(x => `<div><b>${x.v}</b>${x.l}<br>${x.who}</div>`).join('')}</div></section>`;
    else if (c) main = `<section class="tree">${c.format === 'league' ? league(c, v) : bracket(c, v, null, 'div')}</section>`;
    else main = SU.idle();
    return `<div class="tv" data-key="${show ? 'score' : c ? 'tree' : 'none'}">${head}${main}${foot.length ? `<footer><b>${t('kNext')}</b>${foot.map(m => `<span>${nm(c, m.a)} – ${nm(c, m.b)}</span>`).join('')}</footer>` : ''}</div>`;
  }
  /** Neben dem Spielstand nur die Runde, die gerade läuft, und die nächste. */
  function mini(c, v, id) {
    const r = v.rounds.findIndex(x => x.matches.some(m => m.id === id)), from = Math.max(0, Math.min(r, v.rounds.length - 2));
    const list = v.rounds.slice(from, from + 2), long = v.rounds[r].matches.length > 2, at = Math.max(0, v.rounds[r].matches.findIndex(m => m.id === id));
    return (long ? [v.rounds[r]] : list).map(x => `<h3>${roundName(x)}</h3>${x.matches.slice(long ? at - at % 4 : 0).slice(0, 4).map(m => box(c, m, id, null, 'div')).join('')}`).join('');
  }
  function score(s, aside) {
    const cs = colorsOf(s.players), x01 = s.cfg.mode === 'x01', p = s.players[s.cur], m = moment(s), vis = s.visit;
    const big = m && ({ 180: '180!', perfect: m.darts === 9 ? '9-Darter!' : t('perfLeg'), marks9: t('marks9'), shanghai: 'Shanghai!', bust: 'Bust', leg: t('mLeg', esc(p.name)), match: s.winner !== null ? t('wins', esc(s.players[s.winner].name)) : '', end: t('draw') }[m.k]);
    const way = x01 && s.phase === 'throw' && p.in && checkout(p.score, 3 - vis.darts.length, s.cfg.out);
    const cards = s.players.slice(0, 4).map((q, i) => `<div class="pl${i === s.cur ? ' cur' : ''}" style="--c:${cs[i]}"><h2>${esc(q.name)}</h2><strong>${s.cfg.mode === 'clock' ? tgt(q.target) : q.score}</strong><p><span>Legs <b>${q.legs}</b></span><span>${x01 ? 'Ø ' + num(q.st.pts / q.st.darts * 3) : s.cfg.mode === 'cricket' ? 'MPR ' + num(q.st.marks / q.st.darts * 3, 2) : ''}</span></p>${s.cfg.mode === 'cricket' ? `<div class="cm">${CRICKET.map(n => `<i>${tgt(n)}${mark(q.marks[n]) || '<svg viewBox="0 0 24 24"></svg>'}</i>`).join('')}</div>` : ''}</div>`).join('');
    return `<section class="sc${aside ? ' as' : ''}"><div class="mn"><div class="ps">${cards}</div><div class="vs" style="--c:${cs[s.cur]}">${[0, 1, 2].map(i => { const d = vis.darts[i]; return `<i class="${d ? 'on' : ''}">${d ? (d.n ? label(d) : 'Miss') : ''}</i>`; }).join('')}<b>${vis.bust ? 0 : vis.score}</b></div>
    <div class="ms1${big ? ' big' : ''}">${big || (way ? t('mCheck', way.map(label).join(' · ')) : s.players.length > 1 && s.phase === 'throw' ? t('mBot', esc(p.name)) : '')}</div></div>${aside}</section>`;
  }
  return { season: SU.season, regular: SU.regular, pub: SU.pub, notice: SU.notice, shareText: SU.shareText, tvPage, setup, overview, matchSheet, tv, running };
}
