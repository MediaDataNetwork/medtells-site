const VERSION = "medtells-main-app-v1.1.4-mobile-app-label-brand-v3";
const SHELL = ["/assets/medtells-brand-v3.css","/assets/medtells-header-v3.png","/assets/medtells-symbol-v3.png","/assets/medtells-favicon-v3.png","/app/icon-brand-v3-192.png","/app/icon-brand-v3-512.png","/app/icon-brand-v3-maskable.png","/assets/public-contact.css","/app/","/app/app.css","/app/app.js","/app/manifest.webmanifest","/app/icon-192.png","/app/icon-512.png","/assets/family-care.webp"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL.map(url=>new Request(url,{cache:"reload"})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("medtells-main-app-") && key !== VERSION).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !SHELL.includes(url.pathname)) return;
  if (request.mode === "navigate" && url.pathname === "/app/") {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const saved = await cache.match("/app/");
      if (self.navigator.onLine === false && saved) return saved;
      try {
        const response = await fetch(request);
        if (response.ok) {
          // Complete the cache write before returning the navigation response.
          // Cache failures should not discard a valid online response.
          try { await cache.put("/app/", response.clone()); } catch (_) {}
        }
        return response;
      } catch (error) {
        if (saved) return saved;
        throw error;
      }
    })());
    return;
  }
  event.respondWith(caches.open(VERSION).then(cache => cache.match(url.pathname)).then(found => found || fetch(request)));
});
