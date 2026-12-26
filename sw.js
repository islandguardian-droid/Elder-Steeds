const CACHE_NAME = 'elder-steeds-v1.8.10';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with cache fallback; runtime-caches 200 OK responses (including ./assets/patrons/*.jpg
  // and ./assets/portraits/*.jpg) without caching 404s or failing SW install when optional art is not yet uploaded.
  const isOptionalArtAsset = url.pathname.includes('/assets/patrons/') || url.pathname.includes('/assets/portraits/');

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(cached => {
          if (cached) return cached;
          if (!isOptionalArtAsset && req.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        })
      )
  );
});
