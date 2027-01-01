// Offline-Speicher: Alles wird beim ersten Öffnen gespeichert.
// Danach kommt die Seite sofort aus dem Speicher; Updates werden im Hintergrund geholt.
const CACHE = 'probe-v176-mydimatl';
const FILES = ['testversion.js', 'testliste.js', 'testlagen.js', 'testliste.json', 'wolkenturm.html','kugelknall.html','kugelknall/level.js','kugelknall/lehre.js','kugelknall/karten.js','kugelknall/feuer.js','kugelknall/regeln.js','himmelshuepfer.html','schnippler.html','schnippler/sachen.js','looping-flitzer.html','looping/strecken.js','looping/physik.js','looping/bild.js','looping/spiel.js','looping/netz.js','./', 'spitz.js', 'browser.js', 'party.js', 'party.css', 'knobel.css', 'schwindler/woerter.js', 'schwindler/spiel.js', 'wortverbot/woerter.js', 'wortverbot/spiel.js', 'schnellzeichner/woerter.js', 'schnellzeichner/spiel.js', 'schaetzmeister/woerter.js', 'schaetzmeister/spiel.js', 'kauderwelsch/saetze.js', 'kauderwelsch/figur.js', 'kauderwelsch/spiel.js', 'kauderwelsch.html', 'sudoku/regeln.js', 'sudoku/spiel.js', 'minenfeld/regeln.js', 'minenfeld/spiel.js', 'zahlenschieben/regeln.js', 'zahlenschieben/spiel.js', 'bilderraetsel/regeln.js', 'bilderraetsel/spiel.js', 'farbensortieren/regeln.js', 'farbensortieren/spiel.js', 'bilderraetsel/bilder.js', 'schwindler.html', 'wortverbot.html', 'schnellzeichner.html', 'schaetzmeister.html', 'sudoku.html', 'minenfeld.html', 'zahlenschieben.html', 'bilderraetsel.html', 'farbensortieren.html', 'welten/daten.js', 'welten/zeichen.js', 'welten/blatt.js', 'welten/szene.js', 'welten/held.js', 'welten/flug.js', 'welten/kriech.js', 'welten/rennen.js', 'welten/fang.js', 'welten/japan/segler.js', 'welten/japan/wurm.js', 'welten/japan/flucht.js', 'welten/japan/karten.js', 'kritisch/regeln.js', 'kritisch/computer.js', 'kritisch/tipp.js', 'kritisch/spielzug.js', 'kritisch/anzeige.js', 'kritisch/online.js', 'drei-in-reih/regeln.js', 'drei-in-reih/computer.js', 'drei-in-reih/tipp.js', 'drei-in-reih/anzeige.js', 'kniffel/computer.js', 'themen.js', 'index.html', 'kniffel.html', 'vier-gewinnt.html', 'vier-gewinnt/vier-gewinnt.css', 'vier-gewinnt/regeln.js', 'vier-gewinnt/computer.js', 'vier-gewinnt/tipp.js', 'vier-gewinnt/anzeige.js', 'watten/regeln.js', 'watten/computer.js', 'watten/tipp.js', 'watten/spielzug.js', 'watten/anzeige.js', 'watten/block.js', 'watten/online.js', 'neunerln/regeln.js', 'neunerln/computer.js', 'neunerln/tipp.js', 'neunerln/spielzug.js', 'neunerln/anzeige.js', 'neunerln/online.js', 'stiche/regeln.js', 'stiche/computer.js', 'stiche/tipp.js', 'stiche/spielzug.js', 'stiche/anzeige.js', 'stiche/block.js', 'stiche/online.js', 'muehle/regeln.js', 'muehle/computer.js', 'muehle/spielzug.js', 'muehle/tipp.js', 'muehle/anzeige.js', 'muehle/online.js', 'kniffel/regeln.js', 'kniffel/spielzug.js', 'kniffel/tipp.js', 'kniffel/anzeige.js', 'kniffel/eingabe.js', 'kniffel/online.js', 'schuetteln.js', 'schiffe/regeln.js', 'schiffe/computer.js', 'schiffe/spielzug.js', 'schiffe/tipp.js', 'schiffe/anzeige.js', 'schiffe/eingabe.js', 'schiffe/online.js', 'kartenbasis.js', 'muehle.html', 'schiffe.html', 'stiche.html', 'watten.html', 'kritisch.html', 'neunerln.html', 'drei-in-reih.html', 'brezn-wurm.html', 'gams-flucht.html', 'alm-segler.html', 'kistl-packer.html', 'alm-paare.html', 'merkfolge.html', 'brezn-fang.html', 'wortraten.html', 'maexle.html', 'weidezaun.html', 'paare-duell.html', 'figuren.js', 'spielebuch.html', 'spielebuch/stil.css', 'spielebuch/seite.js', 'spielebuch/zustand.js', 'spielebuch/anzeige.js', 'spielebuch/blaetter.js', 'spielebuch/formular.js', 'spielebuch/spielzeit.js', 'hilfe.html', 'karten.js', 'kartentisch.js', 'geheim.js', 'chat.js', 'ticket.js', 'mein.js', 'solo.js', 'stufen.js', 'push.js',
  'net.js','auth.js','ablauf.js','live.js','buch.js','konto.js','fb.js','tisch.js','start.js','glocke.js','glocke-senden.js','spiele.js','qr.js','info.js','angeben.js','einfuehrung.js','firebase.js','firebase-config.js','ui.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'otter.svg', 'phoenix.svg', 'zeit.js', 'laufen.js', 'geister.js', 'umriss.js', 'zeit-sicht.js', 'neuheit.js', 'hinzeigen.js', 'homeschritte.js', 'tipps.js', 'challenge.js', 'challenge-seite.js', 'person.js', 'sicht.js', 'kreise.js', 'profilbild/daten.js', 'profilbild/bild-zeichnen.js', 'profilbild/bild-allein.js', 'profilbild/bild-karten.js', 'profilbild/bild-party.js', 'profilbild/frei.js', 'profilbild/fenster.js'];

self.addEventListener('install', e => {
  // immer frisch vom Server holen (nicht aus dem Browser-Zwischenspeicher), sonst landen alte Dateien im neuen Speicher
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('probe-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Fremde Seiten nur für Schriften und die Online-Bibliothek speichern.
// Anmeldung/Datenbank (Google, Firebase) gehen immer direkt ins Internet.
const PROBE = new URL('probe/', self.registration.scope).pathname;   // Testversion hat ihren eigenen Offline-Speicher
const KEEP = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com)\//;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  
  if (/\/version\.json$/.test(url.pathname)) return;   // v62: Versions-Nummer immer frisch aus dem Internet
  if (new URL(e.request.url).origin !== location.origin && !KEEP.test(e.request.url)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const same = url.origin === location.origin;
    const hit = await c.match(e.request, { ignoreSearch: same });   // bei Google-Schriften steht die Schrift hinter dem „?“
    const net = fetch(same ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request).then(r => {
      if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});

/* Push-Benachrichtigungen (Schritt 13): der Push-Dienst auf dem NUC schickt über Google (FCM) nur Daten
   { titel, text, tag, url, ton:'1'|'0' }. Ist die App gerade offen und sichtbar, wird nichts angezeigt. Ton: Standard aus. */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (x) { d = { text: e.data ? e.data.text() : '' } }
  const m = d.data || d;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.some(c => c.visibilityState === 'visible')) return;
    return self.registration.showNotification(m.titel || 'Spiele', {
      body: m.text || '', tag: m.tag || 'spiele', renotify: true, silent: m.ton !== '1',
      icon: 'icon-192.png', badge: 'icon-192.png', data: { url: m.url || './' }
    });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(c => c.url.startsWith(self.registration.scope));
    if (c) return c.focus();          // App läuft schon: nur nach vorne holen (laufendes Spiel nicht verlassen)
    return self.clients.openWindow(url);
  }));
});
