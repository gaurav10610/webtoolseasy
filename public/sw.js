const CACHE_NAME = "webtoolseasy-v3";
const CACHED_PRESETS = [
  "/vendor/sql/sql-wasm.wasm",
  "/pdf.worker.min.mjs",
  "/favicon.svg",
  "/favicon.png",
  "/favicon_48.png",
  "/favicon_512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CACHED_PRESETS))
      .catch(() => Promise.resolve()),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache HTML pages, APIs, or zero-knowledge decryption pages
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname === "/s" ||
    url.pathname.startsWith("/s/")
  ) {
    return;
  }

  const isCacheCandidate =
    CACHED_PRESETS.includes(url.pathname) || url.pathname.startsWith("/icons/");

  if (!isCacheCandidate) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            cache.put(event.request, response.clone());
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
