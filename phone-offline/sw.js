var CACHE = "gabis-cube-offline-v1";
var PRECACHE = [
  "./",
  "./apple-touch-icon.png",
  "./favicon.svg",
  "./index.html",
  "./oll2.js",
  "./styles.css",
  "./fonts/fa-solid-900.woff2",
  "./fonts/fonts.css",
  "./fonts/roboto-slab-latin-ext.woff2",
  "./fonts/roboto-slab-latin.woff2",
  "./svg-cache/f2l/both-1.svg",
  "./svg-cache/f2l/both-2.svg",
  "./svg-cache/f2l/both-3.svg",
  "./svg-cache/f2l/both-4.svg",
  "./svg-cache/f2l/both-5.svg",
  "./svg-cache/f2l/cis-1.svg",
  "./svg-cache/f2l/cis-2.svg",
  "./svg-cache/f2l/cis-3.svg",
  "./svg-cache/f2l/cis-4.svg",
  "./svg-cache/f2l/cis-5.svg",
  "./svg-cache/f2l/cis-6.svg",
  "./svg-cache/f2l/conn-1.svg",
  "./svg-cache/f2l/conn-10.svg",
  "./svg-cache/f2l/conn-2.svg",
  "./svg-cache/f2l/conn-3.svg",
  "./svg-cache/f2l/conn-4.svg",
  "./svg-cache/f2l/conn-5.svg",
  "./svg-cache/f2l/conn-6.svg",
  "./svg-cache/f2l/conn-7.svg",
  "./svg-cache/f2l/conn-8.svg",
  "./svg-cache/f2l/conn-9.svg",
  "./svg-cache/f2l/cw-down-1.svg",
  "./svg-cache/f2l/cw-down-2.svg",
  "./svg-cache/f2l/cw-down-3.svg",
  "./svg-cache/f2l/cw-down-4.svg",
  "./svg-cache/f2l/cw-down-5.svg",
  "./svg-cache/f2l/cw-down-6.svg",
  "./svg-cache/f2l/cw-left-1.svg",
  "./svg-cache/f2l/cw-left-2.svg",
  "./svg-cache/f2l/cw-left-3.svg",
  "./svg-cache/f2l/cw-left-4.svg",
  "./svg-cache/f2l/cw-left-5.svg",
  "./svg-cache/f2l/cw-left-6.svg",
  "./svg-cache/f2l/cw-right-1.svg",
  "./svg-cache/f2l/cw-right-2.svg",
  "./svg-cache/f2l/cw-right-3.svg",
  "./svg-cache/f2l/cw-right-4.svg",
  "./svg-cache/f2l/cw-right-5.svg",
  "./svg-cache/f2l/cw-right-6.svg",
  "./svg-cache/f2l/disc-1.svg",
  "./svg-cache/f2l/disc-10.svg",
  "./svg-cache/f2l/disc-2.svg",
  "./svg-cache/f2l/disc-3.svg",
  "./svg-cache/f2l/disc-4.svg",
  "./svg-cache/f2l/disc-5.svg",
  "./svg-cache/f2l/disc-6.svg",
  "./svg-cache/f2l/disc-7.svg",
  "./svg-cache/f2l/disc-8.svg",
  "./svg-cache/f2l/disc-9.svg",
  "./svg-cache/f2l/easy-left-insert.svg",
  "./svg-cache/f2l/easy-left-pair.svg",
  "./svg-cache/f2l/easy-right-insert.svg",
  "./svg-cache/f2l/easy-right-pair.svg",
  "./svg-cache/f2l/eis-1.svg",
  "./svg-cache/f2l/eis-2.svg",
  "./svg-cache/f2l/eis-3.svg",
  "./svg-cache/f2l/eis-4.svg",
  "./svg-cache/f2l/eis-5.svg",
  "./svg-cache/f2l/eis-6.svg",
  "./svg-cache/f2l/ew-left-1.svg",
  "./svg-cache/f2l/ew-left-2.svg",
  "./svg-cache/f2l/ew-left-3.svg",
  "./svg-cache/f2l/ew-left-4.svg",
  "./svg-cache/f2l/ew-left-5.svg",
  "./svg-cache/f2l/ew-left-6.svg",
  "./svg-cache/f2l/ew-right-1.svg",
  "./svg-cache/f2l/ew-right-2.svg",
  "./svg-cache/f2l/ew-right-3.svg",
  "./svg-cache/f2l/ew-right-4.svg",
  "./svg-cache/f2l/ew-right-5.svg",
  "./svg-cache/f2l/ew-right-6.svg",
  "./svg-cache/f2l/ew-up-1.svg",
  "./svg-cache/f2l/ew-up-2.svg",
  "./svg-cache/f2l/ew-up-3.svg",
  "./svg-cache/f2l/ew-up-4.svg",
  "./svg-cache/f2l/ew-up-5.svg",
  "./svg-cache/f2l/ew-up-6.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then(function (hit) {
      if (hit) return hit;
      return fetch(event.request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      });
    })
  );
});