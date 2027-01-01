/* Mein Bereich (Ticket 3): über ☰ oben rechts auf der Startseite.
   Profilbild (Farbe + Emoji), Einstellungen (Animationen, Bildschirm bleibt an, Karten extra groß, Linkshänder),
   Spielebuch & Ranglisten, Fehler melden / Idee, Account (Account erstellen, Abmelden).
   Einstellungen stehen in localStorage; mit Account gleicht start.js sie über den Account ab (EINST), Gäste nur auf diesem Handy.
   oeffnen(zu) zeigt das Fenster; zu() wird beim Schließen gerufen (start.js: Zurückwischen). */
import * as P from './profilbild/frei.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const FARBEN = ['#17599f', '#0d6b4a', '#7a1f1f', '#6b3f17', '#4a2a6b', '#b35a00', '#0b5d6b', '#3d4d66'];
export const EMOJIS = ['🦊', '🐻', '🐱', '🐶', '🦉', '🐸', '🐧', '🦁', '🐴', '🐮', '🐷', '🐔', '🌻', '⭐', '🍀', '🎩', '👑', '🚜', '⚽', '🎲'];
/* Eigene Bilder für einzelne Accounts (Punkt 3, 20.12.): Steffi bekommt den Otter (otter.svg, eigene Zeichnung) */
const EIGENE = { otter: ['pd5oKMqGNnQpeHPOi7ZwyIqn6Pi2'], phoenix: ['aqkSw7krSUYJ4jGTgV1aoQh2wiw1'] };
const EIGEN_NAME = { otter: 'Otter', phoenix: 'Phönix' };
/* Ticket 17: Josef bekommt den Phönix (gold) und die Farbe Schwarz – beides für alle anderen gesperrt */
const EIGENE_FARBEN = { '#111111': ['aqkSw7krSUYJ4jGTgV1aoQh2wiw1'] };
const meineUid = () => ((window.Konto && Konto.user) || ls.get('konto') || {}).uid;
const eigene = () => Object.keys(EIGENE).filter(e => EIGENE[e].includes(meineUid()));
const farbenFuerMich = () => [...Object.keys(EIGENE_FARBEN).filter(f => EIGENE_FARBEN[f].includes(meineUid())), ...FARBEN];
export const profil = () => { const p = ls.get('profil') || {}; return { f: farbenFuerMich().includes(p.f) ? p.f : FARBEN[0], e: EMOJIS.includes(p.e) || eigene().includes(p.e) || P.bildVon(p.e) ? p.e : '' } };
export function bild(p, name, gross) {   // runder Kreis mit Emoji (oder Anfangsbuchstabe)
  p = p || {}; const e = p.e || String(name || '?').trim().charAt(0).toUpperCase() || '?';
  const pb = P.bildVon(p.e);   // freigeschaltetes Profilbild (profilbild/)
  if (pb) return `<i class="av${gross ? ' gr' : ''}" style="background:${esc(p.f || '#3d4d66')};padding:0" aria-hidden="true">${P.fuellend(pb)}</i>`;
  if (EIGENE[p.e]) return `<i class="av bildav${gross ? ' gr' : ''}" style="background:${esc(p.f || '#3d4d66')}" aria-hidden="true"><img src="${p.e}.svg" alt=""></i>`;
  return `<i class="av${gross ? ' gr' : ''}" style="background:${esc(p.f || '#3d4d66')}" aria-hidden="true">${esc(e)}</i>`;
}
const SCHALTER = [
  ['lernhilfe', 'Lernhilfe', 'Beim Spielen gibt dir der Knopf ℹ️ einen Tipp. Am Tisch nur, wenn der Gastgeber es erlaubt.'],
  ['wach', 'Bildschirm bleibt an', 'Beim Spielen geht das Handy nicht in den Ruhezustand.'],
  ['karten-gross', 'Karten extra groß', ''],
  ['linkshaender', 'Linkshänder', 'Runde Knöpfe (Chat, Tisch) sitzen unten links.'],
];
const VON_SELBST = ['lernhilfe', 'wach'];   // an, solange man es nicht ausschaltet
const an = k => VON_SELBST.includes(k) ? ls.get(k) !== false : ls.get(k) === true;
function setze(k, v) {
  if (VON_SELBST.includes(k)) ls.set(k, v ? null : false); else ls.set(k, v ? true : null);
  if (window.Auth && Auth.einst) Auth.einst();
  document.dispatchEvent(new Event('einst'));   // start.js gleicht mit dem Account ab
}

let el = null, zuF = null;
const konto = () => (window.Konto && Konto.user) || null;
export function offen() { return !!(el && !el.hidden) }
export function schliessen() { if (el) el.hidden = true; const f = zuF; zuF = null; if (f) f() }
export function oeffnen(zu) {
  if (!el) {
    el = document.createElement('div'); el.id = 'mein'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Mein Bereich');
    document.body.appendChild(el);
    el.addEventListener('click', klick);
    el.addEventListener('change', e => { if (e.target.id !== 'm-thema') return; ls.set('themenwahl', e.target.value === 'zufall' ? null : e.target.value); document.dispatchEvent(new Event('einst')) });
  }
  zuF = zu || null; zeichne(); el.hidden = false; el.scrollTop = 0;
}
function zeichne(msg) {
  const k = konto(), gast = !k, name = k ? (k.display || k.name) : ((ls.get('tisch') || {}).name || ls.get('net-name') || 'Gast'), p = profil();
  el.innerHTML = `<div class="in">
    <div class="mk"><button class="zu" data-m="zu" aria-label="Schließen">‹</button><h2>Mein Bereich</h2></div>
    <div class="wer">${bild(p, name, true)}<div><b>${esc(name)}</b><small>${gast ? 'Gast ' + I.knopf('Einstellungen gelten nur auf diesem Handy.') : k.admin ? 'Account · Verwalter' : 'Account'}</small></div></div>
    <h3>Mein Bild</h3>
    <div class="farben">${farbenFuerMich().map(f => `<button data-f="${f}" style="background:${f}" aria-label="Farbe" ${f === p.f ? 'aria-pressed="true"' : ''}></button>`).join('')}</div>
    <div class="emojis">${[...eigene(), '', ...EMOJIS].map(e => `<button data-e="${e}" ${e === p.e ? 'aria-pressed="true"' : ''} aria-label="${EIGENE[e] ? EIGEN_NAME[e] : e || 'Anfangsbuchstabe'}">${EIGENE[e] ? `<img src="${e}.svg" alt="">` : e || esc(String(name).charAt(0).toUpperCase())}</button>`).join('')}</div>
    <h3>Freigeschaltet</h3>
    ${P.alleFreien().length ? `<div class="pb-frei">${P.alleFreien().map(e => `<button data-bild="${e}" ${e === p.e ? 'aria-pressed="true"' : ''} aria-label="${esc(P.bildVon(e)[0])}">${P.fuellend(P.bildVon(e))}</button>`).join('')}</div>` : `<p class="hinweis">${P.LEER}</p>`}
    ${window.Themen ? `<h3>Thema ${I.knopf('Aussehen und Figuren in den Spielen. Am Tisch gilt das Thema vom Gastgeber.')}</h3>
    <select id="m-thema" aria-label="Thema">${[['zufall', '🎲 Zufällig'], ...Themen.LISTE.map(t => [t.id, (t.f[0] || '🥨') + ' ' + t.name])].map(([v, n]) => `<option value="${v}" ${v === (ls.get('themenwahl') || 'zufall') ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}
    <div id="m-einst"><h3>Einstellungen</h3>
    ${SCHALTER.map(([key, t, info]) => `<button class="sch" data-k="${key}" role="switch" aria-checked="${an(key)}"><span><b>${t}${info ? ' ' + I.knopf(info) : ''}</b></span><i></i></button>`).join('')}</div>
    ${gast ? '' : '<h3>Benachrichtigungen</h3><div id="m-push"><p class="hinweis">…</p></div>'}
    ${gast ? '' : `<div id="m-zeit-teil"><h3>Wer sieht meine Spielzeit? ${I.knopf('Hier gibst du frei, wer deine Spielzeit sieht. Josef sieht als Verwalter alle Zeiten.')}</h3><div id="m-zeit"><p class="hinweis">…</p></div></div>`}
    ${gast ? '' : `<h3>Spielebuch</h3><a class="knopf" href="spielebuch.html">🏆 Ranglisten &amp; Rekorde</a>`}
    <h3>Hilfe</h3><a class="knopf alt" href="hilfe.html">❓ Anleitung &amp; häufige Fragen</a>
    ${window.Testversion ? '<h3>Testversion</h3><button class="knopf" data-m="tv-liste">🧪 Änderungen durchgehen</button><button class="knopf alt" data-m="tv-ende">Testversion beenden</button>'
      : k && (k.admin || k.tester) ? `<h3>Testversion ${I.knopf('Neues ausprobieren, bevor es alle bekommen. Nichts davon zählt, und dich kann solange niemand einladen.')}</h3><button class="knopf" data-m="tv">🧪 Testversion öffnen</button>` : ''}
    ${k && k.admin && window.Testversion ? `<button class="knopf alt" data-m="einf-neu">🧭 Einführung testen</button><button class="knopf alt" data-m="einf-zweit">🧭 Einführung testen (zweites Handy)</button>` : ''}
    ${gast ? '' : `<h3>Fehler &amp; Ideen</h3>${k.admin ? '<button class="knopf" data-m="tickets">📋 Tickets ansehen <span id="m-offen"></span></button>' : ''}<button class="knopf${k.admin ? ' alt' : ''}" data-m="ticket">Fehler melden / Idee</button>`}
    ${gast ? '' : `<h3>Account</h3>
    ${k.admin ? '<button class="knopf alt" data-m="kreise">👥 Kreise</button><button class="knopf alt" data-m="neu">Account erstellen</button><button class="knopf alt" data-m="glocke">📣 Glocke senden</button>' : ''}
    <button class="knopf alt" data-m="ab">Abmelden</button>`}
    ${msg ? `<p class="hinweis">${esc(msg)}</p>` : ''}
    <p class="ver" id="m-ver"></p>
  </div>`;
  if (window.caches) caches.keys().then(l => { const v = l.map(x => (x.match(/^spiele-v(\d+)$/) || [])[1]).filter(Boolean).sort((a, b) => b - a)[0]; const s = el.querySelector('#m-ver'); if (s && v) s.textContent = 'Version ' + v }).catch(() => { });
  if (!zeichne.geholt) { zeichne.geholt = true; P.laden().then(() => { zeichne.geholt = false; if (el && !el.hidden && P.alleFreien().length !== el.querySelectorAll('[data-bild]').length) zeichne() }) }
  if (!gast) { pushZeichne(); import('./zeit-sicht.js').then(m => m.zeichne(el.querySelector('#m-zeit'))).catch(() => { }) }
  if (k && k.admin) import('./ticket.js').then(m => m.offeneAnzahl()).then(n => { const s = el.querySelector('#m-offen'); if (s && n) s.textContent = `(${n} offen)` }).catch(() => { });
}
function klick(e) {
  if (e.target === el) return schliessen();
  const b = e.target.closest('button'); if (!b) return;
  const p = profil();
  if (b.dataset.bild) return import('./profilbild/fenster.js').then(F => F.oeffnen(b.dataset.bild, zeichne));
  if (b.dataset.f) { ls.set('profil', { ...p, f: b.dataset.f }); return geaendert() }
  if (b.dataset.e != null) { ls.set('profil', { ...p, e: b.dataset.e, ...(b.dataset.e === 'phoenix' ? { f: '#111111' } : {}) }); return geaendert() }   // Phönix: gold auf Schwarz
  if (b.dataset.k) { setze(b.dataset.k, !an(b.dataset.k)); b.setAttribute('aria-checked', an(b.dataset.k)); return }
  if (b.dataset.p) return pushKlick(b);
  const m = b.dataset.m;
  if (m === 'zu') return schliessen();
  if (m === 'tv') { location.href = 'probe/?start'; return }
  if (m === 'tv-liste') { schliessen(); return Testversion.liste() }
  if (m === 'tv-ende') return Testversion.beenden();
  if (m === 'einf-neu' || m === 'einf-zweit') { schliessen(); return import('./einfuehrung.js').then(x => x.testen(m === 'einf-zweit' ? 'zweit' : 'neu')) }   /* Plan X7: nur Josef, ändert nichts Echtes */
  if (m === 'tickets') { schliessen(); return import('./ticket.js').then(x => x.alleOeffnen()) }
  if (m === 'ticket') { schliessen(); return import('./ticket.js').then(x => x.oeffnen()) }
  if (m === 'kreise') { schliessen(); return import('./kreise.js').then(x => x.oeffnen()) }
  if (m === 'neu') { schliessen(); return Konto.createScreen() }
  if (m === 'glocke') { schliessen(); return import('./glocke-senden.js').then(x => x.oeffnen()) }
  if (m === 'ab') {
    if (!b.classList.contains('sicher')) { b.classList.add('sicher'); b.textContent = 'Wirklich abmelden? Nochmal tippen'; return }
    schliessen(); return Konto.logout();
  }
}
function geaendert() {
  zeichne();
  if (window.Tisch && Tisch.profil) Tisch.profil();
  document.dispatchEvent(new Event('einst'));
}
/* Benachrichtigungen (Schritt 13): Schalter „Benachrichtigungen“ und „Mit Ton“ (Standard aus). Logik in push.js */
const PUSH_INFO = 'Kurze Meldung aufs Handy, z. B. Einladung an einen Tisch, „Du bist dran“ oder Antwort auf dein Ticket.';
async function pushZeichne(msg) {
  const box = el && el.querySelector('#m-push'); if (!box) return;
  let P; try { P = await import('./push.js') } catch (e) { box.innerHTML = '<p class="hinweis">Gerade nicht verfügbar.</p>'; return }
  const geht = await P.geht();
  if (!geht) { box.innerHTML = `<p class="hinweis">Auf diesem Gerät nicht möglich. Auf dem iPhone geht es nur, wenn die Spiele als App auf dem Home-Bildschirm liegen.</p>`; return }
  const sch = (key, t, info, on, aus) => `<button class="sch" data-p="${key}" role="switch" aria-checked="${on}" ${aus ? 'disabled' : ''}><span><b>${t}${info ? ' ' + I.knopf(info) : ''}</b></span><i></i></button>`;
  box.innerHTML = sch('push', 'Benachrichtigungen', PUSH_INFO, P.istAn()) +
    sch('ton', 'Mit Ton', '', P.mitTon(), !P.istAn()) +
    (P.blockiert() ? '<p class="hinweis">Benachrichtigungen sind für diese App im Handy gesperrt. Erlauben kannst du sie in den Handy-Einstellungen (Apps → Chrome bzw. Spiele → Benachrichtigungen).</p>' : '') +
    (msg ? `<p class="hinweis">${esc(msg)}</p>` : '');
}
async function pushKlick(b) {
  if (b.disabled || b.classList.contains('laedt')) return;
  b.classList.add('laedt');
  const P = await import('./push.js'); let msg = '';
  try {
    if (b.dataset.p === 'push') { if (P.istAn()) { await P.aus(); msg = 'Benachrichtigungen sind aus.' } else { await P.an(); msg = 'Fertig – dieses Handy bekommt jetzt Benachrichtigungen.' } }
    else await P.ton(!P.mitTon());
  } catch (e) {
    console.warn('Push', e);
    msg = /blockiert/.test(e.message) ? '' : /abgelehnt/.test(e.message) ? 'Du hast die Frage des Handys nicht erlaubt. Tipp nochmal, wenn du es dir anders überlegst.' : 'Hat nicht geklappt (Internet?). Bitte später nochmal probieren.';
  }
  pushZeichne(msg);
}
