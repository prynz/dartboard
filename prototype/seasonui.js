// Ansichten für Saison-Rangliste, Stammgast und „Deine Kneipe“, dazu die Seiten für den Fernseher.
import { table, key } from './season.js';

export function seasonUi(h) {
  const { t, esc, icon, num, seg, optRow, sub, link, day } = h, st = () => h.store();
  const pick = ui => { const all = st().seasons, i = ui.season ?? all.length - 1; return { all, i, s: all[i] || all.at(-1), now: i === all.length - 1 }; };
  const nights = n => t(n === 1 ? 'sNight' : 'sNights', n);
  function season(ui) {
    const { all, i, s, now } = pick(ui), rows = table(s);
    return sub('season', now ? t('sTitle') : esc(s.name), `${all.length > 1 ? `<div class="chips" style="margin:0 0 16px">${all.map((x, k) => `<button data-a="sseason" data-v="${k}" aria-pressed="${k === i}">${esc(x.name)}</button>`).reverse().join('')}</div>` : ''}
    ${now ? `<input type="text" id="sname" data-t="season" maxlength="28" value="${esc(s.name)}" aria-label="${t('sName')}" autocomplete="off">` : ''}
    ${rows.length ? `<div class="rows" style="margin-top:${now ? 14 : 0}px">${rows.map(p => `<button class="row" data-key="s-${esc(p.key)}" data-a="sreg" data-v="${esc(p.key)}"><span class="tile${p.rank === 1 ? ' r1' : ''}">${p.rank}</span><span><b>${esc(p.name)}</b><small>${nights(p.list.length)}${p.firsts ? ', ' + t(p.firsts === 1 ? 'sFirst' : 'sFirsts', p.firsts) : ''}</small></span><strong class="spt">${p.points}</strong></button>`).join('')}</div>
    <div class="two" style="margin-top:14px"><button class="btn" data-a="sshare">${t('sText')}</button><button class="btn" data-a="card" data-v="season">${t('sPic')}</button></div>` : `<div class="plan" style="margin-top:14px"><h2>${t('sNone')}</h2><p class="dim">${t('sNoneH')}</p></div>`}
    ${now ? `<h2>${t('sCount')}</h2><div class="rows">${optRow(t('sTop'), t('sBestH'), seg('sbest', '', s.best, [[0, t('sAll')], [5, '5'], [10, '10']]))}</div>` : ''}<p class="dim sm" style="margin-top:10px">${t('sRule')}</p>
    ${s.nights.length ? `<h2>${t('sEvenings')}</h2><div class="rows">${[...s.nights].sort((a, b) => b.id - a.id).map(n => `<div class="row" data-key="n-${n.id}"><span><b>${esc(n.name)}</b><small>${day(n.id)} · ${esc(n.res.slice(0, 3).map(r => `${r.place}. ${r.name}`).join(', '))}</small></span><button class="ico" data-a="sdel" data-v="${n.id}" aria-label="${t('remove', esc(n.name))}">${icon('x')}</button></div>`).join('')}</div>${now ? `<button class="btn line w" style="margin-top:22px" data-a="snew">${t('sNew')}</button>` : ''}` : ''}`);
  }
  function regular(ui) {
    const { s, i } = pick(ui), p = table(s).find(x => x.key === ui.reg); if (!p) return season(ui);
    return sub('regular-' + esc(p.key), esc(p.name), `<div class="kpi" style="margin-top:4px"><div><b>${p.rank}.</b><span>${t('sRank')}</span></div><div><b>${p.points}</b><span>${t('sPts')}</span></div><div><b>${p.won}</b><span>${t('sWon')}</span></div>
    ${p.darts ? `<div><b>${num(p.pts / p.darts * 3)}</b><span>${t('sAvg')}</span></div><div><b>${p.hf || '–'}</b><span>${t('sHf')}</span></div><div><b>${p.s180}</b><span>${t('k180')}</span></div>` : ''}</div>
    <h2>${t('sEvenings')}</h2><div class="rows">${[...p.list].reverse().map(x => `<div class="row${x.counts ? '' : ' offc'}"><span class="tile">${x.place}</span><span><b>${esc(x.night)}</b><small>${day(x.id)}${x.counts ? '' : ', ' + t('sOut')}</small></span><strong class="spt">${x.points}</strong></div>`).join('')}</div>
    <h2>${t('sRename')}</h2><form class="add" data-f="rename" data-s="${i}" data-n="${esc(p.key)}" style="margin-top:0"><input type="text" id="rname" maxlength="16" value="${esc(p.name)}" aria-label="${t('name')}" autocomplete="off"><button class="btn go">${t('save')}</button></form><p class="dim sm" style="margin-top:10px">${t('sRenameH')}</p>`);
  }
  function pub() {
    const p = st().pub;
    return sub('pub', t('pTitle'), `<p class="dim" style="margin-bottom:14px">${t('pIntro')}</p>
    <div class="pubv">${p.logo ? `<img src="${esc(p.logo)}" alt="">` : `<span>${icon('tv')}</span>`}<b>${esc(p.name.trim() || t('pName'))}</b></div>
    <h2>${t('pName')}</h2><input type="text" id="pubname" data-t="pub" maxlength="28" value="${esc(p.name)}" placeholder="${t('pEx')}" aria-label="${t('pName')}" autocomplete="off">
    <h2>${t('pLogo')}</h2><div class="${p.logo ? 'two' : ''}">${p.logo ? `<button class="btn line" data-a="plogox">${t('pOff')}</button>` : ''}<button class="btn${p.logo ? '' : ' w'}" data-a="plogo">${t(p.logo ? 'pChange' : 'pPick')}</button></div><p class="dim sm" style="margin-top:10px">${t('pLogoH')}</p>`);
  }
  function notice() {
    const n = st().pub.next, now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, rows = hasTable();
    const field = (id, type, x, more = '') => `<label class="fld"><small class="dim">${x}</small><input type="${type}" id="po-${id}" data-t="next.${id}" value="${esc(n[id])}" autocomplete="off" ${more}></label>`;
    return sub('notice', t('poT'), `<p class="dim" style="margin-bottom:14px">${t('poIntro')}</p>${field('title', 'text', t('poName'), `maxlength="28" placeholder="${t('kEvening')}"`)}
    <div class="two">${field('date', 'date', t('poDate'))}${field('time', 'time', t('poTime'))}</div>${n.date && n.date < today ? `<p class="sm" style="color:var(--bad);margin-top:6px">${t('poPast')}</p>` : ''}
    ${field('note', 'text', t('poNote'), `maxlength="110" placeholder="${t('poNoteEx')}"`)}
    <div class="rows" style="margin-top:16px">${rows ? h.flag('poTable', '', n.table, t('poTab'), t('poTabH')) : ''}${link('ksub', 'pub', 'tv', t('pTitle'), esc(st().pub.name.trim()))}</div>`, `<div class="foot"><button class="btn go w" data-a="card" data-v="notice">${t('poGo')}</button></div>`);
  }
  const links = () => { const s = st().seasons.at(-1), lead = table(s)[0]; return `<div class="rows">${link('ksub', 'season', 'trophy', t('sTitle'), lead ? `${esc(lead.name)} ${lead.points}` : '')}${link('ksub', 'pub', 'tv', t('pTitle'), esc(st().pub.name.trim()))}${link('ksub', 'notice', 'paper', t('poT'), '')}</div>`; };
  /** Stammgäste der laufenden und der letzten Saison, die meisten Abende zuerst. */
  const guests = taken => { const m = new Map(); for (const s of st().seasons.slice(-2)) for (const p of table(s)) m.set(p.key, { name: p.name, n: (m.get(p.key)?.n || 0) + p.list.length }); return [...m].filter(([k]) => !taken.has(k)).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(x => x[1].name); };
  const shareText = ui => { const { s } = pick(ui); return [`${st().pub.name.trim() ? st().pub.name.trim() + ', ' : ''}${s.name}`, '', ...table(s).slice(0, 20).map(p => `${p.rank}. ${p.name}: ${p.points}`), '', t('sAfter', s.nights.length)].join('\n'); };

  /* ---------- Fernseher ---------- */
  const hasTable = () => st().seasons.at(-1).nights.length > 0;
  const head = (title, right) => { const p = st().pub, name = p.name.trim(); return `<header>${p.logo ? `<img src="${esc(p.logo)}" alt="">` : ''}<div>${name ? `<small>${esc(name)}</small>` : ''}<b>${title}</b></div><span>${right}</span></header>`; };
  const tvTable = () => { const rows = table(st().seasons.at(-1)).slice(0, 10), col = a => `<table class="lg st">${a.map(p => `<tr class="${p.rank === 1 ? 'r1' : ''}"><td>${p.rank}</td><td>${esc(p.name)}</td><td>${nights(p.list.length)}</td><td>${p.points}</td></tr>`).join('')}</table>`;
    return `<section class="stt">${col(rows.slice(0, 5))}${rows.length > 5 ? col(rows.slice(5)) : ''}</section>`; };
  const idle = () => { const p = st().pub; return `<section class="end">${p.logo ? `<img class="biglogo" src="${esc(p.logo)}" alt="">` : ''}<h1>${p.name.trim() ? esc(p.name.trim()) : t('kNoGame')}</h1>${p.name.trim() ? `<p class="dim">${t('kNoGame')}</p>` : ''}</section>`; };
  return { season, regular, pub, notice, links, guests, shareText, hasTable, head, tvTable, idle };
}
