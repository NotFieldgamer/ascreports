const CACHE='ascreports-__APP_VERSION__';
const STATIC=['/','/index.html','/app.js','/swiss.wasm','/styles.css','/modern.css','/layout.css','/clerk.css','/android.css','/appearance.css','/calendar.css','/fonts/manrope.woff2','/fonts/inter.woff2','/favicon.svg','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/vendor/astronomy.min.js','/vendor/jspdf.min.js','/vendor/autotable.min.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(STATIC))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('ascreports-')&&key!==CACHE&&!key.startsWith('ascreports-data-')).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==self.location.origin||!STATIC.includes(url.pathname))return;
 event.respondWith(fetch(request).then(response=>{if(response.ok&&response.type==='basic'){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(url.pathname,copy));}return response;}).catch(()=>caches.match(url.pathname).then(response=>response||Response.error())));
});
