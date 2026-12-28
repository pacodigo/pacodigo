// ------------------------------------
// SERVICE WORKER PLAYBI
// ------------------------------------

const CACHE_NAME = 'playbi-v2';

const FILES_TO_CACHE = [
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
          .filter(key => key.startsWith('playbi-') &&
                         key !== CACHE_NAME)
          .map(key => caches.delete(key))

      );

    })

  );

  self.clients.claim();

});


// ------------------------------------
// REPRODUCCIÓN MP3 SIN INTERNET
// ------------------------------------

async function handleRangeRequest(request, response) {

  const rangeHeader = request.headers.get('range');

  if (!rangeHeader) return response;

  const buffer = await response.arrayBuffer();

  const total = buffer.byteLength;

  const match = rangeHeader.match(
    /^bytes=(\d*)-(\d*)$/
  );

  if (!match) {

    return new Response(null, {
      status: 416,
      headers: {
        'Content-Range': `bytes */${total}`
      }
    });

  }

  let start;
  let end;

  if (match[1] === '') {

    const suffix = Number(match[2]);

    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      return new Response(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${total}`
        }
      });
    }

    start = Math.max(0, total - suffix);
    end = total - 1;

  } else {

    start = Number(match[1]);

    end = match[2] === ''
      ? total - 1
      : Number(match[2]);

  }

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start >= total ||
    start > end
  ) {

    return new Response(null, {
      status: 416,
      headers: {
        'Content-Range': `bytes */${total}`
      }
    });

  }

  end = Math.min(end, total - 1);

  const chunk = buffer.slice(start, end + 1);

  return new Response(chunk, {

    status: 206,

    statusText: 'Partial Content',

    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(chunk.byteLength),
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes'
    }

  });

}


// ------------------------------------
// FUNCIONAMIENTO SIN INTERNET
// ------------------------------------

self.addEventListener('fetch', event => {

  if (event.request.method !== 'GET') return;

  event.respondWith(

    (async () => {

      const cachedResponse = await caches.match(
        event.request.url
      );

      if (cachedResponse) {

        if (event.request.headers.has('range')) {

          return handleRangeRequest(
            event.request,
            cachedResponse
          );

        }

        return cachedResponse;

      }

      return fetch(event.request);

    })()

  );

});