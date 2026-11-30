const CACHE='korea-trip-shell-v2';
const SHELL=['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./icons/rabbit-192.png','./icons/rabbit-512.png','./icons/rabbit-180.png','./icons/rabbit-maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('korea-trip-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
  // Only cache the public UI shell. Never cache Firebase data/auth traffic or config.
  const known=SHELL.some(p=>new URL(p,self.registration.scope).href===u.href);
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(new URL('./index.html',self.registration.scope).href)));return;}
  if(!known)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match(e.request)));
});
