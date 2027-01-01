// Hält die ganze App auf dem Gerät vor. tools/site.sh setzt VERSION und FILES davor; ändert sich eine Datei, ändert sich VERSION.
const CACHE = 'wurflinie-' + VERSION;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  // Eigene Adresse je Version, damit kein Zwischenspeicher alte und neue Dateien mischt
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    await c.put(f === 'index.html' ? './' : f, r);
  }));
})().catch(async err => { await caches.delete(CACHE); throw err; })));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('wurflinie-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = u.pathname.slice(base.pathname.length);
  e.respondWith(caches.open(CACHE).then(c => c.match(f === '' || f === 'index.html' ? './' : base.pathname + f)).then(r => r || fetch(e.request)));
});
