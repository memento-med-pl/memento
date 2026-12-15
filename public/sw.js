// Service worker memento: tryb offline.
// - strona (HTML) i manifest: najpierw sieć, bez internetu – wersja z pamięci;
// - pliki aplikacji z unikalną nazwą (skrypty, czcionki, obrazki w _expo/ i assets/):
//   najpierw pamięć – nie zmieniają się, więc przy aktualizacji nie trzeba ich pobierać od nowa.
const CACHE = 'memento-v1';
const STATIC = 'memento-static';

const ROOT = new URL('./', self.registration.scope).href;

// Od razu zapamiętaj stronę startową – bez niej nie da się otworzyć aplikacji offline.
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE);
        await cache.add(new Request(ROOT, { cache: 'reload' }));
      } catch {
        // bez internetu – spróbujemy przy następnej wizycie
      }
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      // usuń stare wersje pamięci stron (pliki statyczne zostają)
      for (const key of await caches.keys()) if (key !== CACHE && key !== STATIC) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);

const isStatic = (url) => /\/(_expo|assets)\//.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  if (isStatic(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC);
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const navigate = req.mode === 'navigate';
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        // każda podstrona to ta sama aplikacja – świeża strona startowa do pamięci
        if (navigate && res.ok && url.href === ROOT) cache.put(ROOT, res.clone());
        return res;
      } catch {
        const cached = (await cache.match(req)) || (navigate ? await cache.match(ROOT) : undefined);
        return cached || Response.error();
      }
    })(),
  );
});
