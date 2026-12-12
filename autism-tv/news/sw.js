const cacheName = 'agn-newsroom-edition-20261212-v6-mobile-app-label';
const assets = ["/assets/public-contact.css","/assets/autism-pwa-access.css",'./','./site.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./briefing.jpg','./briefing-voice.vtt'];
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('agn-newsroom-') && key !== cacheName).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !assets.some(path => new URL(path,self.registration.scope).href === event.request.url)) return;
  event.respondWith(fetch(event.request).catch(() => caches.open(cacheName).then(cache => cache.match(event.request))));
});
