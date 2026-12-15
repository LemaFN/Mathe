/* Service Worker: macht die Seite als App offline nutzbar.
 * Online wird immer die neueste Fassung geladen (Netz zuerst); ohne Netz kommt die zuletzt gesehene Fassung.
 * Seiten und Bilder, die du einmal geöffnet hast, bleiben so auch ohne Internet erreichbar.
 * Das Heft selbst liegt ohnehin auf dem Gerät und wird später mit dem Konto abgeglichen. */
'use strict';
var VERSION = 'mathe-app-v3';
var KERN = ['gliederung.html', 'index.html', 'blatt.html', 'datenschutz-heft.html', 'thema.js', 'pwa.js', 'mobile.js', 'mobile.css',
  'suche.js', 'algebra.js', 'rechner.js', 'formen.js', 'heft-sync.js', 'manifest.webmanifest',
  'aufgabe-neu.html', 'aufgabe-eigene.html', 'eigene-aufgaben.js', 'eigene.css', 'fortschritt.js',
  'app-icons/icon-192.png', 'app-icons/icon-512.png', 'app-icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(KERN.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (namen) {
    return Promise.all(namen.filter(function (n) { return n !== VERSION; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

function offlineSeite() {
  var html = '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Offline</title><body style="font-family:Arial,sans-serif;max-width:32em;margin:3em auto;padding:0 1em">' +
    '<h1>Keine Verbindung</h1><p>Diese Seite hast du noch nicht geöffnet, als du online warst, deshalb ist sie nicht gespeichert.</p>' +
    '<p><a href="gliederung.html">Zur Gliederung</a> · <a href="blatt.html">Zum Heft</a></p></body></html>';
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function netzZuerst(req) {
  return caches.open(VERSION).then(function (cache) {
    var netz = fetch(req).then(function (r) {
      if (r && r.ok && r.type === 'basic') cache.put(req, r.clone());
      return r;
    });
    var frist = new Promise(function (_, nein) { setTimeout(nein, 5000); });
    return Promise.race([netz, frist]).catch(function () {
      return cache.match(req, { ignoreSearch: true }).then(function (c) {
        if (c) { netz.catch(function () {}); return c; }
        return netz.catch(function () { return req.mode === 'navigate' ? offlineSeite() : Response.error(); });
      });
    });
  });
}

function cacheZuerst(req) {
  return caches.open(VERSION).then(function (cache) {
    return cache.match(req).then(function (c) {
      if (c) return c;
      return fetch(req).then(function (r) {
        if (r && r.ok && r.type === 'basic') cache.put(req, r.clone());
        return r;
      });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  var bild = /\.(png|jpe?g|gif|webp|svg|ico|woff2?|ttf)$/i.test(url.pathname);
  e.respondWith(bild ? cacheZuerst(req) : netzZuerst(req));
});
