/* Opens the site from a saved copy, so it's instant and works offline. After each visit it fetches the
   latest version, ready for next time. Add any new file to this list. */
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

/* addAll saves everything or nothing, so versions never mix. */
const update = async () =>
  (await caches.open('ocarina')).addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })));

self.addEventListener('install', (event) => event.waitUntil(update()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') event.waitUntil(update().catch(() => {}));
  event.respondWith(caches.match(event.request).then((saved) => saved ?? fetch(event.request)));
});
