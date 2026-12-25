/* Benachrichtigungs-Glocke auf der Startseite (Auftrag A, Josef 21.12.2026)
   Quellen:
     - Realtime DB glocke/<uid>/<id> = {a: Art, k: Kurztext, l: Langtext, z: Ziel, t: Zeit, r: gelesen-Zeit, g: Gruppe, von, vn}
       schreibt der Push-Dienst auf dem NUC (rekord, dran, ticket) bzw. der Gastgeber (abgelehnt = Absage aufs Anklopfen)
     - Einladungen (einladungen/<uid>, über tisch.js) mit „Annehmen“ / „Ablehnen“
     - Anklopfen an meinem Tisch (nur Gastgeber, über tisch.js) mit „Reinlassen“ / „Ablehnen“
     - Spielzeit-Anfragen (zeitanfrage/<uid>, zeit-sicht.js) mit „Erlauben“ / „Nein“, ohne Push
     - neue Spiele in der Sammlung (auf dem Handy gemerkt, im Account gesichert: glocke-spiele)
   Neue Arten: in ART eintragen (Symbol, Sammeltext) und im Push-Dienst bzw. Absender schreiben. */
import { SPIELE } from './spiele.js';

const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = () => window.Tisch;
const TAG = 864e5;
const ART = {
  rekord: { s: '🏆', viele: (n, x) => `${x.vn || 'Jemand'} hat ${n} deiner Rekorde geknackt` },
  dran: { s: '🎲', viele: n => `Du bist an ${n} Tischen dran` },
  einladung: { s: '✉️' },
  anklopfen: { s: '🚪' },
  zeit: { s: '⏱️' },
  abgelehnt: { s: '🙅', viele: n => `${n} Absagen` },
  neu: { s: '✨', viele: n => `${n} neue Spiele` },
  info: { s: '📣', viele: n => `${n} Neuigkeiten` },
  ticket: { s: '📝', viele: n => `${n} Antworten auf deine Tickets` }
};

let fb = null, uid = null, off = null, db = {}, anfr = {}, onChange = () => { }, offen = false, auf = null, detail = null, fehler = '';
const lokalGelesen = () => new Set(ls.get('glocke-gelesen') || []);
function lokalLesen(ids) { const s = lokalGelesen(); ids.forEach(i => s.add(i)); ls.set('glocke-gelesen', [...s].slice(-300)) }

/* ---------- Neuigkeiten in der App (Plan X9: Josef entscheidet je Neuerung, ob sie hier steht) ----------
   Nur für bestehende Accounts: wer die Glocke zum ersten Mal sieht (neuer Account/neues Handy ohne Abgleich), bekommt sie nicht. */
const INFOS = [
  { id: 'kniffel-cpu', k: 'Neu: Kniffel gegen den Computer', l: 'Bei Kniffel kannst du jetzt gegen den Computer spielen: „+ Mitspieler“ → Computer. Es gibt Leicht, Mittel und Schwer.' },
  { id: 'gruppen', k: 'Neu: Spielegruppen auf der Startseite', l: 'Deine Spiele liegen in Feldern: Karten, Brett & Würfel, Partyspiele, Knobeln, Rekordjagd. Feld antippen = Spiele zeigen.' },
  { id: 'tagesaufgabe', k: 'Neu: Tagesaufgabe', l: 'Jeden Tag 2 Aufgaben. Jeder geschaffte Tag macht es schwerer, 2 verpasste Tage pro Woche sind frei.\n\nStartseite → „🎯 Aufgabe“.' },
  { id: 'spielzeit', k: 'Neu: Deine Spielzeit ist privat', l: 'Wer deine Spielzeit sieht, kannst du selbst freigeben: ☰ Mein Bereich → „Wer sieht meine Spielzeit?“' },
];
/* ---------- neue Spiele: beim ersten Mal alles als bekannt merken (keine Meldung), danach nur Neues ---------- */
function neueSpiele() {
  const ids = SPIELE.filter(s => !s.buch).map(s => s.id), st = ls.get('glocke-spiele');
  if (!st || !Array.isArray(st.bekannt)) { ls.set('glocke-spiele', { bekannt: ids, neu: {}, infoBekannt: INFOS.map(x => x.id), info: {} }); return }
  const n = ids.filter(i => !st.bekannt.includes(i));
  let geaendert = false;
  if (!Array.isArray(st.infoBekannt)) { st.infoBekannt = []; st.info = {} }
  INFOS.filter(x => !st.infoBekannt.includes(x.id)).forEach(x => { st.infoBekannt.push(x.id); st.info[x.id] = Date.now(); geaendert = true });
  for (const [i, t] of Object.entries(st.info || {})) if (Date.now() - t > 30 * TAG) { delete st.info[i]; geaendert = true }
  if (n.length) { n.forEach(i => st.neu[i] = Date.now()); st.bekannt = [...st.bekannt, ...n]; geaendert = true }
  for (const [i, t] of Object.entries(st.neu || {})) if (Date.now() - t > 30 * TAG) { delete st.neu[i]; geaendert = true }
  if (geaendert) ls.set('glocke-spiele', st);
}

/* ---------- alle Meldungen, neueste oben ---------- */
function eintraege() {
  const gel = lokalGelesen(), L = [];
  for (const [id, x] of Object.entries(db)) if (x && x.a) L.push({ id, quelle: 'db', art: x.a, kurz: x.k || '', lang: x.l || '', ziel: x.z || '', t: x.t || 0, gelesen: !!x.r, g: x.g || '', vn: x.vn || '' });
  for (const [von, x] of Object.entries(anfr)) if (x && !x.nein) L.push({ id: 'zeit_' + von, quelle: 'zeit', von, art: 'zeit',
    kurz: `${x.n || 'Jemand'} möchte deine Spielzeit sehen`, t: x.t || 0, gelesen: gel.has('zeit_' + von + (x.t || '')) });
  const t = T();
  if (t) {
    for (const [from, e] of t.einladungen) L.push({ id: 'einl_' + from, quelle: 'einl', from, art: 'einladung', kurz: `${e.von || 'Jemand'} lädt dich an den Tisch ein`, t: e.t || 0, gelesen: gel.has('einl_' + from + (e.t || '')) });
    for (const [von, k] of t.klopfen) L.push({ id: 'klopf_' + von, quelle: 'klopf', von, art: 'anklopfen', kurz: `${k.name || 'Jemand'} klopft an deinem Tisch an`, t: k.t || 0, gelesen: gel.has('klopf_' + von + (k.t || '')) });
  }
  const st = ls.get('glocke-spiele');
  if (st && st.neu) for (const [gid, tt] of Object.entries(st.neu)) { const s = SPIELE.find(x => x.id === gid); if (s) L.push({ id: 'neu_' + gid, quelle: 'neu', art: 'neu', kurz: `Neu: ${s.name}`, ziel: 'spiel:' + s.datei, t: tt, gelesen: gel.has('neu_' + gid), g: 'neu' }) }
  if (st && st.info) for (const [iid, tt] of Object.entries(st.info)) { const x = INFOS.find(y => y.id === iid); if (x) L.push({ id: 'info_' + iid, quelle: 'info', art: 'info', kurz: x.k, lang: x.l, t: tt, gelesen: gel.has('info_' + iid) }) }
  return L.sort((a, b) => b.t - a.t);
}
const lokalId = x => x.quelle === 'einl' ? 'einl_' + x.from + x.t : x.quelle === 'klopf' ? 'klopf_' + x.von + x.t
  : x.quelle === 'zeit' ? 'zeit_' + x.von + x.t : x.id;
export const anzahl = () => eintraege().filter(x => !x.gelesen).length;

async function lesen(L) {
  const dbIds = L.filter(x => x.quelle === 'db' && !x.gelesen).map(x => x.id);
  lokalLesen(L.filter(x => x.quelle !== 'db').map(lokalId));
  if (dbIds.length && fb) { const u = {}; dbIds.forEach(i => u[i + '/r'] = fb.F.dbTime()); await fb.F.update(fb.R('glocke/' + uid), u).catch(() => { }) }
  zeigen(); onChange();
}
function weg(x) { if (x.quelle === 'db' && fb) fb.F.remove(fb.R('glocke/' + uid + '/' + x.id)).catch(() => { }) }

/* ---------- Anzeige ---------- */
const CSS = `
#glocke{position:fixed;inset:0;z-index:90;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#glocke>div{background:#fff;color:#14243a;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}
#glocke h3{margin:0 0 10px;font-size:23px;display:flex;align-items:center;gap:8px}
#glocke h3 button{margin-left:auto}
#glocke .gl-leer{text-align:center;color:#53647b;margin:24px 0;font-size:19px}
#glocke .gl-m{display:block;width:100%;text-align:left;border:0;background:#eef2f8;border-radius:16px;padding:12px 12px;margin:0 0 8px;font:500 18px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif;color:#14243a;cursor:pointer;min-height:56px}
#glocke .gl-m.neu{background:#fff6dc;font-weight:700;box-shadow:inset 4px 0 0 #e0a100}
#glocke .gl-m small{display:block;color:#53647b;font-weight:500;font-size:15px;margin-top:2px}
#glocke .gl-k{display:flex;gap:8px;margin:-2px 0 10px}
#glocke .gl-k button,#glocke .gl-x{flex:1;min-height:48px;border-radius:24px;border:0;font:600 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;background:#e3e8ef;color:#14243a}
#glocke .gl-k button.ja,#glocke .gl-x.ja{background:#2fb35a;color:#fff}
#glocke .gl-x{display:block;width:100%;margin:8px 0 0}
#glocke .gl-alle{white-space:nowrap;background:none;border:0;color:#17599f;font:600 15px Atkinson Hyperlegible Next,system-ui,sans-serif;text-decoration:underline;min-height:44px;cursor:pointer}
#glocke .gl-gr{margin:0 0 8px 14px}
#glocke .gl-lang{white-space:pre-wrap;background:#eef2f8;border-radius:14px;padding:12px;margin:0 0 10px;font-size:18px}
#glocke .gl-err{color:#b3261e;font-weight:600;margin:0 0 8px}`;
let css = false;
const wann = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tag${m >= 2880 ? 'en' : ''}` };
function zeile(x) {
  const sym = (ART[x.art] || {}).s || '🔔';
  let h = `<button class="gl-m${x.gelesen ? '' : ' neu'}" data-g="m" data-id="${esc(x.id)}">${sym} ${esc(x.kurz)}<small>${wann(x.t)}</small></button>`;
  if (x.art === 'einladung') h += `<div class="gl-k"><button class="ja" data-g="einl-ja" data-id="${esc(x.id)}">Annehmen</button><button data-g="einl-nein" data-id="${esc(x.id)}">Ablehnen</button></div>`;
  if (x.art === 'anklopfen') h += `<div class="gl-k"><button class="ja" data-g="klopf" data-id="${esc(x.id)}">Reinlassen / Ablehnen</button></div>`;
  if (x.art === 'zeit') h += `<div class="gl-k"><button class="ja" data-g="zeit-ja" data-id="${esc(x.id)}">Erlauben</button><button data-g="zeit-nein" data-id="${esc(x.id)}">Nein</button></div>`;
  if (x.art === 'rekord' && /^spiel:/.test(x.ziel)) h += `<div class="gl-k"><button class="ja" data-g="spielen" data-id="${esc(x.id)}">Jetzt spielen</button></div>`;
  return h;
}
function zeigen() {
  let d = document.getElementById('glocke');
  if (!offen) { if (d) d.remove(); return }
  if (!css) { css = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st) }
  if (!d) { d = document.createElement('div'); d.id = 'glocke'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Meldungen'); document.body.appendChild(d); d.addEventListener('click', klick) }
  const L = eintraege();
  let h;
  if (detail) {
    const x = L.find(y => y.id === detail);
    if (!x) { detail = null; return zeigen() }
    h = `<h3>${(ART[x.art] || {}).s || '🔔'} ${esc(x.kurz)}</h3>${x.lang ? `<div class="gl-lang">${esc(x.lang)}</div>` : ''}
      ${/^spiel:/.test(x.ziel) ? `<button class="gl-x ja" data-g="spielen" data-id="${esc(x.id)}">Jetzt spielen</button>` : ''}${x.art === 'ticket' ? `<button class="gl-x" data-g="tickets">Meine Tickets ansehen</button>` : ''}<button class="gl-x" data-g="zurueck">Zurück</button>`;
  } else {
    h = `<h3>🔔 Meldungen ${L.some(x => !x.gelesen) ? '<button class="gl-alle" data-g="alle">Alle als gelesen markieren</button>' : ''}</h3>${fehler ? `<p class="gl-err">${esc(fehler)}</p>` : ''}`;
    if (!L.length) h += '<p class="gl-leer">Keine neuen Meldungen</p>';
    const gruppen = {}; L.forEach(x => { if (x.g) (gruppen[x.g] = gruppen[x.g] || []).push(x) });
    const fertig = new Set();
    for (const x of L) {
      if (fertig.has(x.id)) continue;
      const gr = x.g && gruppen[x.g];
      if (gr && gr.length > 1) {
        gr.forEach(y => fertig.add(y.id));
        const ungel = gr.some(y => !y.gelesen), txt = ((ART[x.art] || {}).viele || (n => `${n} Meldungen`))(gr.length, x);
        h += `<button class="gl-m${ungel ? ' neu' : ''}" data-g="gruppe" data-id="${esc(x.g)}">${(ART[x.art] || {}).s || '🔔'} ${esc(txt)} ${auf === x.g ? '▾' : '▸'}<small>${wann(x.t)}</small></button>`;
        if (auf === x.g) h += `<div class="gl-gr">${gr.map(zeile).join('')}</div>`;
        continue;
      }
      h += zeile(x);
    }
    h += `<button class="gl-x" data-g="zu">Schließen</button>`;
  }
  d.innerHTML = `<div>${h}</div>`;
}
async function klick(e) {
  const d = document.getElementById('glocke');
  if (e.target === d) return schliessen();
  const b = e.target.closest('[data-g]'); if (!b) return;
  const g = b.dataset.g, L = eintraege(), x = L.find(y => y.id === b.dataset.id);
  fehler = '';
  if (g === 'zu') return schliessen();
  if (g === 'alle') return lesen(L);
  if (g === 'zurueck') { detail = null; return zeigen() }
  if (g === 'tickets') { schliessen(); return import('./ticket.js').then(m => m.meineOeffnen && m.meineOeffnen()) }
  if (g === 'gruppe') { const gr = L.filter(y => y.g === b.dataset.id); auf = auf === b.dataset.id ? null : b.dataset.id; return lesen(gr) }
  if (!x) return;
  if (g === 'einl-ja' || g === 'einl-nein') {
    b.disabled = true; b.textContent = 'Einen Moment …';
    const r = await T().einladungAntwort(x.from, g === 'einl-ja');
    lokalLesen([lokalId(x)]);
    if (r) { fehler = r; return zeigen() }
    if (g === 'einl-ja') return schliessen();
    return zeigen();
  }
  if (g === 'zeit-ja' || g === 'zeit-nein') {
    b.disabled = true;
    try { await (await import('./zeit-sicht.js')).antworte(x.von, g === 'zeit-ja') }
    catch (err) { console.warn('Spielzeit-Anfrage', err); fehler = navigator.onLine ? 'Hat nicht geklappt. Bitte später nochmal probieren.' : 'Dafür braucht es Internet.' }
    return zeigen();   // der Eintrag verschwindet über den Lauscher
  }
  if (g === 'klopf') { lokalLesen([lokalId(x)]); schliessen(); return T().klopfDialog(x.von) }
  if (g === 'spielen') { await lesen([x]); location.href = x.ziel.slice(6); return }
  if (g === 'm') {
    await lesen([x]);
    if (x.art === 'dran') { weg(x); const c = x.ziel.replace(/^tisch:/, ''); schliessen(); if (T() && T().code === c && T().go) T().go(); return }
    if (x.lang) { detail = x.id; return zeigen() }
    if (/^spiel:/.test(x.ziel)) { location.href = x.ziel.slice(6); return }
  }
}
let zuCb = null;
export function oeffnen(cb) { offen = true; auf = null; detail = null; fehler = ''; zuCb = cb || null; zeigen() }
export function schliessen() { if (!offen) return; offen = false; zeigen(); const c = zuCb; zuCb = null; if (c) c() }
export const istOffen = () => offen;

/* ---------- Start: nur mit Account ---------- */
export async function start(cb) {
  onChange = cb || onChange;
  neueSpiele();
  const t = T(); if (t && t.on && !start.tisch) { start.tisch = true; t.on(() => { if (offen) zeigen(); onChange() }) }
  try { fb = fb || await import('./fb.js'); await fb.auth.authStateReady() } catch (e) { return }
  const u = fb.auth.currentUser && !fb.auth.currentUser.isAnonymous ? fb.auth.currentUser.uid : null;
  if (u === uid) return onChange();
  if (off) { off(); off = null } db = {}; anfr = {}; uid = u;
  if (uid) {
    const hoer = (pfad, f) => fb.F.onValue(fb.R(pfad + uid), s => { f(s.val() || {}); if (offen) zeigen(); onChange() }, () => { });
    const a = hoer('glocke/', v => { db = v }), z = hoer('zeitanfrage/', v => { anfr = v });
    off = () => { a(); z() };
  }
  onChange();
}
