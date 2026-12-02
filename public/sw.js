/* GradXThon booth service worker: caches static assets so the kiosk survives Wi-Fi drops.
   Never caches API responses or photos. */
const VERSION = "gx-v2";
const PRECACHE = [
  "/", "/booth/male.webp", "/booth/female.webp", "/booth/male-stripes.webp", "/booth/female-stripes.webp",
  "/booth/ghutra-tex.png", "/booth/hijab-tex.png",
  "/brand/crowd-land.jpg", "/brand/crowd-port.jpg", "/brand/kfupm.png", "/brand/sac.png",
  "/brand/shard1.webp", "/brand/shard2.webp", "/brand/shard3.webp",
  "/fonts/alexandria-arabic-400-normal.woff2", "/fonts/alexandria-arabic-600-normal.woff2",
  "/fonts/alexandria-arabic-700-normal.woff2", "/fonts/alexandria-arabic-800-normal.woff2",
  "/fonts/alexandria-arabic-900-normal.woff2", "/fonts/dm-sans-latin-800-italic.woff2",
  "/icons/icon-192.png", "/manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/p/") || url.pathname.startsWith("/r") || url.pathname.startsWith("/admin")) return;

  // Static build assets and brand files: cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/booth/") || url.pathname.startsWith("/fonts/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })),
    );
    return;
  }

  // Pages: network first, cached copy when offline.
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      }).catch(() => caches.match(e.request).then((hit) => hit || caches.match("/"))),
    );
  }
});
