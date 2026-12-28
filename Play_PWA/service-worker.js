// ------------------------------------
// SERVICE WORKER PLAYBI
// ------------------------------------

const CACHE_NAME = 'playbi-v1';

const FILES_TO_CACHE = [
  './',
  './PlayBi.html',
  './manifest.json',
  './icono.png',
  './rblanco10min.mp3',
  './12K_15min.mp3'
];


// ------------------------------------
// INSTALACIÓN
// ------------------------------------

self.addEventListener('install', event => {

  event.waitUntil(

    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(FILES_TO_CACHE);
    })

  );

  self.skipWaiting();

});


// ------------------------------------
// ACTIVACIÓN
// ------------------------------------

self.addEventListener('activate', event => {

  event.waitUntil(

    caches.keys().then(keys => {

      return Promise.all(

        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))

      );

    })

  );

  self.clients.claim();

});


// ------------------------------------
// FUNCIONAMIENTO SIN INTERNET
// ------------------------------------

self.addEventListener('fetch', event => {

  if (event.request.method !== 'GET') return;

  event.respondWith(

    caches.match(event.request).then(response => {

      return response || fetch(event.request);

    })

  );

});