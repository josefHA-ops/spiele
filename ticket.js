/* Ticketsystem (Plan Spiele-Optimierung K, Josef 17.12.2026): „Fehler melden / Idee“ für alle mit Account.
   Firestore: tickets/<Nr> {nr, uid, name, art:'fehler'|'idee', spiel, text, version, geraet, seite, status, antwort, t}
              zaehler/tickets {n} (laufende Nummer, per Transaktion hochgezählt)
   Jeder sieht nur seine eigenen Tickets (Status + Antwort), Josef alle. Bearbeitet werden sie über das Admin-Skript
   (admin/spiele-admin tickets | ticket <Nr> | ticket-setzen <Nr> <status> "Antwort") – aber nur nach Josefs OK je Ticket.
   Aufruf: import('./ticket.js').then(m => m.oeffnen()) – aus ablauf.js (Menü ☰ in den Spielen) und konto.js (Startseite). */
import { SPIELE } from './spiele.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STATUS = { neu: 'neu', arbeit: 'in Arbeit', erledigt: 'erledigt', abgelehnt: 'abgelehnt' };
const CSS = `
#ticket{position:fixed;inset:0;z-index:97;background:#0009;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Fredoka,system-ui,sans-serif}
#ticket>div{background:#0c2340;color:#fff;width:100%;max-width:520px;max-height:90vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))}
#ticket h3{margin:0 0 10px;font-size:24px}
#ticket p{margin:0 0 10px}
#ticket .seg{display:flex;gap:8px;margin:0 0 10px}
#ticket .seg button{flex:1;min-height:50px;border-radius:14px;border:2px solid #ffffff60;background:none;color:#fff;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#ticket .seg button.an{background:#fff;color:#0c2340;border-color:#fff}
#ticket label{display:block;margin:0 0 10px;opacity:.9}
#ticket select,#ticket textarea{display:block;width:100%;margin-top:4px;border:0;border-radius:12px;padding:10px;font:17px Fredoka,system-ui,sans-serif;background:#fff;color:#0c2340}
#ticket textarea{min-height:120px;resize:vertical}
#ticket .knopf{display:block;width:100%;min-height:54px;border-radius:27px;border:0;background:#fff;color:#0c2340;font:600 19px Fredoka,system-ui,sans-serif;margin:0 0 8px;cursor:pointer}
#ticket .knopf.alt{background:transparent;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#ticket .err{color:#ffd54a;font-weight:600}
#ticket .t{background:#ffffff14;border-radius:14px;padding:10px 12px;margin:0 0 8px}
#ticket .t small{display:block;opacity:.75}
#ticket .t .a{margin-top:6px;background:#1e88e5;border-radius:10px;padding:6px 10px}
#ticket .st{float:right;font-size:14px;background:#ffffff26;border-radius:10px;padding:1px 8px}`;

let fb = null;
async function laden() { if (!fb) fb = await import('./fb.js'); await fb.auth.authStateReady(); return fb }
function fenster(html, onClick) {
  if (!document.getElementById('ticket-css')) { const st = document.createElement('style'); st.id = 'ticket-css'; st.textContent = CSS; document.head.appendChild(st) }
  let o = document.getElementById('ticket');
  if (!html) { if (o) o.remove(); return null }
  if (!o) { o = document.createElement('div'); o.id = 'ticket'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o) }
  o.innerHTML = `<div>${html}</div>`;
  o.onclick = e => { if (e.target === o) return fenster(null); const b = e.target.closest('[data-k]'); if (b) onClick(b.dataset.k, b, o) };
  return o;
}
const seite = () => (location.pathname.split('/').pop() || 'index.html');
const spielHier = () => { const s = SPIELE.find(x => x.datei === seite()); return s ? s.id : 'allgemein' };
let art = 'fehler';

export function oeffnen() {
  const k = window.Auth && Auth.konto;
  if (!k) return fenster(`<h3>Fehler melden / Idee</h3><p>Das geht nur mit Account.</p><button class="knopf alt" data-k="zu">Schließen</button>`, () => fenster(null));
  const hier = spielHier();
  fenster(`<h3>Fehler melden / Idee</h3>
    <div class="seg"><button data-k="fehler" class="${art === 'fehler' ? 'an' : ''}">🐞 Fehler</button><button data-k="idee" class="${art === 'idee' ? 'an' : ''}">💡 Idee</button></div>
    <label>Spiel<select data-spiel><option value="allgemein">Allgemein / ganze App</option>${SPIELE.map(s => `<option value="${s.id}" ${s.id === hier ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <label>Was ist passiert bzw. was wünschst du dir?<textarea data-text maxlength="1000" placeholder="${art === 'fehler' ? 'z. B. Beim Watten ist die Karte hängen geblieben, als …' : 'z. B. Es wäre schön, wenn …'}"></textarea></label>
    <p style="font-size:14px;opacity:.75">Version, Gerät und Seite werden automatisch mitgeschickt.</p>
    <p class="err"></p>
    <button class="knopf" data-k="senden">Absenden</button>
    <button class="knopf alt" data-k="meine">Meine Tickets ansehen</button>
    <button class="knopf alt" data-k="zu">Schließen</button>`, async (a, b, o) => {
    if (a === 'zu') return fenster(null);
    if (a === 'meine') return meine();
    if (a === 'fehler' || a === 'idee') { art = a; o.querySelectorAll('.seg button').forEach(x => x.classList.toggle('an', x.dataset.k === a)); return }
    if (a === 'senden') {
      const text = o.querySelector('[data-text]').value.trim(), er = o.querySelector('.err');
      if (text.length < 3) { er.textContent = 'Bitte kurz beschreiben, worum es geht.'; return }
      b.disabled = true; er.textContent = 'Wird gesendet …';
      try { const nr = await senden({ art, spiel: o.querySelector('[data-spiel]').value, text }); fertig(nr) }
      catch (x) { console.warn(x); er.textContent = 'Senden hat nicht geklappt. Internet da? Bitte nochmal versuchen.'; b.disabled = false }
    }
  });
}
async function senden(d) {
  const { F, db, auth } = await laden();
  const u = auth.currentUser; if (!u) throw new Error('nicht angemeldet');
  const k = Auth.konto || {};
  let ver = String((window.Net && Net.VER) || '');   // Startseite: Version aus dem Offline-Speicher (spiele-vNN)
  if (!ver) try { const c = (await caches.keys()).map(x => +(/^spiele-v(\d+)$/.exec(x) || [])[1] || 0); ver = String(Math.max(0, ...c) || '') } catch (e) { }
  return F.runTransaction(db, async tr => {
    const z = F.doc(db, 'zaehler', 'tickets'), s = await tr.get(z);
    const nr = (s.exists() ? s.data().n || 0 : 0) + 1;
    tr.set(z, { n: nr });
    tr.set(F.doc(db, 'tickets', String(nr)), {
      nr, uid: u.uid, name: String(k.display || k.name || '?').slice(0, 30), art: d.art, spiel: d.spiel, text: d.text.slice(0, 1000),
      version: ver.slice(0, 20), geraet: navigator.userAgent.slice(0, 300), seite: seite().slice(0, 100),
      status: 'neu', antwort: '', t: F.serverTimestamp()
    });
    return nr;
  });
}
function fertig(nr) {
  fenster(`<h3>Danke!</h3><p>Dein Ticket hat die <b>Nummer ${nr}</b>. Josef schaut es sich an. Die Antwort siehst du später unter „Meine Tickets“.</p>
    <button class="knopf" data-k="meine">Meine Tickets</button><button class="knopf alt" data-k="zu">Schließen</button>`, a => a === 'meine' ? meine() : fenster(null));
}
async function meine() {
  const o = fenster(`<h3>Meine Tickets</h3><p>Lade …</p><button class="knopf alt" data-k="zurueck">Zurück</button>`, a => oeffnen());
  try {
    const { F, db, auth } = await laden();
    const s = await F.getDocs(F.query(F.collection(db, 'tickets'), F.where('uid', '==', auth.currentUser.uid)));
    const L = s.docs.map(d => d.data()).sort((a, b) => b.nr - a.nr);
    const sp = id => (SPIELE.find(x => x.id === id) || { name: 'Allgemein' }).name;
    if (!document.getElementById('ticket')) return;
    o.firstChild.innerHTML = `<h3>Meine Tickets</h3>${L.length ? L.map(t => `<div class="t"><span class="st">${esc(STATUS[t.status] || t.status)}</span><b>Nr. ${t.nr} · ${t.art === 'idee' ? '💡 Idee' : '🐞 Fehler'}</b><small>${esc(sp(t.spiel))}</small>${esc(t.text)}${t.antwort ? `<div class="a"><small>Antwort</small>${esc(t.antwort)}</div>` : ''}</div>`).join('') : '<p>Du hast noch keine Tickets geschrieben.</p>'}
      <button class="knopf" data-k="neu">Neues Ticket</button><button class="knopf alt" data-k="zu">Schließen</button>`;
    o.onclick = e => { if (e.target === o) return fenster(null); const b = e.target.closest('[data-k]'); if (!b) return; b.dataset.k === 'neu' ? oeffnen() : fenster(null) };
  } catch (x) { console.warn(x); const p = o.querySelector('p'); if (p) p.textContent = 'Laden hat nicht geklappt. Internet da?' }
}
