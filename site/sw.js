/* Network first, cache as fallback: always fresh online, still works in a
   kitchen with no signal. No version number to bump. */
const CACHE = 'cookbook';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/styles.css', '/app.js', '/manifest.webmanifest'])).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(nav ? '/' : req, copy)); }
      return res;
    }).catch(() => caches.match(nav ? '/' : req).then(r => r || caches.match('/')))
  );
});
