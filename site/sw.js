const V = 'zakaty-v4';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'zakat.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'NOTICE.txt', 'LICENSE', 'robots.txt'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES))); });
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter(k => k !== V && k.startsWith('zakaty-')).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
