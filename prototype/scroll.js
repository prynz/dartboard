// Scrollen: Elemente blenden unten ein und oben aus, die Navigation weicht beim Runterscrollen.
// Das Ein- und Ausblenden macht der Browser selbst (index.html, animation-timeline). Ältere Browser bekommen es von hier.
const NATIVE = CSS.supports('animation-timeline:view()') && CSS.supports('animation-range:entry 0% entry min(100%,140px)');
const PARTS = '.page>:not(.mg,.hero,.fan,.ban),.mg:not(.demo)>*', IN = 140, OUT = 120, calm = matchMedia('(prefers-reduced-motion:reduce)');
/** Sichtbarkeit von -1 (noch unter dem Rand) über 0 (ganz da) bis 1 (oben hinaus). y = Abstand zur Oberkante des Ausschnitts. */
export const phase = (y, h, view) => {
  const a = Math.min(1, Math.max(0, (view - y) / Math.min(h, IN))), b = Math.min(1, Math.max(0, 1 - (y + h) / Math.min(h, OUT)));
  return a < 1 ? a - 1 : b;
};
/** Soll die Navigation weichen? s = {y, sum, down}: letzte Position, Weg in eine Richtung, Zustand. */
export function steer(s, y, max) {
  const d = y - s.y; s.y = y; s.sum = Math.sign(d) === Math.sign(s.sum) ? s.sum + d : d;
  if (y < 60 || y > max - 24) s.down = false; else if (s.sum > 28) s.down = true; else if (s.sum < -14) s.down = false;
  return s.down;
}
export function scrolling(app) {
  let st = null, page = null, wait = 0; const run = new WeakMap();
  const paint = () => {
    wait = 0; const p = app.querySelector('.page'); if (!p || NATIVE || calm.matches || p.scrollHeight <= p.clientHeight) return;
    const r = p.getBoundingClientRect(), k = r.height / p.offsetHeight || 1;
    for (const el of p.querySelectorAll(PARTS)) {
      const old = run.get(el); let y = 0; for (let e = el; e && e !== p && e !== p.offsetParent; e = e.offsetParent) y += e.offsetTop;
      if (getComputedStyle(p).position === 'static') y -= p.offsetTop;
      const f = phase(y - p.scrollTop, el.offsetHeight, p.clientHeight);
      if (!f || !k) { old?.cancel(); run.delete(el); continue; }
      const a = old || el.animate([{ opacity: 0, scale: .95, translate: '0 28px' }, { opacity: 1, scale: 1, translate: '0 0' }, { opacity: 0, scale: .93, translate: '0 0' }], { duration: 1000, fill: 'both' });
      a.pause(); a.currentTime = 500 + f * 499; run.set(el, a);
    }
  };
  app.addEventListener('scroll', e => {
    const p = e.target; if (!p.classList?.contains('page')) return;
    if (p !== page) { page = p; st = { y: 0, sum: 0, down: false }; }
    app.classList.toggle('down', steer(st, p.scrollTop, p.scrollHeight - p.clientHeight)); wait ||= requestAnimationFrame(paint);
  }, { capture: true, passive: true });
  /** Nach jedem Zeichnen aufrufen. */
  return () => { const p = app.querySelector('.page'); if (p !== page || !p?.scrollTop) { page = null; app.classList.remove('down'); } wait ||= requestAnimationFrame(paint); };
}
