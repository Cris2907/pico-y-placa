self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('via-pico-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin||!files.includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    try{
      const response=await fetch(event.request);
      if(response.status>=500)return await cache.match(url.pathname)||response;
      if(response.ok&&!url.search){
        // A storage quota failure must not discard a working network response.
        try{
          const json=url.pathname.endsWith('/rotations.json');
          const data=json?await response.clone().json():null;
          if(!json||['Medellín','Bogotá','Cali'].every(city=>data?.[city]?.end))
            await cache.put(url.pathname,response.clone());
        }catch{}
      }
      return response;
    }catch{
      return await cache.match(url.pathname)||Response.error();
    }
  })());
});
