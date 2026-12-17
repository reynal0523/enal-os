const CACHE='enal-os-app-shell-v6.4.4-20261217';
const VERSION='6.4.4';
const PREFIX='enal-os-app-shell-';
const ASSETS=['./index.html','./styles.css','./app.js','./app.js?v='+VERSION,'./styles.css?v='+VERSION,'./manifest.webmanifest','./icons/lock-in-192.png','./icons/lock-in-512.png'];
const scope=new URL(self.registration.scope);
const shell=new URL('index.html',scope).href;
const urls=new Set(ASSETS.map(x=>new URL(x,scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
 await cache.addAll(ASSETS.map(x=>new Request(new URL(x,scope),{cache:'reload'})));
 const [html,js,css]=await Promise.all([cache.match(shell),cache.match(new URL('app.js?v='+VERSION,scope)),cache.match(new URL('styles.css?v='+VERSION,scope))]);
 if(!html||!js||!css||!(await html.text()).includes('app.js?v='+VERSION)||!(await js.text()).includes('ENAL_RELEASE:'+VERSION)||!(await css.text()).includes('ENAL_RELEASE:'+VERSION))throw Error('App shell version mismatch');
 }catch(e){await caches.delete(CACHE);throw e}
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys(),prior=keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
 // Keep one previous shell for open tabs with older versioned assets.
 await Promise.all(prior.slice(0,-1).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{if(event.data==='ENAL_VERSION'&&event.ports?.[0])event.ports[0].postMessage(VERSION)});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==scope.origin)return;
 if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL(shell).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(shell))||fetch(req)})());return
 }
 if(urls.has(url.href)){
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(req))||fetch(req)})());return
 }
 if([new URL('app.js',scope).pathname,new URL('styles.css',scope).pathname].includes(url.pathname)&&/^\?v=\d+(?:\.\d+){1,2}$/.test(url.search)){
 event.respondWith((async()=>{const keys=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).reverse();for(const k of keys){const hit=await (await caches.open(k)).match(req);if(hit)return hit}return fetch(req)})())
 }
});

self.addEventListener('notificationclick',event=>{if(!event.notification.data?.planner614)return;event.notification.close();event.waitUntil((async()=>{const pages=await self.clients.matchAll({type:'window'});const page=pages.find(p=>p.url.startsWith(self.registration.scope));if(page)return page.focus();return self.clients.openWindow(new URL('index.html#tasks',self.registration.scope).href)})())});
