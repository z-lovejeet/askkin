// AskKin site service worker: keeps the landing page and training demo pages usable offline
// (so "Wi-Fi off → Scam Shield still works" can be shown end to end). Network-first for pages,
// cache-first for hashed assets. Never touches cross-origin requests (Firebase, Gemini, etc.).
const CACHE = 'askkin-v1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/demo', '/demo/inbox', '/demo/kyc-update', '/demo/virus-alert']).catch(() => {}))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(async () => (await caches.match(e.request)) || (await caches.match(url.pathname.startsWith('/family') ? '/family/' : '/')) || Response.error()));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })));
  }
});
