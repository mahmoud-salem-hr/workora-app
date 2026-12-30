// Service worker: تنبيهات + تخزين هيكل التطبيق عشان يفتح من غير نت.
// workora66: logo inlined in code (mirror logo.svg was 404); shell assets below must ship in every deploy package.
// workora64: cache bust — old shell (fixed-header CSS) must never be served again.
const CACHE="attendance-shell-workora77";
const SHELL=["./","index.html","app.js?v=workora77","config.js?v=workora77","manifest.webmanifest","logo.svg","workora-icon-192.png","workora-icon-512.png","workora-apple-touch-icon.png","favicon-32.png","favicon.ico"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  const isShell=url.origin===self.location.origin&&(
    event.request.mode==="navigate"||
    /\/(index\.html|app\.js|config\.js|sw\.js|manifest\.webmanifest)$/.test(url.pathname));
  // App shell: network-first with no-store so a new deploy (e.g. header CSS)
  // reaches the phone immediately; cache is only an offline fallback.
  const req=isShell?new Request(event.request,{cache:"no-store"}):event.request;
  event.respondWith(
    fetch(req).then(res=>{
      if(isShell&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(event.request,copy)).catch(()=>{});}
      return res;
    }).catch(()=>caches.match(event.request,{ignoreSearch:true}).then(hit=>hit||caches.match("index.html")))
  );
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const client of list){if("focus" in client)return client.focus();}
    return clients.openWindow("./");
  }));
});
