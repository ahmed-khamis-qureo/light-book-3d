const VERSION = 'lightbook-v1';
const ASSETS = ['./', './index.html', './styles.css', './main.js', './book.js', './pages.js', './three.module.min.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => Promise.all(ASSETS.map((u) => fetch(u, { cache: 'reload' }).then((r) => { if (!r.ok) throw new Error(u); return c.put(u, r); }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', (e) => { const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => { const hit = await c.match(r, { ignoreSearch: true }); if (hit) return hit; try { return await fetch(r); } catch { return r.mode === 'navigate' ? c.match('./index.html') : Response.error(); } })); });
