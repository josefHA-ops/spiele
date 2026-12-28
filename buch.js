/* Spielebuch (Plan Spiele-Optimierung, Teil B): Ergebnisse speichern und auswerten.
   - App-Spiele: ablauf.js legt am Spielende einen Eintrag in localStorage "buch-ausgang" (auch offline).
     Diese Datei schickt ihn, sobald möglich, nach Firestore (buch/{id}). Spiele gegen den Computer werden nicht eingetragen.
   - Echte Spiele (Papier, Karten am Tisch …) trägt nur Josef über spielebuch.html ein.
   - Freie Namen (Mitspieler ohne Account) stehen in buchnamen/{schlüssel}; Josef kann sie einem Account zuordnen.
   Eintrag: {spiel, name, datum(ms), quelle:'app'|'echt', von:uid, sp:[{n:Name, u:uid|null, p:Platz, pt:Punkte|null}], s:[Sieger-Index], x:{kniffel:[…], vergessen:[…]}} */
import './stufen.js';
import { spitz } from './spitz.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const AUS = 'buch-ausgang';
let fb = null;
async function boot() {
  if (!fb) { fb = await import('./fb.js'); await fb.auth.authStateReady() }
  const u = fb.auth.currentUser, k = window.Auth && Auth.konto;
  return u && !u.isAnonymous && k && k.uid === u.uid ? u : null;
}
export const nameKey = n => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[\/.#$\[\]]/g, '_').slice(0, 40) || '_';

/* ---------- Ausgang: gemerkte Einträge verschicken ---------- */
let laeuft = false;
export async function senden() {
  if (laeuft) return; const liste = ls.get(AUS) || []; if (!liste.length) return;
  laeuft = true;
  try {
    const u = await boot(); if (!u) return;
    const { F, db } = fb;
    for (const e of liste.slice()) {
      try {
        const ref = F.doc(db, 'buch', e.id);
        const da = await F.getDoc(ref).catch(() => null);
        if (!da || !da.exists()) {
          const { id, ...d } = e;
          await F.setDoc(ref, Object.assign(d, { von: u.uid, t: F.serverTimestamp() }));
          for (const s of e.sp) if (!s.u) await merkName(s.n);
        }
        const rest = (ls.get(AUS) || []).filter(x => x.id !== e.id); ls.set(AUS, rest);
        import('./profilbild/frei.js').then(P => P.laden(true)).catch(() => { });
      } catch (err) { console.warn('Spielebuch: nicht gesendet', err && err.code); if (err && /permission|invalid/.test(err.code || '')) { ls.set(AUS, (ls.get(AUS) || []).filter(x => x.id !== e.id)) } else break }
    }
  } finally { laeuft = false }
}
export async function merkName(n) {
  const { F, db } = fb, ref = F.doc(db, 'buchnamen', nameKey(n));
  const d = await F.getDoc(ref).catch(() => null);
  if (d && !d.exists()) await F.setDoc(ref, { name: String(n).trim().slice(0, 30), uid: null }).catch(() => { });
}
/* Eintrag von ablauf.js (App-Spiel) */
export function app(e) {
  const l = ls.get(AUS) || [];
  if (!l.some(x => x.id === e.id) && !(ls.get('buch-gesendet') || []).includes(e.id)) {
    l.push(e); ls.set(AUS, l.slice(-50));
    const g = (ls.get('buch-gesendet') || []).concat(e.id).slice(-30); ls.set('buch-gesendet', g);
  }
  senden();
}
addEventListener('online', () => senden());
setTimeout(senden, 1500);

/* Ticket 9 (Josef 20.12.): Accounts ohne Google-Anmeldung (members/<uid> ohne g) tauchen in Ranglisten, Vergleich und Rekorden nicht auf */
export const versteckt = new Set();
let heisst = {};   // uid → aktueller Name (alte Einträge zeigen damit nie einen früheren Namen)
export async function versteckteLaden() {
  try { const m = (await fb.F.get(fb.R('members'))).val() || {}; versteckt.clear(); heisst = Object.fromEntries(Object.entries(m).map(([id, p]) => [id, p && p.name])); for (const [id, p] of Object.entries(m)) if (!(p && p.g)) versteckt.add(id) } catch (e) { }
}
const sichtbar = k => !versteckt.has(k);
/* ---------- Lesen / Schreiben für spielebuch.html ---------- */
export async function laden() {
  const u = await boot(); if (!u) throw new Error('nicht angemeldet');
  const { F, db } = fb;
  const [b, n] = await Promise.all([F.getDocs(F.collection(db, 'buch')), F.getDocs(F.collection(db, 'buchnamen'))]);
  const eintraege = b.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(e => Array.isArray(e.sp)).sort((a, b) => b.datum - a.datum);
  const namen = Object.fromEntries(n.docs.map(d => [d.id, d.data()]));
  await versteckteLaden();
  let rek = {};   // Rekorde und Titel: führt der NUC-Dienst (rekorde/<spiel_art>, rekorde/titel)
  try { rek = (await fb.F.get(fb.R('rekorde'))).val() || {} } catch (e) { console.warn('Rekorde', e) }
  for (const e of eintraege) e.sp = e.sp.map(s => s.u && heisst[s.u] ? { ...s, n: heisst[s.u] } : s);
  for (const r of [...Object.values(rek), ...Object.values(rek.titel || {})]) if (r && r.uid && heisst[r.uid]) r.name = heisst[r.uid];
  return { eintraege, namen, ich: u.uid, rek };
}
export async function speichern(e, id) {
  const u = await boot(); if (!u) throw new Error('nicht angemeldet');
  const { F, db } = fb;
  id = id || crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const alt = e.von || u.uid;
  const d = { spiel: e.spiel, name: e.name, datum: e.datum, quelle: e.quelle || 'echt', von: alt, sp: e.sp, s: e.s, x: e.x || {}, t: F.serverTimestamp() };
  await F.setDoc(F.doc(db, 'buch', id), d);
  for (const s of e.sp) if (!s.u) await merkName(s.n);
  return id;
}
export async function loeschen(id) { await boot(); await fb.F.deleteDoc(fb.F.doc(fb.db, 'buch', id)) }
export async function accounts() {   // nur Josef (admin) darf die Account-Liste lesen
  await boot(); const { F, db } = fb;
  const s = await F.getDocs(F.collection(db, 'users'));
  return s.docs.map(d => ({ uid: d.id, name: d.data().display || d.data().fullName || d.data().email || '?', voll: d.data().fullName || d.data().email || '', status: d.data().status })).filter(x => x.status !== 'deleted');
}
export async function zuordnen(key, uid) { await boot(); await fb.F.updateDoc(fb.F.doc(fb.db, 'buchnamen', key), { uid: uid || null }) }

/* ---------- Auswertung ---------- */
/* Spieler-Schlüssel: Account-uid, sonst freier Name (bzw. der Account, dem Josef den Namen zugeordnet hat) */
export function schluessel(s, namen) {
  if (s.u) return s.u;
  const n = namen[nameKey(s.n)];
  return n && n.uid ? n.uid : 'n:' + nameKey(s.n);
}
export function spielerListe(eintraege, namen) {
  const m = new Map();   // key -> {key, name, zuletzt}
  for (const e of eintraege) for (const s of e.sp) {
    const k = schluessel(s, namen), alt = m.get(k);
    if (!alt || (s.u && (!alt.hatU || e.datum > alt.zuletzt))) m.set(k, { key: k, name: s.n, zuletzt: e.datum, hatU: !!s.u, account: k.indexOf('n:') !== 0 });
  }
  return [...m.values()].filter(p => sichtbar(p.key)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
export const gewonnen = (e, i) => (e.s || []).includes(i);
export function rangliste(eintraege, namen, spiel) {
  const m = new Map();
  for (const e of eintraege) {
    if (spiel && e.spiel !== spiel) continue;
    e.sp.forEach((s, i) => {
      const k = schluessel(s, namen); const r = m.get(k) || { key: k, partien: 0, siege: 0 };
      r.partien++; if (gewonnen(e, i)) r.siege++; m.set(k, r);
    });
  }
  return [...m.values()].filter(r => sichtbar(r.key)).map(r => Object.assign(r, { rate: r.partien ? r.siege / r.partien : 0 }))
    .sort((a, b) => b.rate - a.rate || b.siege - a.siege || b.partien - a.partien);
}
/* Direktvergleich: wer war in gemeinsamen Partien besser platziert */
export function vergleich(eintraege, namen, a, b) {
  const r = { n: 0, a: 0, b: 0, gleich: 0, spiele: {}, letztes: null };
  for (const e of eintraege) {
    const ia = e.sp.findIndex(s => schluessel(s, namen) === a), ib = e.sp.findIndex(s => schluessel(s, namen) === b);
    if (ia < 0 || ib < 0) continue;
    const pa = e.sp[ia].p || 99, pb = e.sp[ib].p || 99;
    const w = pa < pb ? 'a' : pb < pa ? 'b' : 'gleich';
    r.n++; r[w]++;
    const sp = r.spiele[e.name] = r.spiele[e.name] || { n: 0, a: 0, b: 0, gleich: 0 }; sp.n++; sp[w]++;
    if (!r.letztes || e.datum > r.letztes.e.datum) r.letztes = { e, w };
  }
  return r;
}
/* ---------- Rekorde + Titel (ersetzt die Abzeichen, Josef 22.12.2026) ---------- */
export const TITEL = [
  { id: 'koenig', e: '👑', name: 'Rekordkönig', text: 'hält die meisten Rekorde' },
  { id: 'jaeger', e: '🎯', name: 'Rekordjäger', text: 'hat zuletzt jemandem einen Rekord abgenommen' },
  { id: 'serie', e: '🔥', name: 'Unaufhaltsam', text: 'längste Siegesserie' },
];
const ART = { punkte: 'Punkte', serie: 'Siege in Folge', zuege: 'Züge' };
const SOLO_EINHEIT = { 'alm-segler': 'Tore', merkfolge: 'Runden' };
const ZUSATZ = { serie: ' · Serie', zuege: ' · schnellster Sieg' };
/* rk wie in der Datenbank: <spiel>_<art> bzw. solo_<bestenlisten-id>. spiele = SPIELE aus spiele.js */
export function rekordName(rk, spiele) {
  const i = rk.indexOf('_'), erst = rk.slice(0, i), rest = rk.slice(i + 1), solo = erst === 'solo', id = solo ? rest : erst;
  const s = spiele.filter(x => id === x.id || id.startsWith(x.id + '-')).sort((a, b) => b.id.length - a.id.length)[0];
  if (!s) return null;
  const variante = id === 'brezn-wurm-durch' ? ' · durch die Wand' : '';
  return { id: s.id, name: s.name.replace(/\u00ad/g, ''), zusatz: solo ? variante : ZUSATZ[rest] || '', einheit: solo ? SOLO_EINHEIT[s.id] || 'Punkte' : ART[rest] || '' };
}
export function rekordListe(rek, spiele) {
  return Object.entries(rek || {}).filter(([k, v]) => k !== 'titel' && v && v.uid && sichtbar(v.uid))
    .map(([k, v]) => { const n = rekordName(k, spiele); const id = n && k.slice(k.indexOf('_') + 1); if (!n) return null;
      const lv = k.startsWith('solo_') && Stufen.LEVEL.includes(id) && v.w >= Stufen.BASIS;   // Level + Punkte in einer Zahl
      return Object.assign(n, { key: k, uid: v.uid, wer: spitz(v.uid, v.name || '?'), w: lv ? 'Level ' + Stufen.lv(v.w) : v.w, einheit: lv ? Stufen.punkte(v.w) + ' P.' : n.einheit }) })
    .filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'de') || a.zusatz.localeCompare(b.zusatz, 'de'));
}
/* Platz aus Punkten (mehr = besser, außer mehrBesser=false); Gleichstand = gleicher Platz */
export function plaetzeAusPunkten(pt, mehrBesser = true) {
  return pt.map(v => 1 + pt.filter(w => mehrBesser ? w > v : w < v).length);
}
window.Buch = { app, senden };
