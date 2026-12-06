const C='awaaz-v1',F=['./','index.html','app.js','pitch.js','classify.js','card.js','style.css','icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
