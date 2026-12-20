// Offline-Speicher: Alles wird beim ersten Öffnen gespeichert.
// Danach kommt die Seite sofort aus dem Speicher; Updates werden im Hintergrund geholt.
const CACHE = 'spiele-v45';
const FILES = ['./', 'index.html', 'kniffel.html', 'vier-gewinnt.html', 'muehle.html', 'schiffe.html', 'stiche.html', 'watten.html', 'kritisch.html', 'neunerln.html', 'drei-in-reih.html', 'brezn-wurm.html', 'gams-flucht.html', 'alm-segler.html', 'kistl-packer.html', 'spielebuch.html', 'karten.js', 'kartentisch.js', 'chat.js', 'ticket.js', 'mein.js', 'solo.js',
  'net.js','auth.js','ablauf.js','live.js','buch.js','konto.js','fb.js','tisch.js','start.js','spiele.js','qr.js','firebase.js','firebase-config.js','ui.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  // immer frisch vom Server holen (nicht aus dem Browser-Zwischenspeicher), sonst landen alte Dateien im neuen Speicher
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Fremde Seiten nur für Schriften und die Online-Bibliothek speichern.
// Anmeldung/Datenbank (Google, Firebase) gehen immer direkt ins Internet.
const KEEP = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com)\//;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin && !KEEP.test(e.request.url)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const same = new URL(e.request.url).origin === location.origin;
    const net = fetch(same ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
