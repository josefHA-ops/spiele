#!/usr/bin/env node
/* Push-Dienst der Spiele-App (Schritt 13, Josef 20.12.) – läuft dauerhaft auf dem NUC (LXC 103, Benutzer claude).
   Start/Überwachung: admin/push-start.sh (cron: @reboot und alle 5 Minuten, startet nur, wenn er nicht schon läuft).
   Der Dienstkonto-Schlüssel liegt NUR auf dem NUC: /home/claude/.config/spiele-firebase/key.json (nie ins Repo).

   Was er tut (kostenlos: Firebase Cloud Messaging, Spark-Tarif):
     1. Einladung an einen Tisch   Realtime DB einladungen/<an>/<von>   → „Steffi lädt dich an den Tisch ein“
     2. „Du bist dran“             Realtime DB wecken/<an>/<von>        → „Du bist dran bei Watten“ (Auftrag wird danach gelöscht)
     3. Antwort auf ein Ticket     Firestore tickets/<nr> (antwort neu) → „Antwort auf dein Ticket Nr. 4“
   Empfänger-Adressen: Firestore users/<uid>/daten/push → tokens { kurz: { tok, ton } } (legt push.js an).
   Ungültige Adressen werden gelöscht. Gleiche Meldung an dieselbe Person höchstens alle 45 s (dran) bzw. einmal (Einladung).
   Test:  PUSH_EMU=1 → Emulator (localhost), schickt nichts an Google, schreibt nur ins Protokoll („TROCKEN …“). */
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getDatabase } = require('firebase-admin/database');
const { getMessaging } = require('firebase-admin/messaging');
const fs = require('fs'), path = require('path');

const KEY = process.env.GOOGLE_APPLICATION_CREDENTIALS || '/home/claude/.config/spiele-firebase/key.json';
const EMU = !!process.env.PUSH_EMU;
const DBURL = EMU ? 'http://localhost:9000?ns=jhs-spiele-default-rtdb' : 'https://jhs-spiele-default-rtdb.europe-west1.firebasedatabase.app';
const STAND = process.env.PUSH_STAND || '/home/claude/.config/spiele-push/stand.json';
if (EMU) { process.env.FIRESTORE_EMULATOR_HOST ||= 'localhost:8080'; process.env.FIREBASE_DATABASE_EMULATOR_HOST ||= 'localhost:9000'; initializeApp({ projectId: 'jhs-spiele', databaseURL: DBURL }) }
else initializeApp({ credential: cert(require(KEY)), databaseURL: DBURL });
const db = getFirestore(), rt = getDatabase();
const log = (...a) => console.log(new Date().toISOString().slice(0, 19).replace('T', ' '), ...a);

/* gemerkter Stand (welche Ticket-Antworten schon gemeldet), damit ein Neustart nichts doppelt schickt */
let stand = { tickets: {} };
try { stand = JSON.parse(fs.readFileSync(STAND, 'utf8')) } catch (e) { }
const merke = () => { try { fs.mkdirSync(path.dirname(STAND), { recursive: true }); fs.writeFileSync(STAND, JSON.stringify(stand)) } catch (e) { log('Stand nicht gespeichert', e.message) } };

const zuletzt = new Map();   // Sperre gegen Doppelte: Schlüssel → Zeit
function frei(k, ms) { const t = Date.now(), a = zuletzt.get(k); if (a && t - a < ms) return false; zuletzt.set(k, t); if (zuletzt.size > 2000) zuletzt.clear(); return true }

async function senden(uid, m) {
  const ref = db.doc(`users/${uid}/daten/push`), snap = await ref.get();
  const tokens = Object.entries((snap.exists && snap.data().tokens) || {}).filter(([, v]) => v && typeof v.tok === 'string');
  if (!tokens.length) return log('kein Handy angemeldet', uid.slice(0, 6), m.tag);
  const nachr = tokens.map(([, v]) => ({
    token: v.tok,
    data: { titel: m.titel, text: m.text, tag: m.tag, url: m.url || './', ton: v.ton ? '1' : '0' },
    webpush: { headers: { Urgency: 'high', TTL: String(m.ttl || 3600) } }
  }));
  if (EMU) return log('TROCKEN an', uid.slice(0, 6), tokens.length + ' Handy(s):', m.titel, '–', m.text);
  const r = await getMessaging().sendEach(nachr);
  const weg = {};
  r.responses.forEach((x, i) => {
    if (x.success) return;
    const c = x.error && x.error.code;
    log('Fehler', uid.slice(0, 6), c);
    if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(c || '')) weg[tokens[i][0]] = FieldValue.delete();
  });
  if (Object.keys(weg).length) await ref.set({ tokens: weg }, { merge: true }).catch(() => { });
  log('gesendet an', uid.slice(0, 6), `${r.successCount}/${tokens.length}`, m.tag);
}
const sicher = (f, wo) => (...a) => Promise.resolve().then(() => f(...a)).catch(e => log('Fehler', wo, e.message));

/* 1. Einladungen: nur neue (nach dem Start) melden */
const gesehen = new Set(); let einlBereit = false;
rt.ref('einladungen').on('value', sicher(async s => {
  const alle = s.val() || {};
  for (const [an, von] of Object.entries(alle)) for (const [vonUid, e] of Object.entries(von || {})) {
    const k = `${an}/${vonUid}/${e && e.t}`; if (gesehen.has(k)) continue; gesehen.add(k);
    if (!einlBereit || !e || !e.tisch) continue;
    if (Date.now() - (e.t || 0) > 10 * 60 * 1000) continue;
    await senden(an, { titel: 'Einladung zum Spielen', text: `${String(e.von || 'Jemand').slice(0, 20)} lädt dich an den Tisch ein.`, tag: 'einladung', url: './', ttl: 600 });
  }
  einlBereit = true;
}, 'Einladungen'), e => log('Einladungen gestoppt', e.message));

/* 2. „Du bist dran“: Aufträge abarbeiten und löschen */
rt.ref('wecken').on('value', sicher(async s => {
  const alle = s.val() || {};
  for (const [an, von] of Object.entries(alle)) for (const [vonUid, w] of Object.entries(von || {})) {
    await rt.ref(`wecken/${an}/${vonUid}`).remove();
    if (!w || w.art !== 'dran' || Date.now() - (w.t || 0) > 5 * 60 * 1000) continue;
    if (!frei(`dran/${an}/${w.tisch}`, 45000)) continue;
    await senden(an, { titel: 'Du bist dran!', text: w.spiel ? `${String(w.spiel).slice(0, 30)}: die anderen warten auf dich.` : 'Die anderen am Tisch warten auf dich.', tag: 'dran', url: './', ttl: 900 });
  }
}, 'Wecken'), e => log('Wecken gestoppt', e.message));

/* 3. Ticket-Antworten: neue oder geänderte Antwort → Meldung an den Ticket-Schreiber */
let ticketsBereit = !!Object.keys(stand.tickets).length;
db.collection('tickets').onSnapshot(sicher(async q => {
  for (const d of q.docs) {
    const t = d.data(), a = typeof t.antwort === 'string' ? t.antwort.trim() : '';
    if (!a || stand.tickets[d.id] === a) continue;
    stand.tickets[d.id] = a;
    if (ticketsBereit && t.uid) await senden(t.uid, { titel: `Antwort auf dein Ticket Nr. ${t.nr || d.id}`, text: a.slice(0, 120), tag: 'ticket-' + d.id, url: './', ttl: 7 * 24 * 3600 });
  }
  ticketsBereit = true; merke();
}, 'Tickets'), e => log('Tickets gestoppt', e.message));

log('Push-Dienst läuft' + (EMU ? ' (Emulator, trocken)' : ''));
process.on('SIGTERM', () => { merke(); process.exit(0) });
