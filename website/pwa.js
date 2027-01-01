// Installation, Offline-Betrieb und Updates der Webseite. Die Ansicht dazu steht in app.js (installView).
import { setPwa } from './app.js';
import { isIOS } from './ios.js';

const shared = location.hash.startsWith('#k='); // Link mit Anmerkungen: beim Start nicht neu laden
const alone = matchMedia('(display-mode: standalone)');
const installed = () => alone.matches || navigator.standalone === true;
const en = () => document.documentElement.lang === 'en';

setPwa({ installed: installed(), ios: isIOS(), prompt: null, offline: 'serviceWorker' in navigator ? 'load' : 'no' });
alone.addEventListener('change', () => setPwa({ installed: installed() }));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); setPwa({ prompt: async () => { setPwa({ prompt: null }); await e.prompt(); } }); });
addEventListener('appinstalled', () => { setPwa({ prompt: null }); navigator.storage?.persist?.(); });
if (installed()) navigator.storage?.persist?.(); // Spielstände nicht bei Platzmangel löschen

// Statusleiste in der Farbe des Designs
const meta = document.querySelector('meta[name=theme-color]'), screen = document.getElementById('screen');
const tint = () => { meta.content = getComputedStyle(screen).backgroundColor; };
setTimeout(tint, 500); document.addEventListener('click', () => setTimeout(tint, 500));

function offer(worker) { // Hinweis auf neue Version, im laufenden Spiel per CSS verborgen
  if (document.getElementById('upd')) return;
  const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>${en() ? 'New version' : 'Neue Version'}</span><button>${en() ? 'Load' : 'Laden'}</button>`;
  d.querySelector('button').onclick = () => take(worker);
  screen.append(d);
}
let asked = false;
const take = w => { asked = true; w.postMessage('go'); };
async function start() {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  const reg = await sw.register('sw.js', { updateViaCache: 'none' });
  if (reg.waiting && had) { if (shared) offer(reg.waiting); else take(reg.waiting); }
  const watch = w => w?.addEventListener('statechange', () => {
    if (w.state === 'installed' && sw.controller) offer(w);
    if (w.state === 'redundant' && !reg.active) setPwa({ offline: 'no' });
  });
  watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  await sw.ready; setPwa({ offline: 'ready' });
}
if ('serviceWorker' in navigator) start().catch(() => setPwa({ offline: navigator.serviceWorker.controller ? 'ready' : 'no' }));
