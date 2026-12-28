/* Tisch (Plan Abschnitte 1–3, 13): läuft auf der Startseite UND auf jeder Spielseite.
   - Tisch eröffnen (nur mit Account), beitreten per Code/QR/Einladung (auch Gäste ohne Account)
   - Gastgeber wählt das Spiel oder startet eine Abstimmung → alle Handys springen automatisch ins Spiel
   - Online-Status der Accounts (was spielt wer), Einladungen als großes Fenster
   Daten: Firebase Realtime Database (Regeln: firebase/database.rules.json).
   Die Spiele selbst laufen übergangsweise noch über ihren eigenen Online-Teil (net.js):
   tisch.js trägt dafür vor dem Sprung ins Spiel Rolle + Spiel-Code in localStorage "net-<spiel>" ein. */
import { SPIELE, SPIEL, byNet } from './spiele.js';
import { beobachte, merke, istDa, PULS } from './sicht.js';
import { spitz } from './spitz.js';

const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const page = (location.pathname.split('/').pop() || 'index.html');
const isIndex = page === 'index.html' || page === '';
const hier = SPIELE.find(s => s.datei === page);
const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => A[x % A.length]).join('');
const konto = () => window.Auth && Auth.konto;
const EINL_MAX = 3 * 3600e3;   // Einladungen älter als 3 Stunden werden ignoriert

let fb = null, F, auth, R, rt;
let tisch = ls.get('tisch');   // {code, name, gast}
let data = null, meinTisch = null, uid = null, offTisch = null, offDa = null, hold = false, conn = false, gehe = false;
const H = new Set(), emit = () => H.forEach(f => { try { f() } catch (e) { console.error(e) } });

async function boot() {
  if (fb) return;
  fb = await import('./fb.js'); ({ F, auth, R, rt } = fb);
  await auth.authStateReady();
  uid = auth.currentUser && auth.currentUser.uid;
  F.onAuthStateChanged(auth, u => {
    const n = u && u.uid;
    if (n === uid) return;
    uid = n; if (!uid && tisch && !isIndex) setTisch(null);
    member(); watch(); nachholen();
  });
  F.onValue(F.ref(rt, '.info/serverTimeOffset'), s => { uhrVersatz = s.val() || 0 });
  F.onValue(F.ref(rt, '.info/connected'), s => { conn = s.val() === true; if (conn) { presence(); da(); nachholen() } emit() });
}
const isMember = () => !!(uid && auth.currentUser && !auth.currentUser.isAnonymous && konto() && konto().uid === uid);
const myName = () => (tisch && tisch.name) || (konto() && (konto().display || konto().name.split(' ')[0])) || ls.get('net-name') || 'Gast';

/* ---------- Online-Status (nur Accounts) ---------- */
const cid = rand(6);
function wo() { return hier ? hier.name : tisch ? 'am Tisch' : 'Startseite' }
const pfarbe = () => { const p = ls.get('profil'); return p && /^#[0-9a-f]{6}$/i.test(p.f || '') ? p.f : null };   // Ticket 12: Profilfarbe für die Farbvergabe am Tisch
const profil = () => { const p = ls.get('profil'); return p && p.e ? { e: String(p.e).slice(0, 40), f: String(p.f || '').slice(0, 9) } : null };   // Bild aus „Mein Bereich“ (Farbe + Emoji)
function presence() {
  if (!isMember() || !conn) return;
  const r = R('online/' + uid + '/' + cid);
  F.onDisconnect(r).remove().then(() => F.set(r, { name: myName().slice(0, 20), wo: wo(), tisch: tisch ? tisch.code : null, t: F.dbTime(), weg: wegSeit, av: profil() })).catch(() => { });
}
let wegSeit = document.visibilityState === 'hidden' ? Date.now() : null, uhrVersatz = 0;   // weg: seit wann die App im Hintergrund ist
const jetztServer = () => Date.now() + uhrVersatz;
document.addEventListener('visibilitychange', () => {
  wegSeit = document.visibilityState === 'hidden' ? jetztServer() : null;
  if (fb && uid) presence();
});
setInterval(() => { if (fb && uid && !wegSeit) presence() }, PULS);
let offOnline = [], online = { members: {}, online: {} }, nachsehen = 0;
const onlineH = new Set();
function watchOnline() {   // Liste "Wer ist online" (nur wenn jemand sie anzeigt)
  offOnline.forEach(f => f()); offOnline = [];
  clearInterval(nachsehen);
  if (!isMember() || !onlineH.size) return;
  const neu = (k, v) => { online[k] = v; onlineH.forEach(f => f(onlineList())) };
  online.online = {};
  nachsehen = setInterval(() => onlineH.forEach(f => f(onlineList())), 60e3);   // „offline“ entsteht auch ohne Änderung in der Datenbank
  offOnline.push(F.onValue(R('members'), s => neu('members', s.val() || {}), () => { }), beobachte(F, R, uid, o => neu('online', o)));   // nur sichtbare Leute (sicht.js)
}
function onlineList() {
  return Object.entries(online.members).filter(([id, m]) => id !== uid && m && m.g && online.online[id]).map(([id, m]) => {   // Ticket 9: nur Accounts mit Google-Anmeldung
    const c = Object.values(online.online[id] || {}).filter(x => istDa(x, jetztServer())); const on = c.length > 0;
    const x = c.sort((a, b) => (b.t || 0) - (a.t || 0))[0] || {};
    return { uid: id, name: spitz(id, m.name || x.name || '?'), echt: m.name || x.name || '?', on, wo: x.wo || '', tisch: x.tisch || null, av: x.av || m.av || null };
  }).sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
}

/* ---------- Einladungen (großes Fenster) ---------- */
let offEinl = null, einl = {};
/* Testversion (admin/testversion): Testtische und ihre Einladungen tragen probe:true. Wer dort mitspielt, wechselt automatisch hinein. */
const TEST = !!window.Testversion;
const zurProbe = code => { location.href = 'probe/?tisch=' + code; return new Promise(() => { }) };
function member() {
  if (offEinl) { offEinl(); offEinl = null }
  watchOnline();
  if (!isMember()) return;
  presence();
  offEinl = F.onValue(R('einladungen/' + uid), s => { einl = s.val() || {}; if (TEST) einl = Object.fromEntries(Object.entries(einl).filter(([, e]) => e && e.probe)); zeigeEinladung(); emit() }, () => { });
  meinKlopf();
  if (hier && tisch) F.remove(R('glocke/' + uid + '/dran_' + tisch.code)).catch(() => { });   // „Du bist dran“ erledigt sich, sobald man im Spiel ist
}
let einlOffen = null;
function zeigeEinladung() {
  const now = Date.now();
  const list = Object.entries(einl).filter(([from, e]) => {
    const alt = e && e.t && now - e.t > EINL_MAX, schon = tisch && e && e.tisch === tisch.code;
    if (!e || alt || schon) { F.remove(R('einladungen/' + uid + '/' + from)).catch(() => { }); return false }
    return true;
  });
  if (!list.length) { if (einlOffen) { modal(null); einlOffen = null } streifen(null); return }
  const [from, e] = list[0];
  if (einlOffen === from) return;
  /* Ticket 18: im Allein-Spiel kein großes Fenster – erst ein Streifen oben (Spiel läuft weiter), danach nur die Glocke 🔔.
     Antippen = Pause (Lauf wird gespeichert) und dann das Einladungsfenster. */
  if (hier && hier.solo && window.Solo && streifenFuer !== 'offen:' + from) { streifen(from, e); return }
  einlOffen = from;
  modal(`<h2>Einladung</h2><p><b>${esc(spitz(from, e.von))}</b> lädt dich an ${e.probe ? 'einen Testtisch' : 'den Tisch'} ein.</p>
    ${tisch ? `<p><small>Du sitzt gerade an einem anderen Tisch. Beim Beitreten verlässt du ihn.</small></p>` : ''}
    <p class="t-err"></p>
    <button data-t="ja">Beitreten</button><button data-t="nein" class="alt">Nein, danke</button>`, async b => {
    if (b === 'nein') { await einladungAntwort(from, false); einlOffen = null; modal(null); return }
    const er = document.querySelector('#tisch-modal .t-err'); er.textContent = 'Einen Moment …';
    const r = await einladungAntwort(from, true); einlOffen = null;
    if (r) { er.textContent = r; setTimeout(() => modal(null), 2500); return }
    modal(null);
    if (!isIndex) location.href = './';
  });
}
async function einladungAntwort(from, ja) {   // '' = erledigt, sonst Fehlertext
  const e = einl[from]; if (!e) return 'Diese Einladung gibt es nicht mehr.';
  const weg = () => F.remove(R('einladungen/' + uid + '/' + from)).catch(() => { });
  if (!ja) { await F.set(R('tische/' + e.tisch + '/eingeladen/' + uid), 'nein').catch(() => { }); await weg(); return '' }
  if (tisch) await leave().catch(() => { });
  if (e.probe && !TEST) { await weg(); return zurProbe(e.tisch) }
  const r = await join(e.tisch, myName(), false);
  await weg(); return r;
}
const einladungen = () => Object.entries(einl).filter(([, e]) => e && e.tisch && !(e.t && Date.now() - e.t > EINL_MAX) && !(tisch && e.tisch === tisch.code));

/* ---------- Anklopfen (Glocke, Josef 21.12.): jeder darf bei einem offenen Tisch anklopfen, der Gastgeber lässt rein oder lehnt
   ab (Grund als freier Text, darf leer sein). Je Person und Tisch höchstens ein offenes Anklopfen (anklopfen/<Tisch>/<uid>). Tisch zu → Anfragen verfallen. ---------- */
let klopf = {}, klopfCode = null, offKlopf = null, offMeinKlopf = null;
const klopfGesehen = new Set();
function klopfSync() {   // Gastgeber hört auf Anklopfen an seinem Tisch
  const soll = tisch && data && ichHost() ? tisch.code : null;
  if (soll === klopfCode) return;
  if (offKlopf) { offKlopf(); offKlopf = null } klopf = {}; klopfCode = soll;
  if (soll) offKlopf = F.onValue(R('anklopfen/' + soll), x => { klopf = x.val() || {}; zeigeKlopfen(); emit() }, () => { });
}
function zeigeKlopfen() {
  if (document.getElementById('tisch-modal')) return;
  const neu = Object.entries(klopf).find(([von, k]) => k && !k.ok && !klopfGesehen.has(von + (k.t || '')));
  if (!neu) return;
  klopfGesehen.add(neu[0] + (neu[1].t || ''));
  klopfDialog(neu[0]);
}
function klopfDialog(von) {   // Josef 21.12.: Reinlassen sofort; Ablehnen muss man bestätigen, Grund als freier Text (darf leer sein)
  const k = klopf[von]; if (!k) return;
  modal(`<h2>Anklopfen</h2><p><b>${esc(spitz(von, k.name))}</b> möchte an deinen Tisch.</p><button data-t="ja">Reinlassen</button><button data-t="nein" class="alt">Ablehnen</button><button data-t="x" class="alt">Später</button>`, b => {
    if (b === 'x') return modal(null);
    if (b === 'ja') { klopfAntwort(von, true); modal(null); hinweis(spitz(von, k.name) + ' kommt an den Tisch.'); return }
    ablehnenDialog(von, k.name);
  });
}
function ablehnenDialog(von, name) {
  modal(`<h2>${esc(name)} ablehnen?</h2>
    <label class="t-eigen"><input maxlength="120" placeholder="Grund" aria-label="Grund"></label>
    <button data-t="ok">Ablehnen</button><button data-t="zurueck" class="alt">Zurück</button>`, b => {
    if (b === 'zurueck') return klopfDialog(von);
    if (b !== 'ok') return;
    const g = ((document.querySelector('#tisch-modal input') || {}).value || '').trim();
    klopfAntwort(von, false, g); modal(null); hinweis('Abgelehnt – ' + name + ' bekommt Bescheid.');
  });
}
async function klopfAntwort(von, ja, grund) {
  if (!klopfCode) return;
  const r = R('anklopfen/' + klopfCode + '/' + von);
  if (ja) return F.update(r, { ok: true }).catch(() => { });
  await F.set(R('glocke/' + von + '/ab' + Date.now().toString(36)), { a: 'abgelehnt', von: uid, g: 'abgelehnt', k: (myName() + ' hat abgelehnt' + (grund ? ': ' + grund : '')).slice(0, 200), t: F.dbTime() }).catch(e => console.warn('Absage', e));
  await F.remove(r).catch(() => { });
}
async function anklopfen(code) {   // '' = angeklopft, sonst Fehlertext
  if (!isMember()) return 'Anklopfen geht nur mit Account.';
  try { await F.set(R('anklopfen/' + code + '/' + uid), { name: myName().slice(0, 30), t: F.dbTime() }) } catch (e) { return 'Das ging gerade nicht – Internet da?' }
  ls.set('angeklopft', { code, t: Date.now() }); meinKlopf(); emit(); return '';
}
function meinKlopf() {   // wer angeklopft hat, wartet auf „Reinlassen“ (dann automatisch an den Tisch) oder die Absage
  if (offMeinKlopf) { offMeinKlopf(); offMeinKlopf = null }
  const a = ls.get('angeklopft'); if (!a || !uid || !isMember()) return;
  if (Date.now() - a.t > EINL_MAX) { ls.set('angeklopft', null); return }
  const ende = () => { if (offMeinKlopf) { offMeinKlopf(); offMeinKlopf = null } ls.set('angeklopft', null); emit() };
  offMeinKlopf = F.onValue(R('anklopfen/' + a.code + '/' + uid), async x => {
    const v = x.val();
    if (!v) return ende();
    if (!v.ok) return;
    ende(); F.remove(R('anklopfen/' + a.code + '/' + uid)).catch(() => { });
    if (tisch && tisch.code === a.code) return;
    if (tisch) await leave().catch(() => { });
    const r = await join(a.code, myName(), false);
    hinweis(r || 'Du darfst rein – willkommen am Tisch!');
    if (!r && !isIndex) location.href = './';
  }, () => ende());
}

let streifenFuer = null;
function streifen(from, e) {
  addCss();
  if (from && streifenFuer === from && (document.getElementById('tisch-streifen') || document.getElementById('tisch-glocke'))) return;   // schon da
  document.getElementById('tisch-streifen')?.remove(); document.getElementById('tisch-glocke')?.remove();
  clearTimeout(streifen.t); if (!from) { streifenFuer = null; return }
  const auf = () => { if (window.Solo && Solo.pause) Solo.pause(); streifenFuer = 'offen:' + from; document.getElementById('tisch-streifen')?.remove(); document.getElementById('tisch-glocke')?.remove(); zeigeEinladung() };
  const neu = streifenFuer !== from; streifenFuer = from;
  const glocke = () => {
    document.getElementById('tisch-streifen')?.remove();
    const g = document.createElement('button'); g.id = 'tisch-glocke'; g.textContent = '🔔'; g.setAttribute('aria-label', 'Einladung von ' + spitz(from, e.von) + ' ansehen'); g.onclick = auf;
    const bar = document.getElementById('solo-ev'); if (bar) bar.insertBefore(g, bar.querySelector('.ps')); else document.body.appendChild(g);
  };
  if (!neu) return glocke();
  const d = document.createElement('button'); d.id = 'tisch-streifen'; d.setAttribute('role', 'status');
  d.innerHTML = `🔔 <b>${esc(spitz(from, e.von))}</b> lädt dich an den Tisch ein – <u>antippen</u>`; d.onclick = auf;
  document.body.appendChild(d); streifen.t = setTimeout(glocke, 9000);
}

/* ---------- Tisch ---------- */
function setTisch(t) {
  tisch = t; ls.set('tisch', t); if (t) chatStart();
  if (!t) { data = null; ls.set('tisch-gesehen', null) }
  cleanNet(); presence(); watch(); pill(); emit();
}
/* alte Spiel-Verbindungen vom Tisch aufräumen, damit ein Spiel später "allein" nicht wieder online startet */
function cleanNet() {
  if (tisch && !data) return;   // Tischdaten noch nicht da (z. B. offline) → nichts anfassen
  const sp = data && data.spiel;
  for (const s of SPIELE) {
    const n = ls.get('net-' + s.net);
    if (n && n.tisch && !(sp && sp.net === s.net && sp.code === n.code)) ls.set('net-' + s.net, null);
  }
}
function watch() {
  if (offTisch) { offTisch(); offTisch = null }
  if (offDa) { offDa(); offDa = null }
  if (!tisch || !uid) { data = null; klopfSync(); emit(); return }
  const code = tisch.code;
  offTisch = F.onValue(R('tische/' + code), s => {
    if (!tisch || tisch.code !== code || gehe) return;
    data = s.val();
    if (!data) { setTisch(null); hinweis('Der Tisch wurde aufgelöst.'); return }
    if (!data.leute || !data.leute[uid]) { setTisch(null); hinweis('Du bist nicht mehr am Tisch.'); return }
    if (!!tisch.host !== ichHost()) { tisch.host = ichHost(); ls.set('tisch', tisch) }   // auch ohne Internet wissen, wem der Tisch gehört
    if (hier && data.spiel && isMember()) merke(data.leute, uid);
    themaFolgen(); cleanNet(); autoNav(); gastgeberAufgaben(); klopfSync(); pill(); warteSolo(); emit();
  }, x => { console.warn('Tisch', x); if (/permission/i.test(x.message || x.code || '')) { setTisch(null) } });
  da();
}
function da() {   // "ist gerade da" (grauer Punkt, wenn die App zu ist)
  if (!tisch || !uid || !conn) return;
  const r = R('tische/' + tisch.code + '/leute/' + uid + '/da');
  F.onDisconnect(r).remove().then(() => F.set(r, true)).catch(() => { });
}
const ichHost = () => !!(data && uid && data.host === uid);
/* Mitten im Spiel lädt kein Handy mehr wegen des Themas neu (Josef 25.12.: dabei riss jedes Mal die Verbindung zum Tisch ab).
   Wechselt der Gastgeber das Thema (nur noch bei einer alten App-Version), gilt es hier erst beim nächsten Öffnen. */
function themaFolgen() {
  const sp = data && data.spiel, g = sp && byNet(sp.net); if (!g || page !== g.datei || !sp.thema || ichHost()) return;
  ls.set('thema-tisch', { seite: g.datei, thema: sp.thema });
}

async function open() {   // Tisch eröffnen (nur mit Account)
  await boot();
  if (!isMember()) throw new Error('Nur mit Account möglich.');
  for (let i = 0; i < 5; i++) {
    const code = rand(4), name = myName();
    try {
      await F.set(R('tische/' + code), { host: uid, hostName: name, t: F.dbTime(), ...(TEST ? { probe: true } : {}), leute: { [uid]: { name, gast: false, ab: F.dbTime(), da: true, f: pfarbe() } } });
      meinTisch = code; setTisch({ code, name });
      return code;
    } catch (x) { if (!/permission/i.test(x.message || x.code || '')) throw x }   // Code schon vergeben → anderen nehmen
  }
  throw new Error('Das ging gerade nicht. Bitte nochmal tippen.');
}
async function join(code, name, gast) {   // gibt Fehlertext zurück oder ''
  await boot();
  code = String(code || '').trim().toUpperCase();
  if (!uid) return 'Bitte zuerst anmelden.';
  let d;
  try { d = (await F.get(R('tische/' + code))).val() } catch (x) { return /permission/i.test(x.message || '') ? 'Diesen Tisch gibt es nicht mehr.' : 'Keine Internetverbindung.' }
  if (!d) return 'Diesen Tisch gibt es nicht mehr.';
  if (d.probe && !TEST) return zurProbe(code);
  if (TEST && !d.probe) return 'Dieser Tisch läuft nicht in der Testversion.';
  name = String(name || (konto() && (konto().display || konto().name.split(' ')[0])) || ls.get('net-name') || 'Gast').trim().slice(0, 14) || 'Gast';
  const alt = d.leute && d.leute[uid];
  wegMerken(code, null);
  try { await F.update(R('tische/' + code + '/leute/' + uid), alt ? { name, da: true, f: pfarbe() } : { name, gast: !!gast, ab: F.dbTime(), da: true, f: pfarbe() }) }
  catch (x) { return 'Beitreten hat nicht geklappt. Bitte nochmal versuchen.' }
  if (tisch && tisch.code !== code) await leave(true).catch(() => { });
  // läuft schon ein Spiel: nicht automatisch hineinspringen (Neue schauen zu bis zum nächsten Spiel; am Tisch gibt es "Trotzdem mitspielen")
  if (d.spiel) ls.set('tisch-gesehen', code + ':' + d.spiel.id);
  setTisch({ code, name, gast: !!gast });
  return '';
}
async function joinGuest(code, name) {   // Gast ohne Account: '' = drin, 'fehlt' = kein Tisch, sonst Fehlertext
  await boot();
  code = String(code || '').trim().toUpperCase();
  try { if (!auth.currentUser) { await F.signInAnonymously(auth); uid = auth.currentUser.uid } }
  catch (x) { return /network/i.test(x.code || '') ? 'Keine Internetverbindung.' : 'fehlt' }
  let d; try { d = (await F.get(R('tische/' + code))).val() } catch (x) { d = null }
  if (!d) return 'fehlt';
  ls.set('net-name', String(name).slice(0, 14));
  return join(code, name, true);
}
/* Ohne Internet (Josef 24.12.): Verlassen und Auflösen klappen am Handy sofort. Am Server wird es nachgeholt, sobald wieder
   Internet da ist (auch wenn die App dazwischen zu war): tisch-weg = {<Tisch>: uid} */
const wegListe = () => ls.get('tisch-weg') || {};
function wegMerken(code, wer) {
  const l = wegListe(); if (wer) l[code] = wer; else delete l[code];
  ls.set('tisch-weg', Object.keys(l).length ? l : null);
}
const netz = () => conn && navigator.onLine;
const kurz = p => Promise.race([p, new Promise(r => setTimeout(r, netz() ? 4000 : 200))]);   // nie endlos auf den Server warten
async function nachholen() {
  if (!conn || !uid) return;
  for (const [code, wer] of Object.entries(wegListe())) {
    if (wer !== uid) continue;
    try {
      const d = (await F.get(R('tische/' + code))).val();
      if (!wegListe()[code]) continue;   // inzwischen wieder beigetreten
      if (d && d.host === uid) await tischLoeschen(code, d);
      else if (d && d.leute && d.leute[uid]) await F.remove(R('tische/' + code + '/leute/' + uid));
      wegMerken(code, null);
    } catch (x) { console.warn('Tisch nachholen', x); if (/permission/i.test(x.message || x.code || '')) wegMerken(code, null) }
  }
}
async function leave(still) {
  if (!tisch) return;
  const code = tisch.code, wer = uid || (konto() && konto().uid), da = netz();
  gehe = true; wegMerken(code, wer);
  try {
    if (fb && uid) await kurz(F.remove(R('tische/' + code + '/leute/' + uid)).catch(() => { }).then(() => { if (da) wegMerken(code, null) }));
  } finally { gehe = false }
  if (!still) setTisch(null);
}
async function dissolve() {
  if (!ichHost()) return;
  const code = tisch.code;
  gehe = true; wegMerken(code, uid);
  try { await kurz(tischLoeschen(code, data).then(() => wegMerken(code, null))) }
  catch (x) { wegMerken(code, null); throw x } finally { gehe = false }
  setTisch(null);
}
async function tischLoeschen(code, d) {
  const ein = (d && d.eingeladen) || {};   // Glocke: offene Einladungen und Anklopfen zu diesem Tisch verfallen
  await Promise.all([F.remove(R('anklopfen/' + code)), ...Object.entries(ein).filter(([, v]) => v === 'offen')
    .map(([to]) => F.remove(R('einladungen/' + to + '/' + uid)))].map(x => x.catch(() => { })));
  await F.remove(R('spielnetz/' + code)).catch(() => { });   // U5
  await F.remove(R('tische/' + code));
}

/* ---------- Spielwahl + Abstimmung (nur Gastgeber) ---------- */
async function choose(id, stimmen) {
  if (!ichHost() || !SPIEL[id] || SPIEL[id].buch) return;
  const s = SPIEL[id], sp = { id: rand(8), spiel: id, net: s.net, code: rand(4), t: F.dbTime(), thema: window.Themen ? Themen.ziehen() : 'alm' };
  if (stimmen) sp.stimmen = stimmen;
  hold = true;
  await F.remove(R('spielnetz/' + tisch.code)).catch(() => { });   // U5: Nachrichten alter Spiele an diesem Tisch löschen
  try { await F.update(R('tische/' + tisch.code), { spiel: sp, abst: null, stimmen: null, t: F.dbTime() }) }
  finally { hold = false }
  autoNav();
}
async function spielEnde() {   // U2 A: „Spiel beenden“ – Spiel vom Tisch nehmen, damit niemand in ein totes Spiel springt
  if (!ichHost() || !data || !data.spiel) return;
  const tc = tisch.code;
  await F.update(R('tische/' + tc), { spiel: null, t: F.dbTime() }).catch(() => { });
  await new Promise(r => setTimeout(r, 1000));   // U5: kurz warten, damit alle das „Ende“ noch bekommen, dann Spiel-Nachrichten löschen
  await F.remove(R('spielnetz/' + tc)).catch(() => { });
}
async function startVote() { if (ichHost()) await F.update(R('tische/' + tisch.code), { abst: { t: F.dbTime() }, stimmen: null }) }
async function vote(ids) { if (data && data.abst) await F.set(R('tische/' + tisch.code + '/stimmen/' + uid), ids.slice(0, 3)) }
async function cancelVote() { if (ichHost()) await F.update(R('tische/' + tisch.code), { abst: null, stimmen: null }) }
let zaehlt = false;
async function endVote() {
  if (!ichHost() || !data.abst || zaehlt) return;
  const n = {};
  Object.values(data.stimmen || {}).forEach(v => (Array.isArray(v) ? v : Object.values(v || {})).forEach(id => { if (SPIEL[id] && !SPIEL[id].buch) n[id] = (n[id] || 0) + 1 }));
  const max = Math.max(0, ...Object.values(n));
  if (!max) return cancelVote();
  const top = Object.keys(n).filter(k => n[k] === max);
  zaehlt = true;
  try { await choose(top[Math.floor(Math.random() * top.length)], max) } finally { zaehlt = false }
}
function gastgeberAufgaben() {   // Abstimmung endet von selbst, wenn alle abgestimmt haben
  if (!ichHost() || !data.abst || hold) return;
  const wer = Object.keys(data.leute || {}), st = data.stimmen || {};
  if (wer.length && wer.every(w => st[w])) endVote();
}
async function invite(to) {
  if (!tisch || !(ichHost() || meinTisch === tisch.code)) return;   // auch direkt nach dem Eröffnen (Tischdaten evtl. noch nicht geladen)
  await F.update(F.ref(rt), {
    ['tische/' + tisch.code + '/eingeladen/' + to]: 'offen',
    ['einladungen/' + to + '/' + uid]: { tisch: tisch.code, von: myName(), t: F.dbTime(), ...(TEST ? { probe: true } : {}) }
  });
}

/* ---------- U3: Allein spielen beim Warten ----------
   Wer im gemeinsamen Spiel auf jemanden wartet, kann solange ein Allein-Spiel spielen (warte-solo im Handy).
   Am Tisch steht dann leute/<uid>/solo = Spielname („Steffi spielt Wurm“). Kommt der Abwesende zurück (da wird wieder true),
   hält das Allein-Spiel an (Lauf gespeichert), kurz „<Name> ist zurück“, dann automatisch zurück ins gemeinsame Spiel. */
const SOLO = SPIELE.filter(s => s.solo);
const daVon = (n) => { const l = Object.values((data && data.leute) || {}).find(x => x && x.name === n); return !!(l && l.da) };
function alleinSpielen(id, wer, zurueck) {
  const g = SOLO.find(s => s.id === id); if (!g || !tisch) return;
  wer = (wer || []).map(String).slice(0, 6);
  ls.set('warte-solo', { tisch: tisch.code, wer, da: wer.map(daVon), zurueck: zurueck || '@spiel', t: Date.now() });
  location.href = g.datei;
}
const warte = () => { const w = ls.get('warte-solo'); return w && tisch && w.tisch === tisch.code && Date.now() - (w.t || 0) < 3 * 3600e3 ? w : null };
let zurueckLaeuft = false;
const soloRef = () => R('tische/' + tisch.code + '/leute/' + uid + '/solo');
function warteSolo() {   // bei jeder Änderung am Tisch
  if (!fb || !uid || !tisch || !data) return;
  const w = warte(), meins = data.leute && data.leute[uid];
  if (!(hier && hier.solo && w)) { if (meins && meins.solo && conn) F.remove(soloRef()).catch(() => { }); return }
  if (!data.spiel) { ls.set('warte-solo', null); warteKnopf(null); if (meins && meins.solo) F.remove(soloRef()).catch(() => { }); hinweis('Das gemeinsame Spiel wurde beendet.'); return }
  if (meins && meins.solo !== hier.name && conn) F.onDisconnect(soloRef()).remove().then(() => F.set(soloRef(), hier.name)).catch(() => { });
  warteKnopf(w);
  const st = w.wer.map(daVon), vorher = w.da || [];
  if (!zurueckLaeuft && st.length && st.every(x => x) && st.some((x, i) => !vorher[i])) zurueckZumSpiel(w, true);
  else if (st.some((x, i) => !x && vorher[i])) { w.da = st; ls.set('warte-solo', w) }   // war beim Start noch „da“, ist jetzt weg → später als Rückkehr erkennen
}
function zurueckZumSpiel(w, auto) {
  zurueckLaeuft = true; ls.set('warte-solo', null);
  if (window.Solo && Solo.pause) Solo.pause();   // Lauf wird gespeichert
  if (auto) hinweis(`${w.wer.join(', ')} ${w.wer.length > 1 ? 'sind' : 'ist'} zurück – weiter geht's!`);
  setTimeout(() => { if (w.zurueck === '@spiel' && data && data.spiel) go(); else location.href = w.zurueck === '@spiel' ? './' : w.zurueck }, auto ? 1800 : 100);
}
function warteKnopf(w) {
  let b = document.getElementById('tisch-warte');
  if (!w) { if (b) b.remove(); return }
  addCss();
  if (!b) { b = document.createElement('button'); b.id = 'tisch-warte'; const bar = document.getElementById('solo-ev'); if (!bar) return; bar.insertBefore(b, bar.querySelector('.ps')); b.onclick = () => { const x = warte(); if (x) zurueckZumSpiel(x, false) } }
  b.textContent = '↩ Spiel'; b.setAttribute('aria-label', 'Zurück ins gemeinsame Spiel (wir warten auf ' + w.wer.join(', ') + ')');
}

/* ---------- automatisch ins gewählte Spiel ---------- */
function autoNav() {
  if (hold || !data || !data.spiel || !tisch) return;
  const sp = data.spiel, key = tisch.code + ':' + sp.id;
  if (ls.get('tisch-gesehen') === key) return;
  ls.set('tisch-gesehen', key);
  go();
}
function go() {   // ins aktuelle Spiel des Tisches
  const sp = data && data.spiel, g = sp && byNet(sp.net); if (!g) return;
  ls.set('net-name', myName());
  const alt = ls.get('net-' + sp.net), gleich = alt && alt.code === sp.code;   // U2: beim Zurückkommen gemerkte Plätze behalten
  ls.set('net-' + sp.net, { role: ichHost() ? 'host' : 'guest', code: sp.code, tc: tisch.code, tisch: true, ...(gleich && alt.seats ? { seats: alt.seats } : {}) });
  ls.set('tisch-gesehen', tisch.code + ':' + sp.id);
  ls.set('thema-tisch', { seite: g.datei, thema: sp.thema || 'alm' });   // alle sehen das Thema des Gastgebers
  if (page === g.datei) location.reload(); else location.href = g.datei;
}

/* ---------- kleine Oberfläche: Fenster, Hinweis, "Tisch"-Knopf auf Spielseiten ---------- */
const CSS = `
#tisch-modal{position:fixed;inset:0;z-index:80;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px;font:18px/1.45 Atkinson Hyperlegible Next,system-ui,sans-serif}
#tisch-modal>div{background:#17599f;color:#fff;border-radius:22px;padding:22px 18px;max-width:420px;width:100%;box-shadow:0 10px 40px #0008}
#tisch-modal h2{margin:0 0 8px;font-size:28px}#tisch-modal p{margin:0 0 12px}
#tisch-modal button{display:block;width:100%;min-height:58px;border-radius:29px;border:0;background:#fff;color:#17599f;font:600 21px Atkinson Hyperlegible Next,system-ui,sans-serif;margin:0 0 10px;cursor:pointer}
#tisch-modal button.alt{background:transparent;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#tisch-modal .t-eigen{display:block;margin:6px 0 8px;font-size:18px}#tisch-modal .t-eigen input{display:block;width:100%;box-sizing:border-box;margin-top:4px;min-height:48px;border-radius:12px;border:0;padding:0 12px;font:500 18px Atkinson Hyperlegible Next,system-ui,sans-serif;color:#0c2340}
#tisch-modal .t-err{color:#ffd54a;font-weight:600;min-height:0}
#tisch-pill{position:fixed;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:70;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:22px;background:#17599f;color:#fff;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;text-decoration:none;box-shadow:0 3px 12px #0005}
#live-bar #tisch-pill{position:static;flex:none;min-height:34px;padding:0 10px;font-size:14px;box-shadow:none;background:#ffffff26}
#tisch-streifen{position:fixed;left:0;right:0;top:0;z-index:75;display:block;width:100%;min-height:44px;border:0;padding:6px 12px calc(6px);background:#ffd54ae6;color:#2a1d00;font:500 16px/1.3 Atkinson Hyperlegible Next,system-ui,sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 10px #0004;pointer-events:auto}
#tisch-glocke{flex:none;min-height:40px;min-width:44px;border-radius:20px;border:0;background:#ffd54a;color:#2a1d00;font-size:20px;cursor:pointer;animation:glocke 1.2s ease 2}
@keyframes glocke{0%,100%{transform:none}20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}}
#tisch-warte{flex:none;min-height:40px;padding:0 10px;border-radius:20px;border:0;background:#2fb35a;color:#fff;font:600 15px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo-ev:has(#tisch-warte) #tisch-pill{display:none}
#solo-ev #tisch-pill{position:static;flex:none;min-height:34px;padding:0 10px;font-size:14px;box-shadow:none;background:#ffffff26}
#tisch-hinweis{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:90;background:#10233a;color:#fff;padding:12px 18px;border-radius:14px;font:600 17px Atkinson Hyperlegible Next,system-ui,sans-serif;box-shadow:0 4px 18px #0006;max-width:90vw}`;
let css = false;
function addCss() { if (css) return; css = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st) }
function modal(html, onBtn) {
  addCss();
  let m = document.getElementById('tisch-modal');
  if (!html) { if (m) m.remove(); return }
  if (!m) { m = document.createElement('div'); m.id = 'tisch-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m) }
  m.innerHTML = `<div>${html}</div>`;
  m.onclick = e => { const b = e.target.closest('[data-t]'); if (b && onBtn) onBtn(b.dataset.t) };
}
function hinweis(t) {
  addCss();
  const h = document.createElement('div'); h.id = 'tisch-hinweis'; h.textContent = t; h.setAttribute('role', 'status');
  document.body.appendChild(h); setTimeout(() => h.remove(), 4000);
}
function pill() {
  if (isIndex) return;
  addCss();
  let p = document.getElementById('tisch-pill');
  if (!tisch) { if (p) p.remove(); return }
  if (!p) { p = document.createElement('a'); p.id = 'tisch-pill'; p.href = './'; document.body.appendChild(p) }
  const bar = document.getElementById('live-bar') || document.getElementById('solo-ev');   // in Spielen: klein in der Ereignis-Leiste, damit nichts verdeckt wird
  if (bar && p.parentNode !== bar) bar.appendChild(p);
  p.innerHTML = bar ? 'Tisch' : '‹ Tisch';
  p.title = 'Zurück zum Tisch (andere Spiele, Leute einladen)';
  if (!pill.tipp && localStorage.getItem('tipps')) { pill.tipp = true; import('./tipps.js').then(m => m.schau()).catch(() => { }) }
}

/* ---------- Push „Du bist dran“ (Schritt 13) ----------
   App im Hintergrund → „gerade weg“ (da fällt weg, wie beim Schließen). Kommt so jemand dran, schickt EIN Handy am Tisch
   (das erste anwesende mit Account, nach uid sortiert) einen Weck-Auftrag wecken/<ziel>/<ich>; der Push-Dienst auf dem NUC
   macht daraus die Benachrichtigung und löscht den Auftrag. */
document.addEventListener('visibilitychange', () => {
  if (!tisch || !uid || !conn || !fb) return;
  if (document.visibilityState === 'hidden') F.remove(R('tische/' + tisch.code + '/leute/' + uid + '/da')).catch(() => { });
  else da();
});
function wecken(name, spiel, zug) {
  if (!fb || !isMember() || !conn || !data || !tisch) return false;
  const L = Object.entries(data.leute || {}).filter(([, l]) => l && !l.gast);
  const ziel = L.find(([, l]) => l.name === name); if (!ziel || ziel[0] === uid || ziel[1].da) return false;
  const sender = L.filter(([, l]) => l.da).map(([id]) => id).sort()[0]; if (sender !== uid) return false;
  F.set(R('wecken/' + ziel[0] + '/' + uid), { art: 'dran', tisch: tisch.code, spiel: String(spiel || '').slice(0, 30), von: myName().slice(0, 20), ...(zug ? { zug: String(zug).slice(0, 20) } : {}), t: F.dbTime() }).catch(() => { });
  return true;
}

/* ---------- Schnittstelle für die Startseite (start.js) und konto.js ---------- */
window.Tisch = {
  get code() { return tisch && tisch.code }, get info() { return tisch }, get data() { return data }, get uid() { return uid },
  get host() { return ichHost() }, get member() { return fb ? isMember() : !!konto() }, get online() { return conn },
  on(f) { H.add(f); return () => H.delete(f) },
  onOnline(f) { onlineH.add(f); boot().then(() => { watchOnline(); f(onlineList()) }); return () => { onlineH.delete(f); if (!onlineH.size) watchOnline() } },
  profil() { presence(); if (isMember() && conn) F.set(R('members/' + uid + '/av'), profil()).catch(() => { }); if (tisch && conn) F.set(R('tische/' + tisch.code + '/leute/' + uid + '/f'), pfarbe()).catch(() => { }) },
  get einladungen() { return einladungen() }, einladungAntwort, get klopfen() { return klopfCode ? Object.entries(klopf).filter(([, k]) => k && !k.ok) : [] }, klopfDialog, anklopfen, get angeklopft() { return ls.get('angeklopft') }, get uid() { return uid },
  boot, open, join, joinGuest, leave, dissolve, choose, spielEnde, alleinSpielen, SOLO, startVote, vote, endVote, cancelVote, invite, go, hinweis, wecken
};

/* Start: Firebase nur laden, wenn es gebraucht wird (Account oder offener Tisch) – allein ohne Account startet alles sofort und offline */
pill();
/* Chat (chat.js): Tisch-Chat + private Chats, auf allen Seiten */
let chatAn = false;
function chatStart() {
  if (chatAn || !fb) return; chatAn = true;
  import('./chat.js').then(m => m.startChat({ F, R, rt, isIndex, uid: () => uid, tisch: () => tisch, data: () => data, name: myName, member: isMember, on: f => { H.add(f); return () => H.delete(f) } })).catch(e => console.warn('Chat', e));
}
if (konto() || tisch) boot().then(() => { member(); watch(); chatStart() }).catch(e => console.warn('Tisch', e));
else if (isIndex) document.addEventListener('konto', () => { if (konto() && !fb) boot().then(() => { member(); watch(); chatStart() }) });
if (isIndex) document.addEventListener('konto', () => { if (fb) { const n = auth.currentUser && auth.currentUser.uid; if (n !== uid) { uid = n; member(); watch() } else member() } });
