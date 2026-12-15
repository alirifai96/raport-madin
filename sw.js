/* Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu.
   Panggilan ke Google Apps Script TIDAK pernah di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'raport-madin-1.2.0';
var ASET = ['./', './index.html', './css/style.css?v=1.2.0', './js/config.js?v=1.2.0', './js/ikon.js?v=1.2.0', './js/vendor/qrcode.js?v=1.2.0', './js/util.js?v=1.2.0',
  './js/api.js?v=1.2.0', './js/app.js?v=1.2.0', './js/hal-wali.js?v=1.2.0', './js/hal-admin.js?v=1.2.0', './js/cetak.js?v=1.2.0', './manifest.json', './img/logo-app.png', './img/logo-kop.jpg', './icons/favicon-48.png', './icons/apple-touch-icon.png',
  './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-700-normal.woff2',
  './fonts/amiri-arabic-400-normal.woff2', './fonts/amiri-arabic-700-normal.woff2', './icons/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).catch(function () { })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;            // GAS & Drive: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (ca) { ca.put('./index.html', c); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (ca) { ca.put(req, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});
