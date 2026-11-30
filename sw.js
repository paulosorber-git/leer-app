// Service worker: bewaart de app op het apparaat zodat hij zonder internet werkt.
// Verhoog VERSIE bij elke nieuwe uitgave, dan haalt de app de nieuwe bestanden op.
const VERSIE = 'leer-app-v0.4.0';
const APP = [
  './', './index.html', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-512.png',
  './css/app.css',
  './js/main.js', './js/dom.js', './js/engine.js', './js/rekenen-g3.js', './js/store.js',
  './js/speech.js', './js/sticker.js', './js/visual.js', './js/lezen-g3.js', './js/plaatjes.js',
  './js/rekenen-g5.js', './js/spelling-g5.js', './js/kaart-nl.js', './js/topo-g5.js',
  './js/kaart-eu.js', './js/europa.js', './js/vlaggen.js', './js/kaart-ui.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIE).then((c) => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSIE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(VERSIE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
      return hit || net;
    })
  );
});
