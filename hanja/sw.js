// Stores every file of the game at the first visit, then serves them from the device.
const VERSION = '4068749676';
const CACHE = 'hanja7-' + VERSION;
const FILES = ["index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-512.png"];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) {
      if (await c.match(f)) continue;
      for (let t = 0; t < 3; t++) {
        try { const r = await fetch(f + (f.includes('?') ? '&' : '?') + 'v=' + VERSION, { cache: 'reload' }); if (r.ok) { await c.put(f, r); break; } } catch (err) { /* try again */ }
        if (t === 2) throw new Error('could not store ' + f);
      }
    }
    // the very first install takes over at once; later ones wait for the next start
    if (!self.registration.active) self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('hanja7-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  if (e.data === 'status' && e.ports && e.ports[0]) {
    (async () => {
      let have = 0;
      try { const c = await caches.open(CACHE); for (const f of FILES) if (await c.match(f)) have++; } catch (err) { /* */ }
      e.ports[0].postMessage({ version: VERSION, have, total: FILES.length });
    })();
  }
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const scope = new URL(self.registration.scope);
    let path = url.pathname.startsWith(scope.pathname) ? url.pathname.slice(scope.pathname.length) : url.pathname.replace(/^\//, '');
    if (path === '' || req.mode === 'navigate') path = 'index.html';
    const hit = await c.match(path, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch (err) { return req.mode === 'navigate' ? (await c.match('index.html')) : Response.error(); }
  })());
});
