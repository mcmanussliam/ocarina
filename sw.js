/* Opens the site from a saved copy, so it's instant and works offline. It then fetches the latest
   version and, if that's new, the page reloads. Add any new file to this list. */
const FILES = [
  './',
  'css/site.css',
  'fonts/instrument-sans.woff2',
  'favicon.png',
  'icons/icon-192.png',
  'site.webmanifest',
  'js/app.js',
  'js/audio.js',
  'js/backing.js',
  'js/capture.js',
  'js/ear.js',
  'js/fingering.js',
  'js/follow.js',
  'js/gl.js',
  'js/hands.js',
  'js/import.js',
  'js/lesson.js',
  'js/lessons.js',
  'js/maker.js',
  'js/notation.js',
  'js/ocarina.js',
  'js/pitch.js',
  'js/player.js',
  'js/ribbon.js',
  'js/shape.js',
  'js/songs.js',
  'js/store.js',
  'js/swipe.js',
  'js/tuner.js',
  'js/tuning.js',
  'js/ui.js',
];

/* addAll saves everything or nothing, so versions never mix. If this version is new, open pages hear. */
async function update() {
  const cache = await caches.open('ocarina'),
    version = async () => (await cache.match('js/app.js'))?.headers.get('last-modified');
  const before = await version();
  await cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })));
  if (before && before !== (await version()))
    for (const page of await self.clients.matchAll()) page.postMessage('updated');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(update());
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') event.waitUntil(update().catch(() => {}));
  event.respondWith(caches.match(event.request).then((saved) => saved ?? fetch(event.request)));
});
