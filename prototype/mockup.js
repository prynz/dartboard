// Handy-Rahmen für die Vorschau am Computer. Die App läuft darin in echten Handy-Maßen (CSS-Pixel)
// und wird nur als Ganzes verkleinert, damit alle Größenverhältnisse stimmen.
const SIZES = { S: [360, 740], M: [390, 844], L: [430, 932] }, EDGE = 13, KEY = 'wurflinie-geraet';
const $ = id => document.getElementById(id), root = document.documentElement;
let size = 'M';
try { size = localStorage.getItem(KEY) in SIZES ? localStorage.getItem(KEY) : 'M'; } catch {}
const phoneItself = matchMedia('(pointer:coarse)');

function fit() {
  const framed = !(phoneItself.matches && Math.min(innerWidth, innerHeight) <= 600);
  root.classList.toggle('framed', framed);
  if (!framed) return;
  const [w, h] = SIZES[size], W = w + 2 * EDGE, H = h + 2 * EDGE, side = innerWidth >= 860;
  const k = Math.min(1, (innerHeight - (side ? 48 : 104)) / H, (innerWidth - (side ? 260 : 40)) / W);
  $('stage').classList.toggle('side', side);
  Object.assign($('phone').style, { width: W + 'px', height: H + 'px', transform: `scale(${k})` });
  Object.assign($('slot').style, { width: W * k + 'px', height: H * k + 'px' });
  $('sizes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === size));
  $('zoom').textContent = Math.round(k * 100) + ' %';
}
$('sizes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  size = b.value; try { localStorage.setItem(KEY, size); } catch {} fit();
});
const clock = () => { $('time').textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
clock(); setInterval(clock, 10000);
addEventListener('resize', fit); phoneItself.addEventListener('change', fit);
fit();
