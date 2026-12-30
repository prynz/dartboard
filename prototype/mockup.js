// Handy-Rahmen und Fernseher für die Vorschau. Beide laufen in echten Maßen (CSS-Pixel)
// und werden nur als Ganzes verkleinert, damit alle Größenverhältnisse stimmen.
// Ansichten: Handy | Handy + Fernseher (breiter Bildschirm) | nur Fernseher (#tv oder schmaler Bildschirm).
const SIZES = { S: [360, 740], M: [390, 844], L: [430, 932] }, EDGE = 13, KEY = 'wurflinie-geraet';
const $ = id => document.getElementById(id), root = document.documentElement;
let size = 'M', tv = false;
try { size = localStorage.getItem(KEY) in SIZES ? localStorage.getItem(KEY) : 'M'; } catch {}
const phoneItself = matchMedia('(pointer:coarse)');
const px = (el, w, h) => { el.style.width = w + 'px'; el.style.height = h + 'px'; };

function fit() {
  const framed = !(phoneItself.matches && Math.min(innerWidth, innerHeight) <= 600), hash = location.hash === '#tv';
  const both = tv && !hash && framed && innerWidth >= 1000, only = hash || (tv && !both), was = root.classList.contains('tv-on');
  root.classList.toggle('framed', framed && !only); root.classList.toggle('tv-only', only); root.classList.toggle('tv-on', both || only);
  let left = innerWidth;
  if (framed && !only) {
    const [w, h] = SIZES[size], W = w + 2 * EDGE, H = h + 2 * EDGE, side = innerWidth >= 860;
    const k = Math.min(1, (innerHeight - 68 - (side ? 24 : 84)) / H, (innerWidth - (side ? 260 : 40)) / W);
    $('stage').classList.toggle('side', side);
    px($('phone'), W, H); $('phone').style.transform = `scale(${k})`; px($('slot'), W * k, H * k);
    $('sizes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === 'TV' ? both : b.value === size));
    $('zoom').textContent = Math.round(k * 100) + ' %';
    left = innerWidth - W * k - 112 - 2 * 36 - 48;
  } else for (const id of ['phone', 'slot']) $(id).removeAttribute('style');
  if (both || only) {
    const [W, H] = only ? [1280, 720] : [1312, 752], k = only ? Math.min(innerWidth / W, innerHeight / H) : Math.min(left / W, (innerHeight - 100) / H, 1);
    $('tvb').style.transform = `scale(${k})`; px($('tvslot'), W * k, H * k);
    if (!was) dispatchEvent(new Event('tv'));
  }
}
const toggle = () => { tv = !tv; fit(); };
$('sizes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.value === 'TV') return toggle();
  size = b.value; try { localStorage.setItem(KEY, size); } catch {} fit();
});
addEventListener('tv-toggle', toggle);
$('tvx').addEventListener('click', () => { tv = false; if (location.hash === '#tv') { location.hash = ''; location.reload(); } else fit(); });
const clock = () => { $('time').textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
clock(); setInterval(clock, 10000);
addEventListener('resize', fit); addEventListener('hashchange', fit); phoneItself.addEventListener('change', fit);
fit();
