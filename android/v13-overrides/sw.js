/* Android bundled app 1.3-azan, renderer updates only through APK. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('kunmusliman-')) await caches.delete(key);
 await self.clients.claim();
})()));
