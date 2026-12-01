const CACHE_NAME = "sarisari-os-v3";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./auth.html",
  "./dashboard.html",
  "./products.html",
  "./sales.html",
  "./sales-history.html",
  "./receipt.html",
  "./customers.html",
  "./debts.html",
  "./expenses.html",
  "./reports.html",
  "./about.html",
  "./contact.html",
  "./terms.html",
  "./privacy.html",
  "./style.css",
  "./app.js",
  "./firebase-config.js",
  "./auth.js",
  "./dashboard.js",
  "./products.js",
  "./sales.js",
  "./sales-history.js",
  "./receipt.js",
  "./customers.js",
  "./debts.js",
  "./expenses.js",
  "./reports.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

// Install: Cache core app files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate: Clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch: Serve from cache first, fallback to network
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          if (
            !networkResponse ||
            networkResponse.status !== 200 ||
            networkResponse.type !== "basic"
          ) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return networkResponse;
        })
        .catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
