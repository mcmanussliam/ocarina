/* Keeps the site working without a connection. Files come from the network when there is one, so a new
   version shows up straight away, and from the saved copy when there isn't. */
const CACHE = 'ocarina';
const FILES = [
  './',
  'css/site.css',
  'fonts/instrument-sans.woff2',
  'site.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  ...[
    'music',
    'songs',
    'ocarina',
    'audio',
    'capture',
    'store',
    'ui',
    'keys',
    'models',
    'lessons',
    'player',
    'lesson',
    'maker',
    'app',
    'model',
    'lib/three.module.min',
  ].map((f) => `js/${f}.js`),
];

self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const saved = () =>
    caches
      .match(request, { ignoreSearch: true })
      .then((r) => r || (request.mode === 'navigate' ? caches.match('./') : undefined));
  const fresh = fetch(request).then((r) => {
    if (r.ok) {
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
    }
    return r;
  });
  /* on a very slow connection, don't wait more than three seconds if there is a saved copy */
  const slow = new Promise((done) => setTimeout(done, 3000)).then(saved).then((r) => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
