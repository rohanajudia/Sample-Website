// Offline cache: answers from the saved copy at once, then refreshes it in the background.
// Change VERSION with every release: the page then offers the update straight away.
// The name includes the folder, because other sites on the same address share cache storage.
const VERSION = '3';
const CACHE = 'gym-coach ' + self.registration.scope;
const FILES = [
  "fonts/barlow-condensed-800-italic.woff2",
  "./",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-180.png",
  "fonts/barlow-400.woff2",
  "fonts/barlow-500.woff2",
  "fonts/barlow-600.woff2",
  "fonts/barlow-700.woff2",
  "fonts/barlow-condensed-600.woff2",
  "fonts/barlow-condensed-700.woff2"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // Only the app itself is cached. Other pages, such as about/, load normally.
  const path = request.url.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (path.startsWith('about/') || path === 'about') return;
  const key = request.mode === 'navigate' ? './' : request;
  const fresh = fetch(request.mode === 'navigate' ? './' : request, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit || fresh));
});
