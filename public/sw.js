// Service worker memento:
// 1) tryb offline – zapamiętuje pliki aplikacji (najpierw sieć, potem pamięć),
// 2) dodaje nagłówki „cross-origin isolation”, których wymaga baza SQLite w przeglądarce
//    (zwykłe hostingi, np. GitHub Pages, nie pozwalają ich ustawić).
const CACHE = 'memento-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function withIsolation(response) {
  if (!response || response.status === 0 || response.type === 'opaque') return response;
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return withIsolation(res);
      } catch {
        const cached =
          (await cache.match(req)) ||
          (req.mode === 'navigate' ? await cache.match(new URL('./', self.registration.scope).href) : undefined);
        return cached ? withIsolation(cached) : Response.error();
      }
    })(),
  );
});
