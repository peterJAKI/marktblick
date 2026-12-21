/* Peters Schach – Service Worker: eigene Dateien und Bibliotheken für Offline-Start merken.
   HTML wird "Netz zuerst" geladen, damit Updates sofort ankommen. */
var CACHE = 'schach-v25';
var HUELLE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(HUELLE); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x.indexOf('schach-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf('http') !== 0) return;
  var eigen = req.url.indexOf(self.registration.scope) === 0;
  var lib = /cdn\.jsdelivr\.net\/npm\/(chess\.js|stockfish)/.test(req.url);
  if (!eigen && !lib) return;
  if (eigen && (req.mode === 'navigate' || /index\.html$|\/$/.test(req.url.split('?')[0]))) {
    e.respondWith(fetch(req).then(function (res) {
      var k = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', k); }); return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      var k = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, k); }); return res;
    });
  }));
});
