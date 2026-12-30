// Animierte Startkarten für das Design Poster. Neue Variante: hier in HEROES eintragen, Bewegung unter .k-<id> in hero.css.
import { ORDER } from './engine.js';

/** Dart in der Scheibe steckend: Spitze bei x/y (Koordinaten der Scheibe), a = Drehung in Grad, i = Reihenfolge des Einschlags. */
export const dart = (x, y, a, c, c2, i, cls = '') => `<g transform="translate(${x} ${y}) rotate(${a})"><path class="sh" style="--i:${i}" d="M0 0L-10-62V-180H-5V-230L-54-276V-362L0-336L54-362V-276L5-230V-180H10V-62Z"/><g class="dt ${cls}" style="--i:${i}"><path d="M0 0L-4-62H4Z" fill="#dfe5e1"/><rect x="-14" y="-182" width="28" height="124" rx="11" fill="#2c3833"/><path d="M-14-158h28M-14-140h28M-14-122h28M-14-104h28M-14-86h28" stroke="#8fa298" stroke-width="5"/><rect x="-6" y="-262" width="12" height="84" fill="#f6f2e4"/><path d="M0-226L-62-276V-366L0-340L62-366V-276Z" fill="${c}"/><path d="M0-226L16-276V-348L0-340Z" fill="${c2}"/></g></g>`;
const RED = ['#e4573d', '#a83524'], WHITE = ['#ffffff', '#c9cfca'], TURN = [-48, 28, 62];
const T20 = [[478, 263], [500, 256], [521, 266]];
const three = order => T20.map(([x, y], i) => dart(x, y, TURN[i], ...(i === 1 ? WHITE : RED), order[i], i === 1 ? 'mid' : '')).join('');

export const HEROES = {
  walk: ['Walk-on', 'Walk-on', 'Scheinwerfer suchen die Scheibe, dann fallen drei Darts zur 180.', 'Spotlights find the board, then three darts make 180.'],
  score: ['Score-Wurf', 'Score throw', 'Drei Darts in die Triple 20, die Zahl zählt mit: 60, 120, 180.', 'Three darts in treble 20, counting up: 60, 120, 180.'],
  slow: ['Zeitlupe', 'Slow motion', 'Der letzte Dart fliegt groß und langsam durchs Bild und schlägt ein.', 'The last dart drifts past up close, then hits hard.'],
  live: ['Lebendige Scheibe', 'Living board', 'Die Scheibe schwebt und folgt deinem Finger, die Darts werfen Schatten.', 'The board floats and follows your finger, the darts cast shadows.'],
  mine: ['Dein Spielstand', 'Your score', 'Zeigt deine letzten Darts und zählt deinen Rest herunter.', 'Shows your last darts and counts down what you have left.'],
};

/** Wo ein Treffer auf der klassischen Scheibe steckt. */
export function spot({ n, m }, i) {
  if (n === 25) return [500 + (i - 1) * 14, 500 - (m === 2 ? i * 6 : 53)];
  const r = (n ? { 1: 333, 2: 405, 3: 260 }[m] : 470) + (i - 1) * 8, a = (n ? ORDER.indexOf(n) : 1.5) * Math.PI / 10 + (i - 1) * .075;
  return [Math.round(500 + r * Math.sin(a)), Math.round(500 - r * Math.cos(a))];
}
/** Bildausschnitt: verschiebt und verkleinert die Scheibe, bis alle Treffer über der Fußleiste zu sehen sind. */
export function frame(pts) {
  const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), k = Math.max(.42, Math.min(1, 270 / (hi - lo || 1)));
  return { k, x: 50 * (1 - k), y: Math.min(0, (240 - (lo + hi) / 2 * k) / 10) };
}

const letters = s => { const c = [...s], mid = (c.length - 1) / 2; return c.map((x, i) => `<span class="ch" style="--n:${(i - mid).toFixed(1)};--m:${i % 2 ? 1 : -1}">${x === ' ' ? '&nbsp;' : x}</span>`).join(''); };

/** Inhalt der Karte. o: kind, full (ganzer Auftritt), top, a, b (Zeilen), fit (Schriftgröße), board, foot, visit */
export function hero(o) {
  const v = o.kind === 'mine' && o.visit, count = v && v.from > v.left, slow = o.kind === 'slow' && o.full;
  const steps = count ? v.darts.reduce((r, p) => [...r, r.at(-1) - p.p], [v.from]).slice(0, -1) : [60, 120, 180];
  const a = v && v.left != null ? String(v.left) : o.a, split = slow ? letters : s => s;
  const at = v ? v.darts.map(spot) : null, f = v && frame(at);
  const darts = v ? at.map(([x, y], i) => dart(x, y, TURN[i], ...(i === 1 ? WHITE : RED), i)).join('') : three(slow ? [0, 2, 1] : [0, 1, 2]);
  const cam = f ? ` style="--k:${f.k.toFixed(3)};--cx:${f.x.toFixed(1)}%;--cy:${f.y.toFixed(1)}%"` : '';
  const pic = v ? `<span class="win"><span class="bw"${cam}>${o.board}</span></span><span class="win open"><span class="bw"${cam}><svg class="board" viewBox="0 0 1000 1000" aria-hidden="true">${darts}</svg></span></span>`
    : `<span class="win open"><span class="bw">${o.board.replace('</svg>', darts + '</svg>')}</span></span>`;
  return { cls: `hero k-${o.kind}${o.full ? ' full' : ''}${count ? ' count' : ''}`,
    html: `<small>${v && v.left != null ? o.rest : o.top}</small><b class="l1" style="${o.fit(a, .5, 27)};--last:${steps.length - 1}"><span>${split(a)}</span></b><i class="cnt" aria-hidden="true">${steps.map((x, i) => `<u style="--j:${i}">${x}</u>`).join('')}</i><b class="l2" style="${o.fit(o.b, .86, 13)}"><span>${split(o.b)}</span></b>${pic}<i class="lt" aria-hidden="true"></i>${o.foot}` };
}
