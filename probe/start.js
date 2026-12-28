/* Startseite (Tickets 1–3, 20.12.): EINE Liste
   - Kopf mit ☰ = Mein Bereich (mein.js)
   - Tisch-Zeile (neuer Tisch bzw. „zurück zum Tisch“) · Leute online mit „+“ · Spielegruppen
   - "Neu"-Markierung je Account (daten/startseite, Feld known; root/modus darin sind alte eigene Ordner, seit 25.12. nicht mehr benutzt)
   - Tisch-Bildschirm: wer da ist, Einladen mit „+“, Gäste per QR-Code/Link, Spielwahl, Abstimmung
   - Zurückwischen: schließt Fenster, oben auf der Startseite erst Rückfrage „App verlassen?“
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

/* ================= gemerkte Einstellungen im Account ================= */
const EINST = [...['kniffel', 'vier-gewinnt', 'muehle', 'schiffe', 'stiche', 'watten', 'kritisch', 'neunerln', 'drei-in-reih', 'maexle', 'weidezaun', 'paare-duell', 'schwindler', 'wortverbot', 'schnellzeichner', 'schaetzmeister', 'kauderwelsch'].map(i => 'regeln-' + i), 'kauderwelsch-gesehen2', 'kniffel-dice', 'nn-cfg', 'wa-cfg', 'kr-cfg', 'karten-gross', 'linkshaender', 'wach', 'profil', 'lernhilfe', 'themenwahl', 'glocke-spiele', 'glocke-gelesen', 'meine-rekorde', 'meine-serien', 'angeben-gesendet', 'angeben-zuletzt', 'neu-spielzeit', 'neu-tagesaufgabe', 'tipps', 'pb-frei'];   // gemerkte Regeln je Spiel, Kniffel-Würfel, Siege Neunerln/Watten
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

/* ================= Startseite im Account: welche Spiele schon bekannt sind („Neu“) ================= */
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
/* ================= Spielegruppen (Plan X8, Josef 21.12.2026; seit 25.12. fest für alle, kein eigenes Sortieren mehr) =================
   Große Felder Karten / Brett & Würfel / Partyspiele / Knobeln / Rekordjagd (Gruppe steht je Spiel in spiele.js), daneben Spielebuch.
   Antippen = Feld wird groß (Fenster #gruppe), schließen mit Zurückwischen, Tippen daneben oder ✕.
   Auf dem Feld stehen die meistgespielten Spiele der Person (Spielzeit aller Geräte). Die Reihenfolge gilt, bis die Seite neu lädt: nichts springt um. */
let meist = null, meistUid = null;
function meistgespielt() {
  const u = who(); if (!u) return {};
  if (meistUid === u.uid && meist) return meist;
  const k = 'zeit-summe:' + u.uid, hier = ls.get('zeit:' + u.uid) || {}, summe = z => { const m = { ...z }; if (m['alm-paare']) m['paare-duell'] = (m['paare-duell'] || 0) + m['alm-paare']; return m };
  const alt = ls.get(k); meistUid = u.uid; meist = summe(alt || hier);
  import('./fb.js').then(async ({ F, R, auth }) => {
    await auth.authStateReady(); if (!auth.currentUser || auth.currentUser.uid !== u.uid) return;
    const m = {}; for (const g of Object.values((await F.get(R('zeit/' + u.uid))).val() || {})) for (const [id, n] of Object.entries(g)) if (n > 0) m[id] = (m[id] || 0) + n;
    ls.set(k, m); if (!alt && meistUid === u.uid) { meist = summe(m); if (document.getElementById('gruppen')) render() }   // nur beim allerersten Mal sofort
  }).catch(() => { });
  return meist;
}
const gruppeNeu = id => !lay.known.includes(id);
function autoSeite() {
  const felder = GRUPPEN.map(g => {
    const m = meistgespielt(), l = KACHELN.filter(x => x.gruppe === g.id).sort((a, b) => (m[b.id] || 0) - (m[a.id] || 0)), z = l.length > 4 ? 3 : 4;   // Josef 25.12.: wenige große Symbole, Rest als „+N“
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
  if (von && o.firstChild.animate) {   // Feld „wächst“ an seiner Stelle auf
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
  return zuletztReihe() + autoSeite();
}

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
/* Online-Karte neu füllen: Die Karte bleibt immer gleich groß, links höchstens 2 Leute, rechts die Aufgabe (Josef 25.12.) */
function onlineMalen() {
  const el = document.getElementById('onl'); if (!el) return;
  if (!el.matches('.online')) { el.innerHTML = tischOnline(); return offlineMalen() }
  const t = leuteTeile();
  el.querySelector('.on-n').textContent = t.zahl; el.querySelector('.kurz').innerHTML = t.kurz; el.querySelector('.on-rest').innerHTML = t.rest;
  const b = el.querySelector('[data-act=alle-leute]'); b.textContent = t.knopf; b.hidden = !t.rest;
  klappe(el.querySelector('.klapp'), alleLeute && !!t.rest);
  const k = el.querySelector('.ta-k'); if (k) k.outerHTML = aufgabeKachel();
}
/* Auf- und zuklappen mit kurzer Animation (Aussehen: .klapp in index.html) */
function klappe(el, auf) {
  if (!el) return;
  el.classList.toggle('auf', auf); el.inert = !auf;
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
/* Einladen, Anklopfen oder Stand zu einer Person: { knopf, text } */
function einladeTeil(p, kurz) {
  const t = T(), d = t.data, u = esc(p.uid), n = esc(p.name);
  if (t.host && d) {
    const drin = d.leute && d.leute[p.uid], e = d.eingeladen && d.eingeladen[p.uid];
    if (drin) return { knopf: '<span class="ok" title="ist am Tisch">✓</span>' };
    if (e === 'offen') return { text: 'eingeladen' };
    return { knopf: `<button class="plus" data-act="einladen" data-u="${u}" aria-label="${n} einladen">+</button>`, text: e === 'nein' ? 'hat abgelehnt' : '' };
  }
  if (!who()) return {};
  if (p.on && p.tisch && p.tisch !== t.code) {   // Glocke: bei einem offenen Tisch anklopfen (je Tisch nur einmal offen)
    if (t.angeklopft && t.angeklopft.code === p.tisch) return { text: 'angeklopft' };
    return { knopf: `<button class="klopf" data-act="anklopfen" data-c="${esc(p.tisch)}" aria-label="Bei ${n} am Tisch anklopfen">${kurz ? '👋' : 'Anklopfen'}</button>` };
  }
  if (!t.code) return { knopf: `<button class="plus" data-act="einladen-neu" data-u="${u}" aria-label="${n} einladen (öffnet einen Tisch)">+</button>` };   // direkt einladen: Tisch geht automatisch auf
  return {};
}
function personHtml(p) {
  const st = standVon(p), e = einladeTeil(p);
  return `<li><button class="pers" data-act="person" data-u="${esc(p.uid)}" aria-label="${esc(p.name)} ansehen (${esc(st)})">
      <span class="avw">${M.bild(p.av, p.name)}<i class="dot ${p.on ? 'on' : ''}"></i></span><span class="pn"><b>${esc(p.name)}${zeichen(p.uid)}</b><small>${esc(st)}</small></span><i class="pf" aria-hidden="true">›</i></button>${e.text ? `<span class="eing">${e.text}</span>` : ''}${e.knopf || ''}</li>`;
}
/* Schmale Zeile: Name und „+“. Die kleine Zeile darunter gibt es nur, wenn sie etwas sagt */
function kurzHtml(p) {
  const e = einladeTeil(p, true), st = e.text || standVon(p).replace(/^online( · )?/, '');
  return `<li><button class="pk" data-act="person" data-u="${esc(p.uid)}" aria-label="${esc(p.name)} ansehen (${esc(standVon(p))})"><b>${esc(p.name)}${zeichen(p.uid)}</b>${st ? `<small>${esc(st)}</small>` : ''}</button>${e.knopf || ''}</li>`;
}
/* Wer schon dasteht, behält seinen Platz; Neue kommen dahinter (sonst tippt man auf den Falschen) */
let plaetze = [];
function onlineJetzt() {
  const an = onlineListe.filter(p => p.on), da = id => an.some(p => p.uid === id);
  plaetze = [...plaetze.filter(da), ...an.map(p => p.uid).filter(id => !plaetze.includes(id))];
  return plaetze.map(id => an.find(p => p.uid === id));
}
/* Startseite: die ersten 2 stehen immer da, „Alle zeigen“ klappt die übrigen auf */
function leuteTeile() {
  const an = onlineJetzt(), oben = an.slice(0, 2), rest = [...an.slice(2), ...onlineListe.filter(p => !p.on)];
  return {
    zahl: an.length || '', kurz: oben.map(kurzHtml).join('') || '<li class="leer">Gerade niemand</li>', rest: rest.map(personHtml).join(''),
    knopf: alleLeute ? 'Weniger zeigen' : `Alle zeigen (${onlineListe.length})`
  };
}
/* Am Tisch (nur Gastgeber): wer online ist und noch nicht mit am Tisch sitzt; die anderen erst auf Knopfdruck */
const nichtDa = l => { const da = (T().data || {}).leute || {}; return l.filter(p => !da[p.uid]) };
const tischOnline = () => nichtDa(onlineJetzt()).map(kurzHtml).join('') || '<li class="leer">Sonst ist gerade niemand online.</li>';
const tischOffline = () => nichtDa(onlineListe.filter(p => !p.on)).map(kurzHtml).join('') || '<li class="leer">Niemand offline.</li>';
function offlineMalen() { const el = document.getElementById('offl'); if (el) el.innerHTML = tischOffline() }
function qrSvg(text) {
  const q = QR(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
const tischLink = c => location.origin + location.pathname.replace(/[^/]*$/, '') + '?tisch=' + c;
function tischZeile() {
  const t = T();
  if (t && t.code) return '<button class="banner" data-act="zumtisch">Du sitzt am Tisch – zurück zum Tisch</button>';
  return `<section class="card tz" aria-label="Zusammen spielen"><button data-act="eroeffnen">Neuer Tisch</button><p class="err" id="zerr"></p></section>`;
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
  const t = leuteTeile(), auf = alleLeute && t.rest;
  return `<section class="card online" id="onl"><div class="on-z"><div class="on-l"><h2>Online <span class="on-n">${t.zahl}</span></h2><ul class="leute kurz">${t.kurz}</ul>
    <button class="alt" data-act="alle-leute"${t.rest ? '' : ' hidden'}>${t.knopf}</button></div>${who() ? aufgabeKachel() : ''}</div>
    <div class="klapp${auf ? ' auf' : ''}"${auf ? '' : ' inert'}><div><ul class="leute on-rest">${t.rest}</ul></div></div></section>`;
}
/* Oben am Tisch: wer da ist, wer noch kommen kann, „Gäste einladen“ mit QR-Code und Link (Josef 25.12.) */
let gaesteAuf = false, offlineAuf = false;
const klappHtml = (id, auf, inhalt) => `<div class="klapp${auf ? ' auf' : ''}" id="${id}"${auf ? '' : ' inert'}><div>${inhalt}</div></div>`;
const offlineText = () => offlineAuf ? 'Offline ausblenden' : 'Alle Offline anzeigen';
function tischKopf(d, leute) {
  const t = T(), laden = t.host && who();
  return `<section class="card tisch"><h2>Am Tisch (${leute.length})</h2>
    <ul class="leute kurz">${leute.map(([id, p]) => `<li><i class="dot ${p.da ? 'on' : ''}"></i><span><b>${esc(spitz(id, p.name))}${id === t.uid ? ' (du)' : ''}</b><small>${id === d.host ? 'Gastgeber' : p.gast ? 'Gast' : 'mit Account'}${p.solo ? ' · spielt ' + esc(p.solo) : p.da ? '' : ' · gerade weg'}</small></span></li>`).join('')}</ul>
    ${laden ? `<h3 class="tw-h">Einladen</h3><ul class="leute kurz" id="onl">${tischOnline()}</ul>` : ''}
    <div class="einl${laden ? ' zwei' : ''}">${laden ? `<button class="alt" data-act="offline" aria-expanded="${offlineAuf}">${offlineText()}</button>` : ''}
      <button class="alt" data-act="gaeste" aria-expanded="${gaesteAuf}">Gäste einladen</button></div>
    ${laden ? klappHtml('offl-k', offlineAuf, `<ul class="leute kurz" id="offl">${tischOffline()}</ul>`) : ''}
    ${klappHtml('gaeste-k', gaesteAuf, `<div class="qr" role="img" aria-label="QR-Code zum Beitreten">${qrSvg(tischLink(t.code))}</div>
      <p class="klein">Mit der Handy-Kamera scannen</p><button data-act="teilen">Einladungs-Link teilen</button>`)}</section>`;
}
function tischSeite() {
  const t = T(), d = t.data, host = t.host, u = who();
  if (!d) return `<section class="card"><h2>Dein Tisch</h2><p>${t.online ? 'Lade Tisch …' : 'Keine Internetverbindung. Der Tisch braucht Internet.'}</p>
    ${weg ? `<p><b>Wirklich verlassen?</b> ${t.info.host ? 'Dein Tisch wird aufgelöst, sobald wieder Internet da ist.' : 'Zurück kommst du nur mit einer Einladung oder dem QR-Code.'}</p>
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
    : (weg ? `<p><b>Wirklich verlassen?</b> Zurück kommst du nur mit einer Einladung oder dem QR-Code.</p><button data-act="verlassen-ja">Ja, Tisch verlassen</button><button class="alt" data-act="nein">Abbrechen</button>`
      : `<button class="alt" data-act="verlassen">Tisch verlassen</button>`);
  return `${tischKopf(d, leute)}
  <section class="card">${spiel}</section>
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
  const gb = el.querySelector('#gl-btn'); if (gb) gb.onclick = () => { if (GL.istOffen()) return; rein('glocke'); GL.oeffnen(() => raus('glocke')); tipps() };
  const tk = el.querySelector('#tk-btn'); if (tk) tk.onclick = () => import('./ticket.js').then(m => m.alleOeffnen());   // rote Zahl = direkt zu den Tickets (Josef 20.12.)
}
function meinBereich() { if (M.offen()) return; rein('mein'); M.oeffnen(() => raus('mein')); tipps() }
/* Kurze Tipps beim ersten Öffnen einer Stelle: nur solange noch welche offen sind (tipps.js) */
function tipps() { if (who() && localStorage.getItem('tipps')) import('./tipps.js').then(m => m.schau()).catch(() => { }) }
if (/^#(tipps|einfuehrung)$/.test(location.hash)) {   // Knopf „Tipps nochmal zeigen“ in der Hilfe
  history.replaceState(null, '', location.pathname + location.search); ls.set('tipps', { da: {} });
}
function render() {
  const html = document.documentElement;
  kopf();
  if (html.classList.contains('guest')) return;
  const t = T(), u = who(), amTisch = t && t.code;
  if (!u && !amTisch) { app.innerHTML = ''; return }
  let h;
  if (amTisch && ss.get('tisch-ansicht') !== 'start') { online(!!u); h = tischSeite() }
  else if (!u) h = '';
  else { online(true); h = tischZeile() + leuteKarte() + startseite() }
  app.innerHTML = h; tipps();
}

/* ================= Zurückwischen (Ticket 1) =================
   Jede offene Ebene (Gruppe, Menü unten, Mein Bereich) hat einen Eintrag im Verlauf: Zurück schließt sie.
   Ganz oben liegt ein „Wächter“: Zurück fragt erst „App verlassen?“. Am Tisch führt Zurück vom Tisch zur Startseite. */
const ebenen = [];
let ignorier = 0, frage = false;
function rein(art) { ebenen.push(art); history.pushState({ s: 'tief' }, '') }
function raus(art) { const i = ebenen.lastIndexOf(art); if (i < 0) return; ebenen.splice(i, 1); ignorier++; history.back() }
function waechter(st) { if (!ebenen.length && !frage && (!st || st.s === 'basis')) history.pushState({ s: 'wache' }, '') }
if (!history.state) { history.replaceState({ s: 'basis' }, ''); history.pushState({ s: 'wache' }, '') }
else if (history.state.s === 'basis') history.pushState({ s: 'wache' }, '');
addEventListener('popstate', e => {
  if (ignorier) { ignorier--; return waechter(e.state) }
  const art = ebenen.pop();
  if (art === 'sheet') sheet(null);
  else if (art === 'mein') M.schliessen();
  else if (art === 'glocke') GL.schliessen();
  else if (art === 'aufgabe') import('./challenge-seite.js').then(m => m.schliessen());
  else if (art === 'person') import('./person.js').then(m => m.schliessen());
  else if (art === 'gruppe') gruppeZu(true);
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
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'FORM') return;
  const a = b.dataset.act, t = T();
  const fehler = (m) => { const el = document.getElementById('zerr'); if (el) el.textContent = m; else t.hinweis(m) };
  if (a === 'aufgabe') return aufgabeOeffnen();
  if (a === 'person') return personOeffnen(b.dataset.u);
  if (a === 'alle-leute') { alleLeute = !alleLeute; return onlineMalen() }
  if (a === 'offline') { offlineAuf = !offlineAuf; b.textContent = offlineText(); b.setAttribute('aria-expanded', offlineAuf); return klappe(document.getElementById('offl-k'), offlineAuf) }
  if (a === 'gaeste') { gaesteAuf = !gaesteAuf; b.setAttribute('aria-expanded', gaesteAuf); return klappe(document.getElementById('gaeste-k'), gaesteAuf) }
  if (a === 'eroeffnen') { b.disabled = true; b.textContent = 'Einen Moment …'; try { await t.open(); ss.set('tisch-ansicht', null) } catch (x) { fehler(x.message || 'Hat nicht geklappt.'); b.disabled = false; b.textContent = 'Neuer Tisch' } return }
  if (a === 'startseite') { ss.set('tisch-ansicht', 'start'); return render() }
  if (a === 'zumtisch') { ss.set('tisch-ansicht', null); return render() }
  if (a === 'teilen') {
    const url = tischLink(t.code);
    if (navigator.share) return navigator.share({ title: 'Spiele', text: 'Komm an meinen Spieltisch!', url }).catch(() => { });
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link kopiert ✓' } catch (x) { b.textContent = url }
    return;
  }
  if (a === 'einladen-neu') {   // Account direkt einladen: erst Tisch eröffnen, dann einladen
    b.disabled = true;
    try { if (!t.code) await t.open(); await t.invite(b.dataset.u); ss.set('tisch-ansicht', null); render(); t.hinweis('Dein Tisch ist offen – Einladung ist verschickt.') }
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
  if (!u || (t && t.code) || document.querySelector('#einf, #mein:not([hidden]), #glocke:not([hidden]), #ta:not([hidden]), #tipp')) return;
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
T() && T().on(() => { if (!document.getElementById('sheet')) render() });
render();
titelLaden();
