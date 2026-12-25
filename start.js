/* Startseite (Tickets 1–3, 20.12.): EINE Liste
   - Kopf mit ☰ = Mein Bereich (mein.js)
   - Tisch-Zeile (neuer Tisch / Code eingeben bzw. „zurück zum Tisch“) · Leute online mit „+“ · Spiele & Ordner
   - eigene Startseite je Account (Reihenfolge, Ordner, Unterordner, "Neu"-Markierung), gespeichert im Account
   - Tisch-Bildschirm mit Code + QR, Spielwahl, Abstimmung, Online-Liste mit "+"
   - Zurückwischen: schließt Fenster/Ordner, oben auf der Startseite erst Rückfrage „App verlassen?“
   - gemerkte Spiel-Einstellungen werden im Account gespeichert (gleich auf jedem Handy) */
import { SPIELE, KACHELN, SPIEL, TISCHSPIELE, GRUPPEN } from './spiele.js';
import './buch.js';   // Spielebuch: gemerkte Ergebnisse verschicken
import QR from './qr.js';
import { naechster, antworte } from './sicht.js';
import * as M from './mein.js';
import { spitz, laden as spitzLaden } from './spitz.js';
import * as GL from './glocke.js';   // Benachrichtigungs-Glocke (Auftrag A, 21.12.)

const app = document.getElementById('app');
const T = () => window.Tisch;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const ss = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const who = () => (window.Konto && Konto.user) || (window.Auth && Auth.konto) || null;
const rid = () => Math.random().toString(36).slice(2, 9);
const ZURUECK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/* ================= gemerkte Einstellungen im Account ================= */
const EINST = [...['kniffel', 'vier-gewinnt', 'muehle', 'schiffe', 'stiche', 'watten', 'kritisch', 'neunerln', 'drei-in-reih', 'maexle', 'weidezaun', 'paare-duell', 'schwindler', 'wortverbot', 'schnellzeichner', 'schaetzmeister'].map(i => 'regeln-' + i), 'kniffel-dice', 'nn-cfg', 'wa-cfg', 'kr-cfg', 'animationen', 'karten-gross', 'linkshaender', 'wach', 'profil', 'lernhilfe', 'themenwahl', 'glocke-spiele', 'glocke-gelesen', 'meine-rekorde', 'meine-serien', 'angeben-gesendet', 'angeben-zuletzt', 'neu-spielzeit', 'neu-tagesaufgabe'];   // gemerkte Regeln je Spiel, Kniffel-Würfel, Siege Neunerln/Watten
const fp = d => JSON.stringify(EINST.map(k => [k, d[k] ?? null]));
let syncLauf = false;
async function syncEinst() {
  const u = who(); if (!u || syncLauf || !window.Konto) return;
  syncLauf = true;
  try {
    const mk = 'einst-sync:' + u.uid, meta = ls.get(mk) || { t: 0, h: '' };
    const local = {}; EINST.forEach(k => { const v = localStorage.getItem(k); if (v != null) local[k] = v });
    const r = await Konto.store.get('einstellungen');
    if (r && r.t > meta.t) {   // anderes Handy hat Neueres gespeichert → übernehmen
      EINST.forEach(k => { if (r.d && r.d[k] != null) localStorage.setItem(k, r.d[k]); else localStorage.removeItem(k) });
      ls.set(mk, { t: r.t, h: fp(r.d || {}) });
      if (window.Auth && Auth.einst) Auth.einst(); kopf();
    } else if (fp(local) !== meta.h) {   // hier geändert → hochladen
      const t = Date.now(); await Konto.store.set('einstellungen', { t, d: local }); ls.set(mk, { t, h: fp(local) });
    }
  } catch (e) { console.warn('Einstellungen', e) } finally { syncLauf = false }
}

/* ================= eigene Startseite (Ordner + Reihenfolge) ================= */
let lay = null, layUid = null;
const neuLayout = () => ({ t: 0, known: SPIELE.map(s => s.id), root: KACHELN.map(s => ({ g: s.id })) });
function ladeLayout() {
  const u = who(); if (!u) return null;
  if (layUid === u.uid && lay) return lay;
  layUid = u.uid; lay = ls.get('startseite:' + u.uid) || neuLayout();
  if (window.Konto) Konto.store.get('startseite').then(r => {
    if (r && r.root && r.t > (lay.t || 0) && layUid === u.uid) { lay = r; ls.set('startseite:' + u.uid, lay); render() }
    else if (!r && lay.t) Konto.store.set('startseite', lay).catch(() => { });
  }).catch(() => { });
  return lay;
}
let saveT = null;
function speichere() {
  lay.t = Date.now(); ls.set('startseite:' + layUid, lay);
  clearTimeout(saveT); const l = lay; saveT = setTimeout(() => window.Konto && Konto.store.set('startseite', l).catch(e => console.warn('Startseite', e)), 600);
}
function ordner(list, id) { for (const it of list) { if (it.f === id) return it; if (it.f) { const x = ordner(it.items, id); if (x) return x } } return null }
let pfad = ss.get('pfad') || [];
function aktListe() {
  let list = lay.root, namen = [];
  for (const id of pfad) { const o = list.find(x => x.f === id); if (!o) { pfad = []; ss.set('pfad', null); return { list: lay.root, namen: [] } } list = o.items; namen.push(o.name) }
  return { list, namen };
}
function alleOrdner(list = lay.root, vor = '') { const r = []; for (const it of list) if (it.f) { const n = vor ? vor + ' › ' + it.name : it.name; r.push({ o: it, n }, ...alleOrdner(it.items, n)) } return r }
function ueberall(id, list = lay.root) { return list.some(it => it.g === id || (it.f && ueberall(id, it.items))) }
function spieleIn(o) { const r = []; (function z(l) { l.forEach(it => it.g ? r.includes(it.g) || r.push(it.g) : z(it.items)) })(o.items); return r.filter(id => SPIEL[id] && !SPIEL[id].versteckt) }
let shown = [];   // was gerade angezeigt wird (inkl. neuer Spiele oben)
function zeigeListe() {
  const { list } = aktListe();
  const neu = pfad.length ? [] : KACHELN.filter(s => !lay.known.includes(s.id)).map(s => ({ g: s.id, neu: true }));
  shown = [...neu, ...list.filter(it => it.f || (SPIEL[it.g] && !SPIEL[it.g].versteckt))];
  return shown;
}
function zurueckschreiben(neueReihe, angefasst) {   // shown (umsortiert) → gespeicherte Liste
  if (angefasst && angefasst.neu) { delete angefasst.neu; if (!lay.known.includes(angefasst.g)) lay.known.push(angefasst.g) }
  const { list } = aktListe();
  const rest = neueReihe.filter(x => !x.neu);
  list.splice(0, list.length, ...rest);
  speichere();
}

function kachel(it, i) {
  if (it.f) {
    const g = spieleIn(it).slice(0, 4).map(id => `<i class="${SPIEL[id].farbe}">${SPIEL[id].svg}</i>`).join('');
    const n = it.items.filter(x => !(x.g && SPIEL[x.g] && SPIEL[x.g].versteckt)).length;
    return `<button class="tile ord" data-i="${i}" data-f="${esc(it.f)}"><span class="mini">${g}</span><b>${esc(it.name)}</b><span>${n === 1 ? '1 Eintrag' : n + ' Einträge'}</span></button>`;
  }
  const s = SPIEL[it.g];
  return `<a class="tile ${s.farbe}" href="${s.datei}" data-i="${i}" draggable="false">${s.svg}<b>${esc(s.name)}</b><span>${esc(s.info)}</span>${it.neu ? '<em class="neu">Neu</em>' : ''}</a>`;
}
/* ================= Spielegruppen (Plan X8, Josef 21.12.2026) =================
   „Automatisch“ (Standard): große Felder Karten / Brett & Würfel / Partyspiele / Knobeln / Rekordjagd (Gruppe steht je Spiel in spiele.js), darunter Spielebuch.
   Antippen = Feld wird groß (Fenster #gruppe), schließen mit Zurückwischen, Tippen daneben oder ✕.
   „Selbst sortieren“ = eigene Startseite wie bisher. Wer schon eigene Ordner/Reihenfolge hat, bleibt dort (nichts geht verloren).
   Gespeichert im Startseiten-Layout des Accounts (lay.modus); ohne Eintrag wird aus dem Layout abgeleitet. */
function eigeneSortierung(l) {
  if (l.root.some(x => x.f)) return true;
  const ist = l.root.filter(x => x.g && SPIEL[x.g] && !SPIEL[x.g].versteckt).map(x => x.g), soll = KACHELN.map(x => x.id).filter(id => ist.includes(id));
  return ist.join() !== soll.join();
}
function modus() { const l = ladeLayout(); if (!l) return 'auto'; return l.modus || (eigeneSortierung(l) ? 'selbst' : 'auto') }
function setzeModus(m) {
  const l = ladeLayout(); if (!l || (m !== 'auto' && m !== 'selbst')) return;
  if (m === 'selbst' && !eigeneSortierung(l))   // noch nichts Eigenes: mit den 3 Gruppen als eigenen Ordnern starten
    l.root = [...GRUPPEN.map(g => ({ f: rid(), name: g.name, items: KACHELN.filter(x => x.gruppe === g.id).map(x => ({ g: x.id })) })), ...KACHELN.filter(x => !x.gruppe).map(x => ({ g: x.id }))];
  l.modus = m;
  while (pfad.length) { pfad.pop(); raus('ordner') } ss.set('pfad', null);
  speichere(); render();
}
window.Startseite = { modus, setzeModus };
const gruppeNeu = id => !lay.known.includes(id);
function autoSeite() {
  const felder = GRUPPEN.map(g => {
    const l = KACHELN.filter(x => x.gruppe === g.id), z = l.length > 4 ? 3 : 4;   // Josef 25.12.: wenige große Symbole, Rest als „+N“
    return `<button class="gfeld gr-${g.id}" data-gr="${g.id}" aria-label="${esc(g.name)}"><span class="mini gmini">${l.slice(0, z).map(x => `<i class="${x.farbe}">${x.svg}</i>`).join('')}${l.length > z ? `<u>+${l.length - z}</u>` : ''}</span><b>${esc(g.name)}</b>${l.some(x => gruppeNeu(x.id)) ? '<em class="neu">Neu</em>' : ''}</button>`;
  }).join('');
  const buch = SPIELE.filter(x => x.buch).map(x => `<a class="tile gfeld ${x.farbe}" href="${x.datei}">${x.svg}<b>${esc(x.name)}</b></a>`).join('');
  return `<div class="gruppen" id="gruppen">${felder}${buch}</div>`;
}
let grOffen = null;
function gruppeAuf(id, von) {
  const g = GRUPPEN.find(x => x.id === id); if (!g) return;
  let o = document.getElementById('gruppe');
  if (!o) { o = document.createElement('div'); o.id = 'gruppe'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); o.addEventListener('click', gruppeKlick) }
  o.setAttribute('aria-label', g.name);
  o.innerHTML = `<div class="gin"><div class="gkopf"><h2>${esc(g.name)}</h2><button class="gzu" data-gz aria-label="Schließen">✕</button></div>
    <div class="ggrid">${KACHELN.filter(x => x.gruppe === id).map(x => `<a class="tile ${x.farbe}" href="${x.datei}" data-gs="${x.id}">${x.svg}<b>${esc(x.name)}</b>${gruppeNeu(x.id) ? '<em class="neu">Neu</em>' : ''}</a>`).join('')}</div></div>`;
  if (von && ls.get('animationen') !== 'wenig' && o.firstChild.animate) {   // Feld „wächst“ an seiner Stelle auf
    const r = von.getBoundingClientRect(), p = o.firstChild.getBoundingClientRect();
    o.firstChild.animate([{ transform: `translate(${r.left + r.width / 2 - p.left - p.width / 2}px,${r.top + r.height / 2 - p.top - p.height / 2}px) scale(${Math.max(.2, r.width / p.width)})`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
  if (!grOffen) rein('gruppe');
  grOffen = id;
}
function gruppeZu(ausVerlauf) { const o = document.getElementById('gruppe'); if (o) o.remove(); const war = grOffen; grOffen = null; if (war && !ausVerlauf) raus('gruppe') }
function gruppeKlick(e) {
  if (e.target === e.currentTarget || e.target.closest('[data-gz]')) return gruppeZu();
  const a = e.target.closest('[data-gs]');
  if (a && gruppeNeu(a.dataset.gs)) {   // geöffnet = nicht mehr „Neu“ (gleich sichern, die Seite wechselt sofort)
    lay.known.push(a.dataset.gs); lay.t = Date.now(); ls.set('startseite:' + layUid, lay);
    if (window.Konto) Konto.store.set('startseite', lay).catch(() => { });
  }
}

/* Zuletzt gespielt (Josef 22.12.): bis zu 3 Spiele, ein Tipp statt zwei (gemerkt in auth.js) */
function zuletztReihe() {
  const ids = (ls.get('zuletzt') || []).map(n => n === 'alm-paare' ? 'paare-duell' : n);
  const l = [...new Set(ids)].map(n => KACHELN.find(x => x.datei === n + '.html')).filter(Boolean).slice(0, 3);
  if (!l.length) return '';
  return `<nav class="zuletzt" aria-label="Zuletzt gespielt"><div>${l.map(s => `<a class="tile ${s.farbe}" href="${s.datei}">${s.svg}<b>${esc(s.name)}</b></a>`).join('')}</div></nav>`;
}
function startseite() {
  if (!ladeLayout()) return '';
  if (modus() === 'auto') return zuletztReihe() + autoSeite();
  const { namen } = aktListe(), items = zeigeListe();
  return `${namen.length ? '' : zuletztReihe()}${namen.length ? `<div class="pfad"><button class="hoch" data-act="hoch" aria-label="Zurück">${ZURUECK}</button><b>${esc(namen[namen.length - 1])}</b></div>` : ''}
  <div class="grid" id="grid" data-izeile>${items.map(kachel).join('')}<button class="tile neuord" data-act="neuordner"><b>+ Ordner ${I.knopf('Spiel lange drücken und ziehen = verschieben, auf einen Ordner ziehen = hineinlegen. Lange drücken ohne Ziehen zeigt mehr.')}</b><span>${pfad.length ? 'Unterordner anlegen' : 'Spiele sortieren'}</span></button></div>`;
}

/* ---- lange drücken / ziehen ---- */
let P = null, unterdruecke = false;
function down(x, y, el) {
  P = { el, x0: x, y0: y, mode: 'press' };
  P.timer = setTimeout(() => { if (!P) return; P.mode = 'long'; el.classList.add('lift'); try { navigator.vibrate && navigator.vibrate(25) } catch (e) { } }, 450);
}
function move(x, y, ev) {
  if (!P) return;
  const d = Math.hypot(x - P.x0, y - P.y0);
  if (P.mode === 'press') { if (d > 10) { clearTimeout(P.timer); P = null } return }
  if (ev.cancelable) ev.preventDefault();
  if (P.mode === 'long' && d > 8) {
    P.mode = 'drag';
    const r = P.el.getBoundingClientRect();
    P.dx = x - r.left; P.dy = y - r.top;
    P.ghost = P.el.cloneNode(true); P.ghost.classList.add('ghost'); P.ghost.style.width = r.width + 'px'; P.ghost.style.height = r.height + 'px';
    document.body.appendChild(P.ghost); P.el.classList.add('platz');
  }
  if (P.mode !== 'drag') return;
  P.ghost.style.transform = `translate(${x - P.dx}px,${y - P.dy}px)`;
  const t = document.elementFromPoint(x, y), z = t && t.closest('#grid [data-i], [data-act=hoch]');
  document.querySelectorAll('.drop').forEach(e => e.classList.remove('drop'));
  P.into = null;
  if (!z || z === P.el) return;
  const src = shown[+P.el.dataset.i];
  if (z.dataset.act === 'hoch' || (z.dataset.f && src.g)) { z.classList.add('drop'); P.into = z; return }
  const kids = [...P.el.parentNode.children];
  if (kids.indexOf(z) > kids.indexOf(P.el)) z.after(P.el); else z.before(P.el);
}
function up() {
  if (!P) return;
  clearTimeout(P.timer);
  const p = P; P = null;
  p.el.classList.remove('lift', 'platz');
  if (p.ghost) p.ghost.remove();
  document.querySelectorAll('.drop').forEach(e => e.classList.remove('drop'));
  if (p.mode === 'press') return;
  unterdruecke = true; setTimeout(() => unterdruecke = false, 400);
  const it = shown[+p.el.dataset.i];
  if (p.mode === 'long') return menue(it);
  if (p.into) {
    const rest = shown.filter(x => x !== it);
    if (p.into.dataset.act === 'hoch') {
      const eltern = pfad.length > 1 ? ordner(lay.root, pfad[pfad.length - 2]).items : lay.root;
      if (!eltern.some(x => it.g ? x.g === it.g : x === it)) eltern.push(it.g ? { g: it.g } : it);
    } else {
      const o = ordner(lay.root, p.into.dataset.f);
      if (!o.items.some(x => x.g === it.g)) o.items.push({ g: it.g });
    }
    zurueckschreiben(rest, it);
  } else {
    const reihe = [...document.querySelectorAll('#grid [data-i]')].map(e => shown[+e.dataset.i]);
    zurueckschreiben(reihe, it);
  }
  render();
}
app.addEventListener('touchstart', e => { const el = e.target.closest('#grid [data-i]'); if (el && e.touches.length === 1) down(e.touches[0].clientX, e.touches[0].clientY, el) }, { passive: true });
app.addEventListener('touchmove', e => { if (P) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false });
app.addEventListener('touchend', up); app.addEventListener('touchcancel', () => { if (P && P.mode === 'press') { clearTimeout(P.timer); P = null } else up() });
app.addEventListener('mousedown', e => { if (e.button) return; const el = e.target.closest('#grid [data-i]'); if (el) { e.preventDefault(); down(e.clientX, e.clientY, el) } });
addEventListener('mousemove', e => { if (P) move(e.clientX, e.clientY, e) });
addEventListener('mouseup', up);
app.addEventListener('contextmenu', e => { if (e.target.closest('#grid')) e.preventDefault() });
app.addEventListener('dragstart', e => e.preventDefault());
app.addEventListener('click', e => { if (unterdruecke && e.target.closest('#grid')) { e.preventDefault(); e.stopPropagation() } }, true);

/* ---- Menü (unten aufklappend) ---- */
function sheet(html, onAct, frei) {   // frei: ohne Eintrag im Verlauf (Rückfrage „App verlassen?“)
  let s = document.getElementById('sheet');
  if (!html) { if (s) { s.remove(); if (!s.dataset.frei) raus('sheet') } return }
  if (!s) { s = document.createElement('div'); s.id = 'sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); document.body.appendChild(s); if (frei) s.dataset.frei = 1; else rein('sheet') }
  s.innerHTML = `<div class="in">${html}</div>`;
  s.onclick = e => { if (e.target === s) return sheet(null); const b = e.target.closest('[data-s]'); if (b) onAct(b.dataset.s, s) };
  s.onsubmit = e => { e.preventDefault(); onAct('ok', s) };
  const f = s.querySelector('input'); if (f) setTimeout(() => f.focus(), 50);
}
function menue(it) {
  const { list } = aktListe();
  if (it.f) {
    return sheet(`<h2>Ordner „${esc(it.name)}“</h2>
      <button data-s="umb">Umbenennen</button><button data-s="del" class="alt">Ordner löschen</button><button data-s="x" class="alt">Abbrechen</button>`, a => {
      if (a === 'x') return sheet(null);
      if (a === 'umb') return namensDialog('Ordner umbenennen', it.name, n => { it.name = n; speichere(); render() });
      if (a === 'del') return sheet(`<h2>Ordner „${esc(it.name)}“ löschen?</h2><p>Die Spiele darin bleiben erhalten und liegen dann wieder lose auf der Startseite.</p>
        <button data-s="ja">Ja, löschen</button><button data-s="x" class="alt">Abbrechen</button>`, b => {
        if (b === 'ja') {
          const g = spieleIn(it); list.splice(list.indexOf(it), 1);
          g.forEach(id => { if (!lay.root.some(x => x.g === id)) lay.root.push({ g: id }) });
          speichere(); render();
        }
        sheet(null);
      });
    });
  }
  const s = SPIEL[it.g], ziele = alleOrdner().filter(x => x.o.items !== list);
  sheet(`<h2>${esc(s.name)}</h2>
    <a class="btn" href="${s.datei}">Spielen</a>
    ${ziele.length ? `<p>In Ordner legen (bleibt auch hier):</p>${ziele.map((z, i) => `<button class="alt" data-s="o${i}">📁 ${esc(z.n)}${z.o.items.some(x => x.g === it.g) ? ' ✓' : ''}</button>`).join('')}` : ''}
    <button class="alt" data-s="neu">In neuen Ordner legen</button>
    ${pfad.length ? '<button class="alt" data-s="raus">Aus diesem Ordner nehmen</button>' : ''}
    ${it.neu ? '<button class="alt" data-s="behalten">„Neu“-Markierung entfernen</button>' : ''}
    <button data-s="x" class="alt">Abbrechen</button>`, a => {
    if (a === 'x') return sheet(null);
    if (a === 'behalten') { zurueckschreiben(shown, it); sheet(null); return render() }
    if (a === 'raus') {
      list.splice(list.indexOf(it), 1);
      if (!ueberall(it.g)) lay.root.push({ g: it.g });
      speichere(); sheet(null); return render();
    }
    const rein = o => { if (!o.items.some(x => x.g === it.g)) o.items.push({ g: it.g }); if (it.neu) zurueckschreiben(shown, it); else speichere(); render() };
    if (a === 'neu') return namensDialog('Neuer Ordner', '', n => { const o = { f: rid(), name: n, items: [] }; list.push(o); rein(o) });
    if (a[0] === 'o') { rein(ziele[+a.slice(1)].o); sheet(null) }
  });
}
function namensDialog(titel, wert, ok) {
  sheet(`<h2>${esc(titel)}</h2><form><label>Name<input data-n maxlength="24" value="${esc(wert)}" autocomplete="off"></label><p class="err"></p>
    <button data-s="ok">Speichern</button></form><button data-s="x" class="alt">Abbrechen</button>`, (a, s) => {
    if (a === 'x') return sheet(null);
    const n = s.querySelector('[data-n]').value.trim();
    if (!n) return s.querySelector('.err').textContent = 'Bitte einen Namen eingeben.';
    sheet(null); ok(n);
  });
}

/* ================= Zusammen: Tisch ================= */
let onlineListe = [], offOnline = null, weg = 0, alleLeute = false;   // weg: Zwischenschritt beim Verlassen/Auflösen
function online(on) {
  if (on && !offOnline && T()) offOnline = T().onOnline(l => { onlineListe = l; onlineMalen() });
  if (!on && offOnline) { offOnline(); offOnline = null }
}
/* Titel aus dem Spielebuch (👑 🎯 🔥) neben dem Namen (Josef 22.12.) */
const TITELZ = { koenig: '👑', jaeger: '🎯', serie: '🔥' };
let titelHalter = {};
const zeichen = uid => { const z = Object.entries(TITELZ).filter(([k]) => uid && titelHalter[k] && titelHalter[k].uid === uid).map(x => x[1]).join(''); return z ? ` <span class="titelz">${z}</span>` : '' };
async function titelLaden() {
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady(); if (!auth.currentUser || auth.currentUser.isAnonymous) return;
    F.onValue(R('rekorde/titel'), s => { titelHalter = s.val() || {}; render(); kopf() }, () => { });
  } catch (e) { }
}
/* Knopf zur Tagesaufgabe (challenge.js) neben „Alle zeigen“, mit aktueller Serie */
let CH = null;
import('./challenge.js').then(m => { CH = m; render() }).catch(() => { });
function aufgabeKachel() {
  let kopf = '🎯 Aufgabe', zeilen = '';
  if (CH) {
    const z = CH.laden(), d = CH.tagNr(), ser = CH.aktuell(z, d).s, ok = CH.erledigt(z, d);
    kopf += `${z.t === d ? ' ✓' : ''}${ser ? ` 🔥${ser}` : ''}`;
    zeilen = CH.aufgaben(d, CH.stufe(z, d)).map((a, i) => {
      const sp = SPIELE.find(x => x.id === a.id);
      return `<span class="ta-z${ok[i] ? ' ok' : ''}">${sp.svg}<span><b>${esc(sp.name)}</b><small>${ok[i] ? '✅ geschafft' : a.art === 'allein' ? `Level ${a.ziel}` : 'Sieg'}</small></span></span>`;
    }).join('');
  }
  return `<button class="ta-k" data-act="aufgabe"><b class="ta-kopf">${kopf}</b>${zeilen}</button>`;
}
/* Online-Karte neu füllen; niemand zu zeigen → Aufgabe steht daneben (halbe Breite), sonst darüber (ganze Breite) */
function onlineMalen() {
  const el = document.getElementById('onl'); if (!el) return;
  el.innerHTML = onlineHtml();
  const karte = el.closest('.online'); if (!karte) return;
  karte.classList.toggle('breit', !!el.querySelector('.avw'));
  const k = karte.querySelector('.ta-k'); if (k) k.outerHTML = aufgabeKachel();
}
addEventListener('pageshow', e => { if (e.persisted && CH) CH.abgleichen().then(onlineMalen) });   // Zurück aus einem Spiel: Kachel nachziehen
function aufgabeOeffnen() {
  import('./challenge-seite.js').then(m => { rein('aufgabe'); m.oeffnen(() => { raus('aufgabe'); render() }) }).catch(e => console.warn('Tagesaufgabe', e));
}
const standVon = p => !p.on ? 'offline' : p.wo === 'am Tisch' ? 'online · am Tisch' : p.wo && p.wo !== 'Startseite' ? 'spielt ' + p.wo : 'online';
const neuNennen = () => { onlineListe = onlineListe.map(p => ({ ...p, name: spitz(p.uid, p.echt) })); render() };   // spitz.js: „So nenne ich …“
function personOeffnen(uid) {   // Bild oder Name antippen → Rekorde, Bilanz, Spielzeit (Josef 24.12.)
  const p = onlineListe.find(x => x.uid === uid); if (!p || !who()) return;
  import('./person.js').then(m => { rein('person'); m.oeffnen(p, standVon(p), () => { raus('person'); neuNennen() }) }).catch(e => console.warn('Person', e));
}
function onlineHtml() {
  if (!onlineListe.length) return '<li class="leer">Noch niemand da.</li>';
  const d = T().data, host = T().host, an = onlineListe.filter(p => p.on), aus = onlineListe.length - an.length;
  const liste = alleLeute ? onlineListe : an;
  return (an.length ? '' : '<li class="leer">Gerade ist sonst niemand online.</li>') + liste.map(p => {
    const st = standVon(p);
    let knopf = '';
    if (host && d) {
      const drin = d.leute && d.leute[p.uid], e = d.eingeladen && d.eingeladen[p.uid];
      knopf = drin ? '<span class="ok" title="ist am Tisch">✓</span>'
        : e === 'offen' ? '<span class="eing">eingeladen</span>'
          : `<button class="plus" data-act="einladen" data-u="${esc(p.uid)}" aria-label="${esc(p.name)} einladen">+</button>${e === 'nein' ? '<span class="eing">hat abgelehnt</span>' : ''}`;
    } else if (p.on && p.tisch && p.tisch !== T().code && who()) {   // Glocke: bei einem offenen Tisch anklopfen (je Tisch nur einmal offen)
      const a = T().angeklopft;
      knopf = a && a.code === p.tisch ? '<span class="eing">angeklopft</span>' : `<button class="klopf" data-act="anklopfen" data-c="${esc(p.tisch)}" aria-label="Bei ${esc(p.name)} am Tisch anklopfen">Anklopfen</button>`;
    } else if (!T().code && who()) knopf = `<button class="plus" data-act="einladen-neu" data-u="${esc(p.uid)}" aria-label="${esc(p.name)} einladen (öffnet einen Tisch)">+</button>`;   // direkt einladen: Tisch geht automatisch auf
    return `<li><button class="pers" data-act="person" data-u="${esc(p.uid)}" aria-label="${esc(p.name)} ansehen (${esc(st)})">
      <span class="avw">${M.bild(p.av, p.name)}<i class="dot ${p.on ? 'on' : ''}"></i></span><span class="pn"><b>${esc(p.name)}${zeichen(p.uid)}</b><small>${esc(st)}</small></span><i class="pf" aria-hidden="true">›</i></button>${knopf}</li>`;
  }).join('') + (aus ? `<li class="mehr"><button class="alt" data-act="alle-leute">${alleLeute ? 'Nur wer online ist' : `Alle zeigen (${aus})`}</button></li>` : '');
}
function qrSvg(text) {
  const q = QR(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
const tischLink = c => location.origin + location.pathname.replace(/[^/]*$/, '') + '?tisch=' + c;
function tischZeile() {
  const t = T();
  if (t && t.code) return `<button class="banner" data-act="zumtisch">Du sitzt am Tisch ${esc(t.code)} – zurück zum Tisch</button>`;
  return `<section class="card tz" aria-label="Zusammen spielen">
    <div class="tzr"><button data-act="eroeffnen">Neuer Tisch</button>
    <form class="reihe" data-act="beitreten"><input data-code maxlength="4" placeholder="Code" autocomplete="off" autocapitalize="characters" aria-label="Tisch-Code"><button aria-label="Mit Code beitreten">Los</button></form></div>
    <p class="err" id="zerr"></p></section>`;
}
/* Spielwahl am Tisch (Josef 22.12., Entwurf A): oben die zuletzt am Tisch gespielten, darunter die Gruppen zum Aufklappen */
let wahlGruppe = null;
const tischZuletzt = () => { try { return JSON.parse(localStorage.getItem('tisch-zuletzt')) || [] } catch (e) { return [] } };
const merkeZuletzt = id => { try { localStorage.setItem('tisch-zuletzt', JSON.stringify([id, ...tischZuletzt().filter(x => x !== id)].slice(0, 3))) } catch (e) { } };
function spielwahl(n, wahl) {   // wahl = angetippte Spiele bei der Abstimmung; ohne = der Gastgeber startet direkt
  const knopf = s => `<button class="sw ${s.farbe}${wahl && wahl.includes(s.id) ? ' an' : ''}" data-act="${wahl ? 'waehle' : 'spiel'}" data-g="${s.id}">${s.svg}<b>${esc(s.name)}</b>${!wahl && n > s.max ? `<small>nur ${s.max} spielen mit</small>` : ''}</button>`;
  const gew = l => wahl ? l.filter(s => wahl.includes(s.id)).length : 0;
  const zuletzt = tischZuletzt().map(id => TISCHSPIELE.find(s => s.id === id)).filter(Boolean);
  const gruppen = GRUPPEN.map(g => ({ ...g, l: TISCHSPIELE.filter(s => s.gruppe === g.id) })).filter(g => g.l.length);
  return `${zuletzt.length ? `<h3 class="tw-h">Zuletzt am Tisch</h3><div class="wahl drei">${zuletzt.map(knopf).join('')}</div>` : ''}
    ${gruppen.map(g => `<button class="tw-g" data-act="gruppe" data-g="${g.id}" aria-expanded="${wahlGruppe === g.id}"><span>${esc(g.name)}<small>${g.l.length} Spiele${gew(g.l) ? ` · <b class="tw-n">${gew(g.l)} ✓</b>` : ''}</small></span><span class="mini">${g.l.slice(0, 4).map(s => `<i class="${s.farbe}">${s.svg}</i>`).join('')}</span></button>
      ${wahlGruppe === g.id ? `<div class="wahl">${g.l.map(knopf).join('')}</div>` : ''}`).join('')}`;
}
function leuteKarte() {
  const breit = onlineListe.some(p => alleLeute || p.on);
  return `<section class="card online${breit ? ' breit' : ''}"><div class="on-l"><h2>Online</h2><ul class="leute" id="onl">${onlineHtml()}</ul></div>${who() ? aufgabeKachel() : ''}</section>`;
}
function tischSeite() {
  const t = T(), d = t.data, code = t.code, host = t.host, u = who();
  if (!d) return `<section class="card"><h2>Tisch ${esc(code)}</h2><p>${t.online ? 'Lade Tisch …' : 'Keine Internetverbindung. Der Tisch braucht Internet.'}</p>
    ${weg ? `<p><b>Wirklich verlassen?</b> ${t.info.host ? 'Dein Tisch wird aufgelöst, sobald wieder Internet da ist.' : `Zurück kommst du nur mit dem Code${u ? ' oder einer Einladung' : ''}.`}</p>
    <button data-act="verlassen-ja">Ja, Tisch verlassen</button><button class="alt" data-act="nein">Abbrechen</button>` : '<button class="alt" data-act="verlassen">Tisch verlassen</button>'}</section>`;
  const leute = Object.entries(d.leute || {}).sort((a, b) => (a[1].ab || 0) - (b[1].ab || 0));
  const ich = d.leute[t.uid] || {}, sp = d.spiel, abst = d.abst;
  let spiel = '';
  if (abst) {
    const meine = (d.stimmen && d.stimmen[t.uid]) || null, wahl = ss.get('wahl') || [];
    const fehlt = leute.filter(([id]) => !(d.stimmen && d.stimmen[id])).map(([, p]) => p.name);
    spiel = `<h2>Abstimmung</h2>
      ${meine ? `<p>Deine Stimme ist abgegeben: <b>${meine.map(id => esc(SPIEL[id] ? SPIEL[id].name : id)).join(', ')}</b></p>`
        : `<p>Tippe 2 oder 3 Spiele an, die du spielen willst.</p>
      ${spielwahl(leute.length, wahl)}
      <button class="big" data-act="stimme" ${wahl.length < 2 ? 'disabled' : ''}>Abstimmen${wahl.length ? ` (${wahl.length})` : ''}</button>`}
      <p class="klein">${fehlt.length ? 'Warten auf: ' + fehlt.map(esc).join(', ') : 'Alle haben abgestimmt.'}</p>
      ${host ? `<button class="alt" data-act="auszaehlen">Abstimmung jetzt beenden</button><button class="alt" data-act="abbrechen">Abstimmung abbrechen</button>` : ''}`;
  } else {
    const g = sp && SPIEL[sp.spiel], spaet = sp && ich.ab && sp.t && ich.ab > sp.t;
    const weg = g ? leute.filter(([id, p]) => id !== t.uid && p && !p.da && !p.solo) : [];   // U3: wer gerade weg ist
    if (g) spiel = `<h2>Gespielt wird: ${esc(g.name)}</h2>
      ${sp.stimmen ? `<p class="klein">Per Abstimmung gewählt (${sp.stimmen} ${sp.stimmen === 1 ? 'Stimme' : 'Stimmen'}).</p>` : ''}
      ${spaet ? '<p>Das Spiel lief schon, als du dazugekommen bist. Du bist ab dem nächsten Spiel dabei.</p>' : ''}
      <button class="big" data-act="zumspiel">${spaet ? 'Trotzdem mitspielen (wenn Platz frei ist)' : '▶ Zurück ins Spiel'}</button>
      ${weg.length && !spaet && t.alleinSpielen ? `<p class="klein">${weg.map(([id, p]) => esc(spitz(id, p.name))).join(', ')} ${weg.length > 1 ? 'sind' : 'ist'} gerade weg. Solange allein spielen? ${I.knopf('Kommt ' + (weg.length > 1 ? 'jemand' : weg[0][1].name) + ' zurück, geht es automatisch ins Spiel.')}</p>
      <div class="wahl">${t.SOLO.map(s => `<button class="sw ${s.farbe}" data-act="allein" data-g="${s.id}">${s.svg}<b>${esc(s.name)}</b></button>`).join('')}</div>` : ''}
      ${host ? '' : (d.leute && d.leute[d.host] && d.leute[d.host].da) ? `<p class="klein">🟢 ${esc(spitz(d.host, d.hostName))} (Gastgeber) ist da.</p>` : `<p class="klein">⚪ ${esc(spitz(d.host, d.hostName))} (Gastgeber) ist gerade weg – das Spiel wartet, bis er zurück ist.</p>`}`;   /* U2 C */
    if (host) spiel += `<h2>${g ? 'Anderes Spiel wählen' : 'Spiel wählen'} ${I.knopf('Alle Handys am Tisch springen dann automatisch ins Spiel.')}</h2>
      ${spielwahl(leute.length)}
      <button class="alt" data-act="abstimmung">Abstimmung starten</button>`;
    else if (!g) spiel += `<h2>Gleich geht's los ${I.knopf('Dein Handy springt automatisch ins Spiel.')}</h2><p>${esc(spitz(d.host, d.hostName))} wählt das Spiel.</p>`;
  }
  const ende = host
    ? (weg ? `<p><b>Tisch wirklich auflösen?</b> Alle werden vom Tisch genommen.</p><button data-act="aufloesen-ja">Ja, Tisch auflösen</button><button class="alt" data-act="nein">Abbrechen</button>`
      : `<button class="alt" data-act="aufloesen">Tisch auflösen</button>`)
    : (weg ? `<p><b>Wirklich verlassen?</b> Zurück kommst du nur mit dem Code${u ? ' oder einer Einladung' : ''}.</p><button data-act="verlassen-ja">Ja, Tisch verlassen</button><button class="alt" data-act="nein">Abbrechen</button>`
      : `<button class="alt" data-act="verlassen">Tisch verlassen</button>`);
  return `<section class="card tisch">
    <div class="kopf"><div><small data-izeile>Tisch-Code ${I.knopf('Andere scannen den QR-Code mit der Handy-Kamera oder geben den Code ein.')}</small><div class="code">${esc(code)}</div><small>Gastgeber: ${esc(spitz(d.host, d.hostName))}</small></div>
    <div class="qr" aria-label="QR-Code zum Beitreten">${qrSvg(tischLink(code))}</div></div>
    <button class="alt" data-act="teilen">Einladungs-Link teilen</button>
  </section>
  <section class="card"><h2>Am Tisch (${leute.length})</h2><ul class="leute">${leute.map(([id, p]) =>
    `<li><i class="dot ${p.da ? 'on' : ''}"></i><span><b>${esc(spitz(id, p.name))}${id === t.uid ? ' (du)' : ''}</b><small>${id === d.host ? 'Gastgeber' : p.gast ? 'Gast' : 'mit Account'}${p.solo ? ' · spielt ' + esc(p.solo) : p.da ? '' : ' · gerade weg'}</small></span></li>`).join('')}</ul></section>
  <section class="card">${spiel}</section>
  ${u ? `<section class="card"><h2>${host ? 'Online – jetzt einladen' : 'Wer ist online?'}</h2><ul class="leute" id="onl">${onlineHtml()}</ul></section>` : ''}
  <section class="card">${ende}${u ? '<button class="alt" data-act="startseite">Zur Startseite (Tisch bleibt offen)</button>' : ''}</section>`;
}

/* ================= Aufbau ================= */
let offeneTickets = null;
function kopf() {   // ☰ oben rechts: Mein Bereich (Bild, Name; beim Verwalter Zahl offener Tickets)
  const el = document.getElementById('kontobar'); if (!el) return;
  const u = who(), t = T(), gast = !u && t && t.code && !document.documentElement.classList.contains('guest');
  if (!u && !gast) { el.innerHTML = ''; return }
  const name = u ? (u.display || u.name) : ((ls.get('tisch') || {}).name || 'Gast');
  if (u && u.admin && offeneTickets == null) { offeneTickets = 0; import('./ticket.js').then(m => m.offeneAnzahl()).then(n => { offeneTickets = n || 0; kopf() }).catch(() => { }) }
  const gn = u ? GL.anzahl() : 0;
  el.innerHTML = `${u ? `<button id="gl-btn" aria-label="Meldungen${gn ? ': ' + gn + ' neu' : ''}">🔔${gn ? `<em>${gn > 99 ? '99+' : gn}</em>` : ''}</button>` : ''}<button id="mein-btn" aria-label="Mein Bereich">${M.bild(M.profil(), name)}<span>${esc(String(name).split(' ')[0])}${u ? zeichen(T().uid || u.uid) : ''}</span><b aria-hidden="true">☰</b></button>${offeneTickets ? `<button id="tk-btn" aria-label="${offeneTickets} offene Tickets ansehen">${offeneTickets}</button>` : ''}`;
  el.querySelector('#mein-btn').onclick = meinBereich;
  const gb = el.querySelector('#gl-btn'); if (gb) gb.onclick = () => { if (GL.istOffen()) return; rein('glocke'); GL.oeffnen(() => raus('glocke')) };
  const tk = el.querySelector('#tk-btn'); if (tk) tk.onclick = () => import('./ticket.js').then(m => m.alleOeffnen());   // rote Zahl = direkt zu den Tickets (Josef 20.12.)
}
function meinBereich() { if (M.offen()) return; rein('mein'); M.oeffnen(() => raus('mein')) }
function render() {
  const html = document.documentElement;
  kopf();
  if (html.classList.contains('guest')) return;
  const t = T(), u = who(), amTisch = t && t.code;
  if (!u && !amTisch) { app.innerHTML = ''; return }
  let h;
  if (amTisch && ss.get('tisch-ansicht') !== 'start') { online(!!u); h = tischSeite() }
  else if (!u) h = '';
  else { if (pfad.length && modus() === 'auto') { pfad = []; ss.set('pfad', null) } online(!pfad.length); h = (pfad.length ? '' : tischZeile() + leuteKarte()) + startseite() }
  const fokus = document.activeElement && document.activeElement.matches('[data-code]') ? document.activeElement.value : null;
  app.innerHTML = h;
  if (fokus != null) { const c = app.querySelector('[data-code]'); if (c) { c.value = fokus; c.focus() } }
}

/* ================= Zurückwischen (Ticket 1) =================
   Jede offene Ebene (Ordner, Menü unten, Mein Bereich) hat einen Eintrag im Verlauf: Zurück schließt sie.
   Ganz oben liegt ein „Wächter“: Zurück fragt erst „App verlassen?“. Am Tisch führt Zurück vom Tisch zur Startseite. */
const ebenen = [];
let ignorier = 0, frage = false;
function rein(art) { ebenen.push(art); history.pushState({ s: 'tief' }, '') }
function raus(art) { const i = ebenen.lastIndexOf(art); if (i < 0) return; ebenen.splice(i, 1); ignorier++; history.back() }
function waechter(st) { if (!ebenen.length && !frage && (!st || st.s === 'basis')) history.pushState({ s: 'wache' }, '') }
if (!history.state) { history.replaceState({ s: 'basis' }, ''); history.pushState({ s: 'wache' }, '') }
else if (history.state.s === 'basis') history.pushState({ s: 'wache' }, '');
pfad.forEach(() => ebenen.push('ordner'));
addEventListener('popstate', e => {
  if (ignorier) { ignorier--; return waechter(e.state) }
  const art = ebenen.pop();
  if (art === 'sheet') sheet(null);
  else if (art === 'mein') M.schliessen();
  else if (art === 'glocke') GL.schliessen();
  else if (art === 'aufgabe') import('./challenge-seite.js').then(m => m.schliessen());
  else if (art === 'person') import('./person.js').then(m => m.schliessen());
  else if (art === 'gruppe') gruppeZu(true);
  else if (art === 'ordner') { pfad.pop(); ss.set('pfad', pfad); render() }
  else {
    const t = T();
    if (t && t.code && ss.get('tisch-ansicht') !== 'start' && who()) { ss.set('tisch-ansicht', 'start'); render() }
    else if (!e.state || e.state.s === 'basis') return verlassenFrage();
  }
  waechter(e.state);
});
function verlassenFrage() {
  frage = true;
  sheet(`<h2>App verlassen?</h2><p>Du bist auf der Startseite. Nochmal zurück wischen oder unten tippen beendet die App.</p>
    <button data-s="bleib">Hierbleiben</button><button class="alt" data-s="weg">App verlassen</button>`, a => {
    frage = false; sheet(null);
    if (a === 'weg') return history.back();
    history.pushState({ s: 'wache' }, '');
  }, true);
  const s = document.getElementById('sheet');
  if (s) s.onclick = e => { if (e.target === s) { frage = false; sheet(null); history.pushState({ s: 'wache' }, '') } else { const b = e.target.closest('[data-s]'); if (b) { frage = false; sheet(null); if (b.dataset.s === 'weg') history.back(); else history.pushState({ s: 'wache' }, '') } } };
}

app.addEventListener('click', async e => {
  const gr = e.target.closest('[data-gr]'); if (gr) return gruppeAuf(gr.dataset.gr, gr);
  const f = e.target.closest('#grid [data-f]');
  if (f) { pfad.push(f.dataset.f); ss.set('pfad', pfad); rein('ordner'); scrollTo(0, 0); return render() }
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'FORM') return;
  const a = b.dataset.act, t = T();
  const fehler = (m) => { const el = document.getElementById('zerr'); if (el) el.textContent = m; else t.hinweis(m) };
  if (a === 'aufgabe') return aufgabeOeffnen();
  if (a === 'person') return personOeffnen(b.dataset.u);
  if (a === 'alle-leute') { alleLeute = !alleLeute; return onlineMalen() }
  if (a === 'hoch') { pfad.pop(); ss.set('pfad', pfad); raus('ordner'); return render() }
  if (a === 'neuordner') return namensDialog(pfad.length ? 'Neuer Unterordner' : 'Neuer Ordner', '', n => { aktListe().list.push({ f: rid(), name: n, items: [] }); speichere(); render() });
  if (a === 'eroeffnen') { b.disabled = true; b.textContent = 'Einen Moment …'; try { await t.open(); ss.set('tisch-ansicht', null) } catch (x) { fehler(x.message || 'Hat nicht geklappt.'); b.disabled = false; b.textContent = 'Tisch eröffnen' } return }
  if (a === 'startseite') { ss.set('tisch-ansicht', 'start'); return render() }
  if (a === 'zumtisch') { ss.set('tisch-ansicht', null); return render() }
  if (a === 'teilen') {
    const url = tischLink(t.code);
    if (navigator.share) return navigator.share({ title: 'Spiele', text: 'Komm an meinen Spieltisch! Code ' + t.code + ':', url }).catch(() => { });
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link kopiert ✓' } catch (x) { b.textContent = url }
    return;
  }
  if (a === 'einladen-neu') {   // Account direkt einladen: erst Tisch eröffnen, dann einladen
    b.disabled = true;
    try { if (!t.code) await t.open(); await t.invite(b.dataset.u); ss.set('tisch-ansicht', null); render(); t.hinweis('Tisch ' + t.code + ' ist offen – Einladung ist verschickt.') }
    catch (x) { fehler(x.message || 'Einladen hat nicht geklappt.'); b.disabled = false }
    return;
  }
  if (a === 'anklopfen') { b.disabled = true; const r = await t.anklopfen(b.dataset.c); t.hinweis(r || 'Angeklopft – du bekommst Bescheid.'); render(); return }
  if (a === 'einladen') { b.disabled = true; try { await t.invite(b.dataset.u) } catch (x) { t.hinweis('Einladen hat nicht geklappt.'); b.disabled = false } return }
  if (a === 'gruppe') { const g = b.dataset.g; wahlGruppe = wahlGruppe === g ? null : g; return render() }
  if (a === 'spiel') {
    const g = SPIEL[b.dataset.g], alt = t.data && t.data.spiel && SPIEL[t.data.spiel.spiel];
    if (alt) return sheet(`<h2>${esc(g.name)} starten?</h2><p>Gerade läuft ${esc(alt.name)}. Alle am Tisch springen ins neue Spiel.</p>
      <button data-s="ja">Ja, ${esc(g.name)} starten</button><button data-s="x" class="alt">Abbrechen</button>`, async s => { sheet(null); if (s === 'ja') { merkeZuletzt(g.id); await t.choose(g.id) } });
    merkeZuletzt(g.id); return t.choose(g.id);
  }
  if (a === 'abstimmung') { ss.set('wahl', null); return t.startVote() }
  if (a === 'waehle') {
    let w = ss.get('wahl') || []; const g = b.dataset.g;
    w = w.includes(g) ? w.filter(x => x !== g) : w.length >= 3 ? w : [...w, g];
    ss.set('wahl', w); return render();
  }
  if (a === 'stimme') { const w = ss.get('wahl') || []; if (w.length >= 2) { await t.vote(w); ss.set('wahl', null) } return }
  if (a === 'auszaehlen') return t.endVote();
  if (a === 'abbrechen') return t.cancelVote();
  if (a === 'zumspiel') return t.go();
  if (a === 'allein') { const d = t.data || {}; return t.alleinSpielen(b.dataset.g, Object.entries(d.leute || {}).filter(([id, p]) => id !== t.uid && p && !p.da && !p.solo).map(([, p]) => p.name), '@spiel') }
  if (a === 'verlassen' || a === 'aufloesen') { weg = 1; return render() }
  if (a === 'nein') { weg = 0; return render() }
  if (a === 'verlassen-ja' || a === 'aufloesen-ja') {
    weg = 0; b.disabled = true;
    const gast = !who();
    try { a === 'aufloesen-ja' ? await t.dissolve() : await t.leave() } catch (x) { t.hinweis('Hat nicht geklappt. Internet da?'); return render() }
    ss.set('tisch-ansicht', null);
    if (gast) return location.replace('./?abmelden=1');   // Gast: zurück zur Anmeldung
    return render();
  }
});
app.addEventListener('submit', async e => {
  if (!e.target.matches('[data-act=beitreten]')) return;
  e.preventDefault();
  const code = e.target.querySelector('[data-code]').value.trim().toUpperCase(), el = document.getElementById('zerr'), b = e.target.querySelector('button');
  if (code.length !== 4) return el.textContent = 'Bitte den 4-stelligen Code eingeben.';
  el.textContent = ''; b.disabled = true; b.textContent = '…';
  const r = await T().join(code, null, false);
  b.disabled = false; b.textContent = 'Beitreten';
  if (r) return el.textContent = r;
  ss.set('tisch-ansicht', null);
});

/* Tisch-Link (?tisch=CODE) nach dem Anmelden: direkt an den Tisch */
async function tischLinkPruefen() {
  const c = sessionStorage.getItem('tisch-link');
  if (!c || !who() || !window.Konto || !Konto.ready || !T()) return;
  sessionStorage.removeItem('tisch-link');
  if (T().code === c) return;
  const r = await T().join(c, null, false);
  if (r) T().hinweis(r); else ss.set('tisch-ansicht', null);
}

/* Nach einem Spiel mit jemandem, den man sonst nicht sieht: einmal fragen. Erst wenn beide Ja sagen, sehen sie sich (sicht.js) */
let kennenLauf = false, kennenZu = false, kennenUhr = null;
const kennenBald = () => { clearTimeout(kennenUhr); if (localStorage.getItem('gespielt-mit')) kennenUhr = setTimeout(kennenFrage, 1500) };
async function kennenFrage() {
  const u = who(), t = T(); if (!u || kennenLauf || kennenZu || (t && t.data && t.data.spiel)) return;
  if (document.querySelector('#sheet, #einf, #mein:not([hidden]), #konto:not([hidden])')) return kennenBald();   // gerade etwas offen: gleich nochmal
  kennenLauf = true;
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady();
    if (!auth.currentUser || auth.currentUser.uid !== u.uid) return;
    const p = await naechster(F, R, u.uid); if (!p || document.getElementById('sheet')) return;
    kennenZu = true;   // ohne Antwort geschlossen: erst beim nächsten Öffnen wieder
    sheet(`<h2>${esc(p.name)} künftig sehen?</h2><p>Dann steht ${esc(p.name)} in deiner Liste und ihr könnt euch einladen und schreiben. Das gilt nur, wenn ihr beide Ja sagt.</p>
      <button data-s="ja">Ja</button><button data-s="nein" class="alt">Nein</button>`, async a => {
      sheet(null); if (a !== 'ja' && a !== 'nein') return;
      try { await antworte(F, R, u.uid, p.uid, a === 'ja'); kennenZu = false; setTimeout(kennenFrage, 600) } catch (e) { console.warn('Kennen', e); t && t.hinweis('Das ging gerade nicht – Internet da?') }
    });
  } catch (e) { console.warn('Kennen', e) } finally { kennenLauf = false }
}
let einstLauf = null;
document.addEventListener('einst', () => { kopf(); syncEinst() });
document.addEventListener('tickets-offen', e => { offeneTickets = e.detail; kopf() });   // rote Zahl gleich nachziehen
document.addEventListener('konto', () => {
  render(); tischLinkPruefen(); spitzLaden().then(neu => { if (neu) neuNennen() }).catch(() => { });
  GL.start(kopf);
  if (who() && CH) CH.abgleichen().then(onlineMalen);
  kennenBald();
  setTimeout(neuheit, 900);   // einmalige Vorstellung (nach dem Zeichnen und nach der Einführung-Prüfung)
  if (who()) import('./einfuehrung.js').then(m => m.pruefen()).catch(e => console.warn('Einführung', e));   // Plan X: fortsetzen bzw. (nach Freigabe) starten
  const u = who(); if (u && window.Konto && Konto.ready && einstLauf !== u.uid) { einstLauf = u.uid; syncEinst(); import('./push.js').then(m => m.auffrischen()).catch(() => { }) }
});
/* Vorstellungen (Josef 23.12.): je einmal pro Account, nur wer die Glocken-Info dazu bekommen hat; höchstens eine auf einmal */
function neuheit() {
  const u = who(), t = T();
  if (!u || (t && t.code) || document.querySelector('#einf, #mein:not([hidden]), #glocke:not([hidden]), #ta:not([hidden])')) return;
  const info = (ls.get('glocke-spiele') || {}).info || {};
  const was = ['tagesaufgabe', 'spielzeit'].find(w => info[w] && !ls.get('neu-' + w)); if (!was) return;
  import('./neuheit.js').then(m => m.zeigen(was, ja => {
    ls.set('neu-' + was, 1); syncEinst();
    if (!ja) return;
    if (was === 'tagesaufgabe') return aufgabeOeffnen();
    meinBereich(); import('./hinzeigen.js').then(h => h.hinzeigen('#m-zeit-teil', '#m-zeit .sch'));
  })).catch(e => console.warn('Vorstellung', e));
}
T() && T().on(kennenBald);   // Tisch zu oder Spiel aus
T() && T().on(() => { if (!P && !document.getElementById('sheet')) render() });
render();
titelLaden();
