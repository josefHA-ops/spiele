// Offline-Speicher: Alles wird beim ersten Öffnen gespeichert.
// Danach kommt die Seite sofort aus dem Speicher; Updates werden im Hintergrund geholt.
const CACHE = 'spiele-v16';
const FILES = ['./', 'index.html', 'kniffel.html', 'vier-gewinnt.html', 'muehle.html', 'schiffe.html', 'stiche.html', 'watten.html', 'neunerln.html', 'karten.js',
  'net.js','auth.js','ui.css','passwort.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
