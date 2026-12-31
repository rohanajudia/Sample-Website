// Keeps the app working without signal. The build fills in VERSION and FILES.
// Each version has its own cache, so a page never mixes files from two versions.
const VERSION = '61849fcf52cb';
const FILES = [
  "./",
  "assets/main-DH_OST9d.js",
  "assets/Anatomy-DeupTSKh.js",
  "assets/BottomSheet-BAeyKHPF.js",
  "assets/Custom-kj5_xiMn.js",
  "assets/MuscleMap-CcaSSeFt.js",
  "assets/ProgressBarMarkTooltip-DibpvQG9.js",
  "assets/Review-Bc9k39_m.js",
  "assets/Tooltip-Y00U3r1I.js",
  "assets/barbell-BH8uN8D-.js",
  "assets/custom-BWG5tpG_.js",
  "assets/cutText-dSzEqoNv.js",
  "assets/draw-DvnUfoYT.js",
  "assets/gpu-wl8EZbhB.js",
  "assets/library-DF-BhBs5.js",
  "assets/mannequin-vL18Q4s2.js",
  "assets/model-9r0LlSYs.js",
  "assets/rolldown-runtime-BLXQ4ufn.js",
  "assets/saved-Djkuv_Z6.js",
  "assets/useTooltip-ByPZYmye.js",
  "assets/aside-nIA69V98.webp",
  "assets/library-CZUtCvYr.css",
  "assets/lit-STjH2gUY.webp",
  "assets/main-CVyeu8Dp.css",
  "assets/muscles-DYl8uHup.glb",
  "assets/plain-DqIWcQHc.webp",
  "assets/thumb-C5z-2uOt.webp",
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

// The name of a file in assets/ changes with its content, and fonts never change, so any copy already on the phone is right.
const keep = async (cache, file) => {
  const lasting = /^(assets|fonts)\//.test(file), old = lasting && (await caches.match(file));
  return old ? cache.put(file, old) : cache.add(new Request(file, { cache: lasting ? 'default' : 'reload' }));
};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => keep(c, f)))).then(() => self.skipWaiting()));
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
// Tapping a notification opens the app, or brings it forward if it is already open.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const screen = e.notification.tag === 'rest' ? '#workout' : '#train';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => {
    const app = open.find((c) => c.url.startsWith(self.registration.scope) && !c.url.startsWith(`${self.registration.scope}about`));
    return app ? app.focus() : self.clients.openWindow(self.registration.scope + screen);
  }));
});
