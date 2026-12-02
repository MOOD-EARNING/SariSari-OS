const CACHE_NAME = "sarisari-os-v9";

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
  "./firebase.js",
  "./currency.js",
  "./i18n.js",
  "./i18n-tl.js",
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
  "./assets/icon-192.png"
];

// Install: cache each file separately so one missing file
// does not break the whole installation.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        FILES_TO_CACHE.map((file) =>
          cache.add(file).catch((error) => {
            console.warn("Not cached:", file, error);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

// Activate: remove old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

// Fetch: network first (so updates always arrive), cache as offline fallback
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Only handle same-origin files; let Firebase/Google requests pass through
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("./index.html");
          }
          return Response.error();
        })
      )
  );
});
