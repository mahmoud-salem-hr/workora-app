// WORKORA one-link migration service worker.
// Precaches the redirect + same-origin legacy rescue shell, then removes
// old mirror caches. It never touches localStorage or IndexedDB, where
// offline queues, auth persistence, and Firestore pending writes live.
const CACHE = 'workora-one-link-v1';
const SHELL = [
  './',
  'index.html',
  '404.html',
  'migration.js?v=one-link-1',
  'legacy-rescue.js?v=one-link-1',
  'manifest.webmanifest',
  'logo.svg',
  'workora-icon-192.png',
  'workora-icon-512.png',
  'workora-apple-touch-icon.png',
  'favicon-32.png',
  'favicon.ico',
  'legacy/',
  'legacy/index.html',
  'legacy/app.js?v=workora77',
  'legacy/config.js?v=workora77',
  'legacy/manifest.webmanifest',
  'legacy/logo.svg',
  'legacy/workora-icon-192.png',
  'legacy/workora-icon-512.png',
  'legacy/workora-apple-touch-icon.png',
  'legacy/favicon-32.png',
  'legacy/favicon.ico'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isShell = event.request.mode === 'navigate' ||
    /\/(index\.html|404\.html|app\.js|config\.js|migration\.js|legacy-rescue\.js|sw\.js|manifest\.webmanifest)$/.test(url.pathname);
  const request = isShell ? new Request(event.request, { cache: 'no-store' }) : event.request;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (isShell && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const hit = await caches.match(event.request, { ignoreSearch: true });
        if (hit) return hit;
        if (event.request.mode === 'navigate') {
          if (url.pathname.includes('/legacy/')) {
            return (await caches.match('legacy/index.html')) || caches.match('index.html');
          }
          return caches.match('index.html');
        }
        return Response.error();
      })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow('https://attendance-app-ba9aa.web.app/'));
});
