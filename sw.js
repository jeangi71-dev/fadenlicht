// Hält das Spiel ohne Netz spielbar: beim ersten Besuch wird alles abgelegt,
// danach zuerst aus dem Netz geladen und sonst aus dem Zwischenspeicher.
const NAME = 'fadenlicht-2';
const DATEIEN = [
  './', 'index.html', 'stil.css', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'js/haupt.js', 'js/sim.js', 'js/zeichnen.js', 'js/ton.js',
  'schrift/fraunces-latin-wght-normal.woff2', 'schrift/nunito-latin-wght-normal.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((antwort) => {
      if (antwort.ok) {
        const kopie = antwort.clone();
        e.waitUntil(caches.open(NAME).then((c) => c.put(e.request, kopie)));
      }
      return antwort;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
