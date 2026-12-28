const CACHE_NAME = 'rj-flix-v1.0.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/theme.css',
  './css/style.css',
  './css/components.css',
  './css/animation.css',
  './css/responsive.css',
  './js/database.js',
  './js/i18n.js',
  './js/player.js',
  './js/browser.js',
  './js/downloader.js',
  './js/tools.js',
  './js/app.js',
  './data/features.json',
  './data/platforms.json',
  './data/ai-websites.json',
  './data/github-projects.json',
  './data/languages.json',
  './assets/logo/rj-flix-logo.svg',
  './assets/icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          if (res.ok && event.request.url.startsWith(self.location.origin)) {
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
