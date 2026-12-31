// MemoGraph: actualizacion automatica con estrategia Network First.
const CACHE = 'mg-network-first-v1';
const APP_FILES = [
  './',
  './MG.html',
  './manifest.webmanifest',
  './dygraph.min.js',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Guardar los recursos disponibles, sin bloquear la instalacion si falta alguno.
    await Promise.all(APP_FILES.map(async path => {
      try { await cache.add(new Request(path, { cache: 'reload' })); }
      catch (error) { console.warn('No se pudo guardar:', path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Evita que la cache HTTP impida comprobar cambios en GitHub Pages.
      const response = await fetch(request, { cache: 'no-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const home = await cache.match('./index.html');
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
