// Eigene Knetfiguren als SVG für das Design Club. Licht kommt immer von links oben.
const G = {
  coral: ['#ffd9d1', '#f08a78', '#b4523f'], yellow: ['#fff0bd', '#fbc846', '#c08a13'], green: ['#e4f5c6', '#94c65a', '#557f28'], blue: ['#dcecff', '#7fb0ee', '#3f6fae'],
  lilac: ['#f1e5ff', '#b892e6', '#7550a6'], cream: ['#ffffff', '#f3ecdc', '#bfb296'], dark: ['#6a7a70', '#2f3b35', '#141b17'], gold: ['#fff6cf', '#f2c64f', '#a8761a'],
};
let n = 0;
/** Jede Zeichnung bekommt eigene Verlaufs-Kennungen, damit ausgeblendete Kopien andere nicht beeinflussen. */
const svg = (id, draw) => {
  const used = new Set(), f = c => (used.add(c), `url(#${id}-${c})`), body = draw(f);
  return `<svg class="fig" viewBox="0 0 200 200" aria-hidden="true"><defs>${[...used].map(c => `<radialGradient id="${id}-${c}" cx=".34" cy=".24" r=".85"><stop offset="0" stop-color="${G[c][0]}"/><stop offset=".45" stop-color="${G[c][1]}"/><stop offset="1" stop-color="${G[c][2]}"/></radialGradient>`).join('')}<radialGradient id="${id}-hi"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="${id}-sh"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>${body.replaceAll('@hi', `url(#${id}-hi)`).replaceAll('@sh', `url(#${id}-sh)`)}</svg>`;
};
const shade = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * .17}" fill="@sh"/>`;
const shine = (x, y, w, h, a = -30) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="@hi" transform="rotate(${a} ${x} ${y})"/>`;
const face = (x, y, d = 13, s = 1, mouth = 'smile') => `<g class="eyes"><ellipse cx="${x - d}" cy="${y}" rx="${6.4 * s}" ry="${8.4 * s}" fill="#18211d"/><ellipse cx="${x + d}" cy="${y}" rx="${6.4 * s}" ry="${8.4 * s}" fill="#18211d"/><circle cx="${x - d + 2.2 * s}" cy="${y - 3 * s}" r="${2.4 * s}" fill="#fff"/><circle cx="${x + d + 2.2 * s}" cy="${y - 3 * s}" r="${2.4 * s}" fill="#fff"/></g><ellipse cx="${x - d - 8 * s}" cy="${y + 11 * s}" rx="${5 * s}" ry="${3 * s}" fill="#e4573d" opacity=".35"/><ellipse cx="${x + d + 8 * s}" cy="${y + 11 * s}" rx="${5 * s}" ry="${3 * s}" fill="#e4573d" opacity=".35"/>${mouth === 'open' ? `<path d="M${x - 7 * s} ${y + 10 * s}h${14 * s}a${7 * s} ${8 * s} 0 0 1-${14 * s} 0Z" fill="#18211d"/><path d="M${x - 3.500 * s} ${y + 15.500 * s}a${4 * s} ${3 * s} 0 0 1 ${7 * s} 0Z" fill="#f08a78"/>` : `<path d="M${x - 6 * s} ${y + 11 * s}q${6 * s} ${7 * s} ${12 * s} 0" fill="none" stroke="#18211d" stroke-width="${3 * s}" stroke-linecap="round"/>`}`;
const word = (x, y, s, size, a = 0, c = '#18211d') => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" text-anchor="middle" dominant-baseline="central" fill="${c}" style="font:700 ${size}px var(--num)">${s}</text>`;
const at = (r, deg, cx = 100, cy = 100) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)].map(v => v.toFixed(1));

const DRAW = {
  // Dart mit dicken Flights
  x01: f => `${shade(96, 190, 46)}<g transform="rotate(14 100 100)"><path d="M100 194L91 152H109Z" fill="${f('cream')}"/>
    <path d="M100 66C72 62 50 40 52 8C76 6 95 22 100 44C105 22 124 6 148 8C150 40 128 62 100 66Z" fill="${f('yellow')}"/><path d="M100 66C90 44 92 16 100 2C108 16 110 44 100 66Z" fill="${f('cream')}"/>
    <rect x="62" y="56" width="76" height="104" rx="38" fill="${f('blue')}"/><path d="M63 128q37 15 74 0M67 141q33 13 66 0" stroke="#3f6fae" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>${shine(80, 76, 15, 9)}${face(101, 97, 15, 1.05, 'open')}</g>
    <rect x="8" y="96" width="50" height="38" rx="14" fill="${f('cream')}" transform="rotate(-16 33 115)"/>${word(33, 115, '501', 19, -16)}<circle cx="168" cy="130" r="13" fill="${f('green')}"/>${shine(164, 125, 5, 4)}`,
  // Scheibe mit Kreuz und Kreidestrichen
  cricket: f => { const seg = Array.from({ length: 10 }, (_, i) => { const [a, b] = [i * 36, i * 36 + 18].map(d => [at(77, d), at(59, d)]); return `<path d="M${a[0]}A77 77 0 0 1 ${b[0]}L${b[1]}A59 59 0 0 0 ${a[1]}Z" fill="${i % 2 ? '#f27b62' : '#ffcb4d'}"/>`; }).join('');
    return `${shade(100, 191, 62)}<path d="M66 168l-12 20M134 168l12 20" stroke="#2f3b35" stroke-width="13" stroke-linecap="round"/><circle cx="100" cy="100" r="84" fill="${f('dark')}"/>${seg}<circle cx="100" cy="100" r="55" fill="${f('cream')}"/>${shine(80, 68, 20, 9)}${face(100, 97, 17, 1.2)}
    <g transform="rotate(12 164 44)"><circle cx="164" cy="44" r="26" fill="${f('coral')}"/><path d="M154 34l20 20M174 34l-20 20" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`; },
  // Wecker
  clock: f => `${shade(100, 191, 58)}<path d="M62 162l-16 25M138 162l16 25" stroke="#7550a6" stroke-width="14" stroke-linecap="round"/><path d="M100 30V16" stroke="#2f3b35" stroke-width="9" stroke-linecap="round"/><path d="M80 14q20-13 40 0" stroke="#2f3b35" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M26 66A34 34 0 0 1 78 26Z" fill="${f('coral')}"/><path d="M174 66A34 34 0 0 0 122 26Z" fill="${f('coral')}"/>${shine(46, 38, 11, 6)}<circle cx="100" cy="106" r="74" fill="${f('lilac')}"/><circle cx="100" cy="106" r="57" fill="${f('cream')}"/>${word(100, 62, '20', 17)}${word(145, 107, '6', 17)}${word(100, 152, '3', 17)}${word(55, 107, '11', 17)}
    ${face(100, 98, 15, 1.05, 'open')}${shine(56, 64, 16, 7, -45)}<path d="M160 146l18 12M168 124l22 2" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,
  // Drei Würfel: Single, Double, Triple
  shanghai: f => { const cube = (x, y, a, c, s, k) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 40}" y="${y - 31}" width="80" height="62" rx="19" fill="${f(c)}"/>${shine(x - 22, y - 20, 12, 6)}${k}${s ? word(x, y + 1, s, 36) : ''}</g>`;
    return `${shade(100, 191, 62)}${cube(74, 156, -3, 'green', 'S', '')}${cube(140, 153, 7, 'yellow', 'D', '')}<g>${cube(102, 95, -5, 'coral', '', face(102, 88, 15, 1.1, 'open'))}</g><g transform="translate(43 6) scale(.6)">${cube(100, 58, 9, 'blue', 'T', '')}</g><path d="M60 100q-20 2-26-16M144 92q20-2 24-20" stroke="#f08a78" stroke-width="9" stroke-linecap="round" fill="none"/>`; },
  // Planet: der Ring ist der Double-Ring
  bobs: f => `${shade(100, 192, 46)}<g transform="rotate(-16 100 104)"><path d="M8 104A92 27 0 0 1 192 104" stroke="#c08a13" stroke-width="15" fill="none"/><circle cx="100" cy="100" r="64" fill="${f('coral')}"/><path d="M40 78q60 22 120 0M52 60q48 16 96 0" stroke="#fff" stroke-width="6" opacity=".28" fill="none"/>${shine(74, 60, 20, 11)}${face(100, 92, 17, 1.2)}<path d="M8 104A92 27 0 0 0 192 104" stroke="${f('yellow')}" stroke-width="15" fill="none" stroke-linecap="round"/></g>
    <g transform="rotate(10 160 38)"><rect x="134" y="19" width="52" height="38" rx="15" fill="${f('cream')}"/>${word(160, 39, '27', 21)}</g>`,
  // Pokal
  cup: f => `${shade(100, 192, 56)}<path d="M52 48H26q-3 44 38 52M148 48h26q3 44-38 52" stroke="${f('gold')}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M46 28H154Q156 118 100 126Q44 118 46 28Z" fill="${f('gold')}"/><ellipse cx="100" cy="28" rx="54" ry="11" fill="#a8761a"/><ellipse cx="100" cy="27" rx="47" ry="7.500" fill="#6f4c0c"/><path d="M90 122h20l5 32H85Z" fill="${f('gold')}"/><rect x="58" y="150" width="84" height="36" rx="12" fill="${f('dark')}"/><rect x="80" y="160" width="40" height="15" rx="6" fill="${f('gold')}"/>${shine(66, 62, 9, 24, 8)}${face(102, 68, 16, 1.15)}`,
  // Trillerpfeife
  coach: f => `${shade(104, 186, 62)}<path d="M150 70Q196 30 160 12Q120-4 104 40" stroke="#f27b62" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M84 62H178Q190 62 190 74V92Q190 104 178 104H150Q152 172 92 176Q30 174 28 118Q30 64 84 62Z" fill="${f('blue')}"/><rect x="118" y="54" width="34" height="22" rx="7" fill="${f('dark')}"/><circle cx="90" cy="119" r="42" fill="${f('cream')}"/>${shine(60, 84, 20, 9)}${face(90, 114, 14, 1)}<path d="M20 60L8 46M38 44L32 26M8 84L-4 80" stroke="#ffcb4d" stroke-width="7" stroke-linecap="round" transform="translate(8 0)"/>`,
};
const cache = {};
/** Zeichnungen sind unveränderlich: einmal erzeugen, dann wiederverwenden. */
export const figure = k => cache[k] ??= svg(`f${n++}`, DRAW[k]);
