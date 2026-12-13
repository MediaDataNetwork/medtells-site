const VERSION='medtells-autism-hub-v15-autism-360-find-phone';const ROOT='/autism-hub/';const SHELL=["/autism-hub/find-phone/","/autism-hub/classroom/","/autism-hub/classroom/classroom.js","/autism-hub/assets/medtells-v2.webp","/assets/medtells-brand-v3.css","/assets/globe-background.css","/assets/medtells-globe.webp","/autism-hub/icon-brand-v3-apple.png","/assets/medtells-header-v3.png","/assets/medtells-symbol-v3.png","/assets/medtells-favicon-v3.png","/autism-hub/icon-brand-v3-192.png","/autism-hub/icon-brand-v3-512.png","/autism-hub/icon-brand-v3-maskable.png","/assets/public-contact.css","/autism-hub/","/autism-hub/everyday/","/autism-hub/resources/","/autism-hub/senior/","/autism-hub/child/","/autism-hub/teen-tween/","/autism-hub/organization/","/autism-hub/anyone/","/autism-hub/all-services/","/autism-hub/privacy/","/autism-hub/status/","/autism-hub/account/","/autism-hub/help/","/autism-hub/maps/","/autism-hub/activation/","/autism-hub/parents/","/autism-hub/link/","/autism-hub/senior/setup/","/autism-hub/child/setup/","/autism-hub/teen-tween/setup/","/autism-hub/organization/setup/","/autism-hub/anyone/setup/","/autism-hub/senior/games/","/autism-hub/child/games/","/autism-hub/teen-tween/games/","/autism-hub/assets/app.js","/autism-hub/assets/catalog.js","/autism-hub/assets/parents.js","/autism-hub/assets/style.css","/autism-hub/assets/accessibility.js","/autism-hub/assets/accessibility.css","/autism-hub/manifest.webmanifest","/autism-hub/icon.svg","/assets/family-care.webp"];self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('medtells-autism-hub-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!SHELL.includes(u.pathname)||u.search)return;
if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match(u.pathname).then(x=>x||caches.match(ROOT))));return;}
e.respondWith(caches.match(u.pathname).then(hit=>hit||fetch(r)));});
self.addEventListener('message',event=>{
 if(event.data!=='autism-hub-cache-status'||!event.ports[0])return;
 event.waitUntil((async()=>{
  const port=event.ports[0];
  try{
   const cache=await caches.open(VERSION);
   const keys=new Set((await cache.keys()).map(r=>new URL(r.url).pathname));
   port.postMessage({ready:SHELL.every(path=>keys.has(path)),count:SHELL.length});
  }catch{port.postMessage({ready:false})}
 })());
});
