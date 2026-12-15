// Service worker memento: tryb offline – zapamiętuje pliki aplikacji
// (najpierw sieć, a bez internetu wersja z pamięci).
const CACHE = 'memento-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      // usuń stare wersje pamięci
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        const cached =
          (await cache.match(req)) ||
          (req.mode === 'navigate' ? await cache.match(new URL('./', self.registration.scope).href) : undefined);
        return cached || Response.error();
      }
    })(),
  );
});
