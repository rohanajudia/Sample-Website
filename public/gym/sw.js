// Keeps the app working without signal. The build fills in VERSION and FILES.
// Each version has its own cache, so a page never mixes files from two versions.
const VERSION = '08397fae1b1f';
const FILES = [
  "./",
  "assets/main-iWWpvpD-.js",
  "assets/Anatomy-DF6EyLNt.js",
  "assets/BottomSheet-BAeyKHPF.js",
  "assets/Custom-BGsgjPDs.js",
  "assets/MuscleMap-CsCl2n8n.js",
  "assets/ProgressBarMarkTooltip-DibpvQG9.js",
  "assets/Review-B3E9Qa82.js",
  "assets/Tooltip-Y00U3r1I.js",
  "assets/barbell-BH8uN8D-.js",
  "assets/custom-Nff0adQr.js",
  "assets/cutText-dSzEqoNv.js",
  "assets/gpu-wl8EZbhB.js",
  "assets/library-DF-BhBs5.js",
  "assets/mannequin-vL18Q4s2.js",
  "assets/model-9r0LlSYs.js",
  "assets/rolldown-runtime-BLXQ4ufn.js",
  "assets/saved-HrPRLBTj.js",
  "assets/useTooltip-ByPZYmye.js",
  "assets/workouts-D0dkvRXQ.js",
  "assets/aside-nIA69V98.webp",
  "assets/library-CZUtCvYr.css",
  "assets/lit-STjH2gUY.webp",
  "assets/main-XSSzkTWR.css",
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
// The exercise pictures have a cache of their own, which stays when only the app changes.
const PICTURES = PREFIX + ' pictures 383b7fdf0310';

// The name of a file in assets/ changes with its content, and fonts never change, so any copy already on the phone is right.
const keep = async (cache, file) => {
  const lasting = /^(assets|fonts)\//.test(file), old = lasting && (await caches.match(file));
  return old ? cache.put(file, old) : cache.add(new Request(file, { cache: lasting ? 'default' : 'reload' }));
};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => keep(c, f)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE && n !== PICTURES).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
// A picture is kept from the first time it is seen.
const picture = async (request) => {
  const cache = await caches.open(PICTURES), hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const answer = await fetch(request);
  if (answer.ok) await cache.put(request, answer.clone()).catch(() => {}); // no room left: it is still shown
  return answer;
};
// The app also asks for the ones its workouts need, so that they are there without signal.
self.addEventListener('message', (e) => {
  const { scope } = self.registration, asked = Array.isArray(e.data?.pictures) ? e.data.pictures : [];
  e.waitUntil((async () => {
    const cache = await caches.open(PICTURES), had = new Set((await cache.keys()).map((r) => r.url));
    const left = asked.map((f) => new URL(f, scope).href).filter((url) => url.startsWith(`${scope}pictures/`) && !had.has(url));
    // A few at a time, so that what is on the screen comes first. After a failure the next start goes on.
    const some = async () => { for (let url; (url = left.shift()); ) { const answer = await fetch(url); if (!answer.ok) return; await cache.put(url, answer); } };
    await Promise.all([some(), some(), some()]).catch(() => {});
  })());
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // Only the app itself is kept. Other pages, such as about/, load normally.
  const path = request.url.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (path.startsWith('about/') || path === 'about') return;
  if (path.startsWith('pictures/')) { e.respondWith(picture(request)); return; }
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
