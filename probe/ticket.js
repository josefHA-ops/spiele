/* Ticketsystem (Plan Spiele-Optimierung K, Josef 17.12.2026): „Fehler melden / Idee“ für alle mit Account.
   Firestore: tickets/<Nr> {nr, uid, name, art:'fehler'|'idee', spiel, text, version, geraet, seite, status, antwort, t}
              zaehler/tickets {n} (laufende Nummer, per Transaktion hochgezählt)
   Jeder sieht nur seine eigenen Tickets (Status + Antwort), Josef alle. Bearbeitet werden sie über das Admin-Skript
   (admin/spiele-admin tickets | ticket <Nr> | ticket-setzen <Nr> <status> "Antwort") – aber nur nach Josefs OK je Ticket.
   Aufruf: import('./ticket.js').then(m => m.oeffnen()) – aus ablauf.js (Menü ☰ in den Spielen) und konto.js (Startseite). */
import { SPIELE } from './spiele.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STATUS = { neu: 'neu', arbeit: 'in Arbeit', rueckfrage: 'Rückfrage', erledigt: 'erledigt', abgelehnt: 'abgelehnt' };
const CSS = `
#ticket{position:fixed;inset:0;z-index:97;background:#0009;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#ticket>div{background:#0c2340;color:#fff;width:100%;max-width:520px;max-height:90vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))}
#ticket h3{margin:0 0 10px;font-size:24px}
#ticket p{margin:0 0 10px}
#ticket .seg{display:flex;gap:8px;margin:0 0 10px}
#ticket .seg button{flex:1;min-height:50px;border-radius:14px;border:2px solid #ffffff60;background:none;color:#fff;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#ticket .seg button.an{background:#fff;color:#0c2340;border-color:#fff}
#ticket label{display:block;margin:0 0 10px;opacity:.9}
#ticket select,#ticket textarea{display:block;width:100%;margin-top:4px;border:0;border-radius:12px;padding:10px;font:17px Atkinson Hyperlegible Next,system-ui,sans-serif;background:#fff;color:#0c2340}
#ticket textarea{min-height:120px;resize:vertical}
#ticket .knopf{display:block;width:100%;min-height:54px;border-radius:27px;border:0;background:#fff;color:#0c2340;font:600 19px Atkinson Hyperlegible Next,system-ui,sans-serif;margin:0 0 8px;cursor:pointer}
#ticket .knopf.alt{background:transparent;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#ticket .err{color:#ffd54a;font-weight:600}
#ticket .t{background:#ffffff14;border-radius:14px;padding:10px 12px;margin:0 0 8px}
#ticket .t small{display:block;opacity:.75}
#ticket .t .a{margin-top:6px;background:#1e88e5;border-radius:10px;padding:6px 10px}
#ticket .st{float:right;font-size:14px;background:#ffffff26;border-radius:10px;padding:1px 8px}
#ticket .t.rf{box-shadow:inset 4px 0 0 #ff9f43}
#ticket .t.offen{box-shadow:inset 4px 0 0 #ffd54a}
#ticket .t .k{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#ticket .t .k button,#ticket .seg2 button{min-height:44px;border-radius:12px;border:0;background:#ffffff26;color:#fff;font:600 15px Atkinson Hyperlegible Next,system-ui,sans-serif;padding:0 12px;cursor:pointer}
#ticket .t .k button.an,#ticket .seg2 button.an{background:#fff;color:#0c2340}
#ticket .seg2{display:flex;gap:6px;margin:0 0 10px}
#ticket pre{white-space:pre-wrap;word-break:break-all;font-size:12px;background:#0006;border-radius:10px;padding:8px;max-height:40vh;overflow:auto;margin:8px 0 0}`;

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
let art = 'fehler', stand = null;

/* Plan N: Spielstand beim Öffnen einfrieren (auch verdeckte Karten). Nur Josef kann ihn später ansehen (ticket_stand/<Nr>). */
function schnappschuss() {
  try {
    const A = window.Ablauf, d = { seite: seite(), zeit: new Date().toISOString(), version: (window.Net && Net.VER) || null };
    if (A) Object.assign(d, { phase: A.phase, tisch: A.tisch, host: A.host, ich: A.ich, setup: A.setup });
    d.speicher = {};
    for (const k of Object.keys(localStorage)) if (/-(game|spiel)$|^kniffel-akt$|^ablauf:|^live-log:/.test(k)) d.speicher[k] = localStorage.getItem(k);
    let s = JSON.stringify(d);
    if (s.length > 60000) { for (const k of Object.keys(d.speicher)) if (!k.includes(spielHier().slice(0, 2))) delete d.speicher[k]; s = JSON.stringify(d) }
    return s.length > 60000 ? s.slice(0, 60000) : s;
  } catch (e) { return null }
}
const OUT = 'ticket-outbox';
const outbox = () => { try { return JSON.parse(localStorage.getItem(OUT)) || [] } catch (e) { return [] } };
/* Offline geschrieben? Beim nächsten Start nachsenden (aufgerufen von konto.js) */
export async function nachsenden() {
  const L = outbox(); if (!L.length || !navigator.onLine) return;
  const rest = [];
  for (const d of L) { try { await senden(d) } catch (e) { rest.push(d) } }
  rest.length ? localStorage.setItem(OUT, JSON.stringify(rest)) : localStorage.removeItem(OUT);
}

export function oeffnen() {
  if (!document.getElementById('ticket')) stand = schnappschuss();
  const k = window.Auth && Auth.konto;
  if (!k) return fenster(`<h3>Fehler melden / Idee</h3><p>Das geht nur mit Account.</p><button class="knopf alt" data-k="zu">Schließen</button>`, () => fenster(null));
  const hier = spielHier();
  fenster(`<h3>Fehler melden / Idee ${I.knopf('Version, Gerät und Seite werden automatisch mitgeschickt.')}</h3>
    <div class="seg"><button data-k="fehler" class="${art === 'fehler' ? 'an' : ''}">🐞 Fehler</button><button data-k="idee" class="${art === 'idee' ? 'an' : ''}">💡 Idee</button></div>
    <label>Spiel<select data-spiel><option value="allgemein">Allgemein / ganze App</option>${SPIELE.map(s => `<option value="${s.id}" ${s.id === hier ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <label>Was ist passiert bzw. was wünschst du dir?<textarea data-text maxlength="1000" placeholder="${art === 'fehler' ? 'z. B. Beim Watten ist die Karte hängen geblieben, als …' : 'z. B. Es wäre schön, wenn …'}"></textarea></label>
    <p class="err"></p>
    <button class="knopf" data-k="senden">Absenden</button>
    <button class="knopf alt" data-k="meine">Meine Tickets ansehen</button>
    ${k.admin ? '<button class="knopf alt" data-k="alle">Alle Tickets (Admin)</button>' : ''}
    <button class="knopf alt" data-k="zu">Schließen</button>`, async (a, b, o) => {
    if (a === 'zu') return fenster(null);
    if (a === 'alle') { direkt = false; return alle('offen') }
    if (a === 'meine') return meine();
    if (a === 'fehler' || a === 'idee') { art = a; o.querySelectorAll('.seg button').forEach(x => x.classList.toggle('an', x.dataset.k === a)); return }
    if (a === 'senden') {
      const text = o.querySelector('[data-text]').value.trim(), er = o.querySelector('.err');
      if (text.length < 3) { er.textContent = 'Bitte kurz beschreiben, worum es geht.'; return }
      b.disabled = true; er.textContent = 'Wird gesendet …';
      const d = { art, spiel: o.querySelector('[data-spiel]').value, text, stand };
      if (!navigator.onLine) { localStorage.setItem(OUT, JSON.stringify([...outbox(), d])); return fenster(`<h3>Gemerkt!</h3><p>Gerade ist kein Internet da. Dein Ticket wird automatisch gesendet, sobald du die App wieder mit Internet öffnest.</p><button class="knopf" data-k="zu">OK</button>`, () => fenster(null)) }
      try { const nr = await senden(d); fertig(nr) }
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
  const nr = await F.runTransaction(db, async tr => {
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
  if (d.stand) try { await F.setDoc(F.doc(db, 'ticket_stand', String(nr)), { uid: u.uid, stand: d.stand, t: F.serverTimestamp() }) } catch (e) { console.warn(e) }
  return nr;
}
/* Admin (Josef): alle Tickets, Filter offen/alle, Status + Antwort setzen, festgehaltenen Spielstand erst auf Knopfdruck zeigen */
let direkt = false;   // Liste über die rote Zahl geöffnet: Zurück schließt
export function alleOeffnen() { if (!document.getElementById('ticket')) stand = schnappschuss(); direkt = true; return alle('offen') }
export async function offeneAnzahl() {
  try { const { F, db } = await laden(); const s = await F.getDocs(F.query(F.collection(db, 'tickets'), F.where('status', 'in', ['neu', 'arbeit']))); return s.size } catch (e) { return 0 }
}
async function alle(filter) {
  const o = fenster(`<h3>Alle Tickets</h3><p>Lade …</p>`, () => { });
  const { F, db } = await laden();
  let L = [];
  try { L = (await F.getDocs(F.collection(db, 'tickets'))).docs.map(d => d.data()).sort((a, b) => b.nr - a.nr) }
  catch (x) { o.firstChild.innerHTML = '<h3>Alle Tickets</h3><p>Laden hat nicht geklappt.</p><button class="knopf alt" data-k="zu">Schließen</button>'; return }
  const offen = t => t.status === 'neu' || t.status === 'arbeit', sp = id => (SPIELE.find(x => x.id === id) || { name: 'Allgemein' }).name;
  const zeigen = () => {
    const V = filter === 'offen' ? L.filter(offen) : L;
    o.firstChild.innerHTML = `<h3>Alle Tickets</h3><div class="seg2"><button data-k="f-offen" class="${filter === 'offen' ? 'an' : ''}">Offen (${L.filter(offen).length})</button><button data-k="f-alle" class="${filter === 'alle' ? 'an' : ''}">Alle (${L.length})</button></div>`
      + (V.length ? V.map(t => `<div class="t${offen(t) ? ' offen' : ''}" data-nr="${t.nr}"><span class="st">${esc(STATUS[t.status] || t.status)}</span><b>Nr. ${t.nr} · ${t.art === 'idee' ? '💡 Idee' : '🐞 Fehler'}</b><small>${esc(sp(t.spiel))} · ${esc(t.name)} · Version ${esc(t.version || '?')} · ${esc(t.seite || '')}</small>${esc(t.text)}
        ${t.antwort ? `<div class="a"><small>Antwort</small>${esc(t.antwort)}</div>` : ''}
        <div class="k"><button data-k="stand" data-nr="${t.nr}">Spielstand anzeigen</button><button data-k="bearb" data-nr="${t.nr}">Bearbeiten</button></div><div class="mehr"></div></div>`).join('') : '<p>Keine Tickets.</p>')
      + '<button class="knopf alt" data-k="zurueck">Zurück</button>';
  };
  zeigen();
  o.onclick = async e => {
    if (e.target === o) return fenster(null);
    const b = e.target.closest('[data-k]'); if (!b) return; const a = b.dataset.k, nr = b.dataset.nr, box = nr && o.querySelector(`.t[data-nr="${nr}"] .mehr`);
    if (a === 'zurueck') { if (direkt) { direkt = false; return fenster(null) } return oeffnen() }
    if (a === 'f-offen' || a === 'f-alle') { filter = a.slice(2); return zeigen() }
    if (a === 'stand') {
      box.innerHTML = '<p>Lade …</p>';
      try { const s = await F.getDoc(F.doc(db, 'ticket_stand', nr)); let x = s.exists() ? s.data().stand : null; try { x = JSON.stringify(JSON.parse(x), null, 1) } catch (e) { } box.innerHTML = x ? `<pre>${esc(x)}</pre>` : '<p>Kein Spielstand gespeichert.</p>' }
      catch (x) { box.innerHTML = '<p>Laden hat nicht geklappt.</p>' }
      return;
    }
    if (a === 'bearb') {
      const t = L.find(x => String(x.nr) === nr);
      box.innerHTML = `<div class="k">${Object.entries(STATUS).map(([s, n]) => `<button data-k="st" data-s="${s}" data-nr="${nr}" class="${t.status === s ? 'an' : ''}">${n}</button>`).join('')}</div>
        <label style="margin-top:8px">Antwort an ${esc(t.name)}<textarea data-antw maxlength="1000">${esc(t.antwort || '')}</textarea></label><button class="knopf" data-k="speichern" data-nr="${nr}">Speichern</button>`;
      return;
    }
    if (a === 'st') { box.querySelectorAll('[data-k=st]').forEach(x => x.classList.toggle('an', x === b)); return }
    if (a === 'speichern') {
      const s = (box.querySelector('[data-k=st].an') || {}).dataset?.s || 'neu', antwort = box.querySelector('[data-antw]').value.trim().slice(0, 1000);
      b.disabled = true;
      try { await F.updateDoc(F.doc(db, 'tickets', nr), { status: s, antwort }); const t = L.find(x => String(x.nr) === nr); t.status = s; t.antwort = antwort; zeigen(); document.dispatchEvent(new CustomEvent('tickets-offen', { detail: L.filter(offen).length })) }
      catch (x) { b.disabled = false; b.textContent = 'Hat nicht geklappt – nochmal' }
    }
  };
}
function fertig(nr) {
  fenster(`<h3>Danke!</h3><p>Dein Ticket hat die <b>Nummer ${nr}</b>. Josef schaut es sich an. Die Antwort siehst du später unter „Meine Tickets“.</p>
    <button class="knopf" data-k="meine">Meine Tickets</button><button class="knopf alt" data-k="zu">Schließen</button>`, a => a === 'meine' ? meine() : fenster(null));
}
/* Glocke: „Meine Tickets ansehen“ */
export function meineOeffnen() { return meine() }
async function meine() {
  const o = fenster(`<h3>Meine Tickets</h3><p>Lade …</p><button class="knopf alt" data-k="zurueck">Zurück</button>`, a => oeffnen());
  try {
    const { F, db, auth } = await laden();
    const s = await F.getDocs(F.query(F.collection(db, 'tickets'), F.where('uid', '==', auth.currentUser.uid)));
    const L = s.docs.map(d => d.data()).sort((a, b) => b.nr - a.nr);
    const sp = id => (SPIELE.find(x => x.id === id) || { name: 'Allgemein' }).name;
    if (!document.getElementById('ticket')) return;
    const zeigen = () => {
      o.firstChild.innerHTML = `<h3>Meine Tickets</h3>${L.length ? L.map(t => `<div class="t${t.status === 'rueckfrage' ? ' rf' : ''}" data-nr="${t.nr}"><span class="st">${esc(STATUS[t.status] || t.status)}</span><b>Nr. ${t.nr} · ${t.art === 'idee' ? '💡 Idee' : '🐞 Fehler'}</b><small>${esc(sp(t.spiel))}</small>${esc(t.text)}${t.antwort ? `<div class="a"><small>${t.status === 'rueckfrage' ? 'Rückfrage von Josef' : 'Antwort'}</small>${esc(t.antwort)}</div>` : ''}${t.status === 'rueckfrage' ? `<label style="margin-top:8px">Deine Antwort<textarea data-rf maxlength="1000"></textarea></label><button class="knopf" data-k="rf" data-nr="${t.nr}">Senden</button>` : ''}</div>`).join('') : '<p>Du hast noch keine Tickets geschrieben.</p>'}
      <button class="knopf" data-k="neu">Neues Ticket</button><button class="knopf alt" data-k="zu">Schließen</button>`;
    };
    zeigen();
    o.onclick = async e => {
      if (e.target === o) return fenster(null); const b = e.target.closest('[data-k]'); if (!b) return;
      if (b.dataset.k === 'rf') {
        const t = L.find(x => String(x.nr) === b.dataset.nr), ta = b.parentNode.querySelector('[data-rf]'), w = ta.value.trim();
        if (!w) { ta.focus(); return }
        const text = (t.text + '\n\nAntwort auf die Rückfrage: ' + w).slice(0, 3000);
        if (text.length <= t.text.length) { b.textContent = 'Zu lang – bitte kürzer'; return }
        b.disabled = true;
        try { await F.updateDoc(F.doc(db, 'tickets', String(t.nr)), { status: 'neu', text }); t.status = 'neu'; t.text = text; zeigen() }
        catch (x) { b.disabled = false; b.textContent = 'Hat nicht geklappt – nochmal' }
        return;
      }
      b.dataset.k === 'neu' ? oeffnen() : fenster(null);
    };
  } catch (x) { console.warn(x); const p = o.querySelector('p'); if (p) p.textContent = 'Laden hat nicht geklappt. Internet da?' }
}
