/* Peters Schach – Service Worker: eigene Dateien und Bibliotheken für Offline-Start merken.
   HTML wird "Netz zuerst" geladen, damit Updates sofort ankommen. */
var CACHE = 'schach-v44';
var LIB = 'schach-libs-1';
var LIBS = ['https://cdn.jsdelivr.net/npm/stockfish@10.0.2/src/stockfish.asm.js', 'https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js'];
var HUELLE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './drei.js?v=3'];
self.addEventListener('install', function (e) {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then(function (c) { return c.addAll(HUELLE); }),
    caches.open(LIB).then(function (c) { return Promise.all(LIBS.map(function (u) { return c.match(u).then(function (h) { return h || c.add(new Request(u, { mode: 'cors' })).catch(function () {}); }); })); })
  ]));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x.indexOf('schach-') === 0 && x !== CACHE && x !== LIB; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf('http') !== 0) return;
  var eigen = req.url.indexOf(self.registration.scope) === 0;
  var lib = /cdn\.jsdelivr\.net\/npm\/(chess\.js|stockfish|three@)/.test(req.url);
  if (!eigen && !lib) return;
  if (eigen && (req.mode === 'navigate' || /index\.html$|\/$/.test(req.url.split('?')[0]))) {
    e.respondWith(fetch(req).then(function (res) {
      var k = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', k); }); return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req.url).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok || res.type === 'opaque') { var k = res.clone(); caches.open(lib ? LIB : CACHE).then(function (c) { c.put(lib ? req.url : req, k); }); }
      return res;
    });
  }));
});
