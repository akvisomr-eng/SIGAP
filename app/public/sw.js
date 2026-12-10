// SIGAP 2029 — service worker offline (gratis, tanpa dependensi)
// Strategi: HTML = network-first (selalu ambil versi terbaru bila online);
// aset ber-hash (/assets/*) = cache-first (aman, nama berubah tiap build);
// selebihnya = network-first dengan fallback cache.
const CACHE = 'sigap-2029-v2';
const CORE = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // jangan cache Supabase / eksternal

  const isNav = req.mode === 'navigate' || req.destination === 'document';
  const isHashedAsset = /\/assets\//.test(url.pathname);

  if (isHashedAsset) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) { const clone = res.clone(); caches.open(CACHE).then((c) => c.put(req, clone)); }
      return res;
    })));
    return;
  }
  // HTML & lainnya: network-first
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (isNav ? caches.match('./') : Response.error())))
  );
});
