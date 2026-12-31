// Keeps the app working without signal. The build fills in VERSION and FILES.
// Each version has its own cache, so a page never mixes files from two versions.
const VERSION = '13849d371ce4';
const FILES = [
  "./",
  "assets/index-DxKpjRCq.js",
  "assets/index-FRu6D4pd.css",
  "manifest.webmanifest",
  "icons/apple-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "fonts/barlow-400.woff2",
  "fonts/barlow-500.woff2",
  "fonts/barlow-600.woff2",
  "fonts/barlow-700.woff2",
  "fonts/barlow-condensed-600.woff2",
  "fonts/barlow-condensed-700.woff2",
  "fonts/barlow-condensed-800-italic.woff2"
];
// The name includes the folder, because other sites on the same address share cache storage.
const PREFIX = 'gym-coach ' + self.registration.scope;
const CACHE = PREFIX + ' ' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // Only the app itself is kept. Other pages, such as about/, load normally.
  const path = request.url.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (path.startsWith('about/') || path === 'about') return;
  const key = request.mode === 'navigate' ? './' : request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit || fetch(request)));
});
