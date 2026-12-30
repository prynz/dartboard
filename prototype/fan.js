// Kartenfächer: natives Wischen mit Einrasten, die Lage jeder Karte folgt aus der Scrollposition (--p = Abstand zur Mitte in Karten).
let seen = null; // zuletzt nach vorn geholte Karte, gilt bis zum Neuladen
const STEP = el => el.firstElementChild.offsetWidth;
const paint = el => {
  const c = el.scrollLeft / STEP(el), mid = seen = Math.round(c), dots = el.nextElementSibling.children;
  [...el.children].forEach((x, i) => {
    const p = i - c, a = Math.abs(p);
    x.style.cssText = `--p:${p.toFixed(3)};--a:${a.toFixed(3)};z-index:${20 - Math.round(a * 2)}`; x.classList.toggle('mid', i === mid); dots[i].className = i === mid ? 'on' : '';
  });
};
/** Nach jedem Zeichnen: neue Fächer auf den aktuellen Modus stellen, bestehende Lage wiederherstellen. */
export function fanSync(root) {
  const el = root.querySelector('.fs'); if (!el) return;
  if (!el.fan) { el.fan = true; el.scrollLeft = STEP(el) * (seen ?? el.parentNode.dataset.now); el.addEventListener('scroll', () => paint(el), { passive: true }); }
  paint(el);
}
/** true, wenn die Karte schon vorn liegt; sonst wird sie nach vorn geholt. */
export function fanPick(root, i, smooth) {
  const el = root.querySelector('.fs'); if (Math.round(el.scrollLeft / STEP(el)) === i) return true;
  el.scrollTo({ left: i * STEP(el), behavior: smooth ? 'smooth' : 'auto' }); return false;
}
/** Mit der Maus ziehen; Finger und Trackpad wischen von selbst. */
export function fanDrag(root) {
  let d = null;
  root.addEventListener('pointerdown', e => { const el = e.target.closest?.('.fs'); if (el && e.pointerType === 'mouse' && !e.button) d = { el, x: e.clientX, l: el.scrollLeft, k: el.getBoundingClientRect().width / el.offsetWidth || 1, on: false }; });
  addEventListener('pointermove', e => {
    if (!d) return; const m = (e.clientX - d.x) / d.k;
    if (!d.on && Math.abs(m) > 6) { d.on = true; d.el.classList.add('drag'); }
    if (d.on) d.el.scrollLeft = d.l - m * .7;
  });
  addEventListener('pointerup', () => {
    if (!d) return; const { el, on } = d; d = null; if (!on) return;
    const to = Math.round(el.scrollLeft / STEP(el)) * STEP(el); el.scrollTo({ left: to, behavior: 'smooth' });
    addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); // Loslassen ist kein Antippen
    setTimeout(() => el.classList.remove('drag'), 350);
  });
}
