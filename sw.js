// Troque o número a cada versão para descartar caches antigos.
const V='dvd-studio-v2',F=['./','index.html','three.min.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});

// Rede primeiro (sempre pega a versão nova); o cache só entra quando não há internet.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==location.origin)return;
  e.respondWith(
    fetch(e.request,{cache:'no-cache'}).then(n=>{
      if(n.ok){const c=n.clone();caches.open(V).then(x=>x.put(e.request,c))}
      return n;
    }).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html')))
  );
});
