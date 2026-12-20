#!/usr/bin/env node
/* Push-Dienst der Spiele-App (Schritt 13, Josef 20.12.) – läuft dauerhaft auf dem NUC (LXC 103, Benutzer claude).
   Start/Überwachung: admin/push-start.sh (cron: @reboot und alle 5 Minuten, startet nur, wenn er nicht schon läuft).
   Der Dienstkonto-Schlüssel liegt NUR auf dem NUC: /home/claude/.config/spiele-firebase/key.json (nie ins Repo).

   Was er tut (kostenlos: Firebase Cloud Messaging, Spark-Tarif):
     1. Einladung an einen Tisch   Realtime DB einladungen/<an>/<von>   → „Steffi lädt dich an den Tisch ein“
     2. „Du bist dran“             Realtime DB wecken/<an>/<von>        → „Du bist dran – Kniffel: Steffi hat gewürfelt …“ (Auftrag wird danach gelöscht)
     3. Ticket: Status/Antwort     Firestore tickets/<nr>               → EINE Meldung „Dein Ticket Nr. 4 ist erledigt ✅“ + Antwort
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
    await senden(an, { titel: `Einladung von ${String(e.von || 'jemandem').slice(0, 20)} 🎲`, text: `${String(e.von || 'Jemand').slice(0, 20)} lädt dich an den Tisch ein – spielst du mit?`, tag: 'einladung', url: './', ttl: 600 });
  }
  einlBereit = true;
}, 'Einladungen'), e => log('Einladungen gestoppt', e.message));

/* A11 (20.12., Texte nach Gemini Aufgabe 11, mit Namen dessen, der gerade gezogen hat): Spielname = Seitentitel */
const DRAN = [
  [/Kniffel/, 'Deine Würfel warten! 🎲', n => `${n} hat gewürfelt – schüttel den Becher!`],
  [/Vier gewinnt/, 'Vier gewinnt: Du bist dran!', n => `${n} hat gesetzt – wirf deinen nächsten Stein ein.`],
  [/Mühle/, 'Mühle: Dein Zug!', n => `${n} hat gezogen – schnapp dir die nächste Mühle.`],
  [/Schiffe/, 'Schiffe versenken: Feuer frei!', n => `${n} hat geschossen – wähle dein nächstes Zielfeld.`],
  [/Stiche/, 'Stiche: Du bist am Zug! 🃏', n => `${n} ist fertig – jetzt kommt deine Ansage oder Karte.`],
  [/Böhmisch/, 'Böhmisch Watten: Du bist dran!', n => `${n} hat gespielt – leg deine Karte auf den Tisch.`],
  [/Kritisch/, 'Kritisch Watten: Auf geht’s!', n => `${n} hat gespielt – dein Team wartet auf dich!`],
  [/Neunerln/, 'Neunerln: Karte legen! 🃏', n => `${n} ist fertig – leg ab oder zieh vom Stapel.`],
  [/Drei in Reih/, 'Drei in Reih: Dein Zug!', n => `${n} hat gesetzt – mach deine Dreierreihe voll.`],
];
function dranText(sp, zug) {
  const d = DRAN.find(([re]) => re.test(sp));
  const titel = d ? d[1] : sp ? `Du bist dran bei ${sp}!` : 'Du bist dran!';
  const text = zug ? (d ? d[2](zug) : `${zug} hat gezogen – jetzt bist du wieder an der Reihe.`) : 'Die anderen am Tisch warten auf dich.';
  return { titel, text };
}
/* 2. „Du bist dran“: Aufträge abarbeiten und löschen */
rt.ref('wecken').on('value', sicher(async s => {
  const alle = s.val() || {};
  for (const [an, von] of Object.entries(alle)) for (const [vonUid, w] of Object.entries(von || {})) {
    await rt.ref(`wecken/${an}/${vonUid}`).remove();
    if (!w || w.art !== 'dran' || Date.now() - (w.t || 0) > 5 * 60 * 1000) continue;
    if (!frei(`dran/${an}/${w.tisch}`, 45000)) continue;
    const sp = String(w.spiel || '').slice(0, 30), zug = String(w.zug || '').slice(0, 20);
    await senden(an, { ...dranText(sp, zug), tag: 'dran', url: './', ttl: 900 });
  }
}, 'Wecken'), e => log('Wecken gestoppt', e.message));

/* 3. Ticket-Antworten: neue oder geänderte Antwort → Meldung an den Ticket-Schreiber */
let ticketsBereit = !!Object.keys(stand.tickets).length;
db.collection('tickets').onSnapshot(sicher(async q => {
  for (const d of q.docs) {
    /* A11: Status und Antwort in EINER Meldung („Ticket Nr. 4 erledigt“ + Antwort) */
    const t = d.data(), a = typeof t.antwort === 'string' ? t.antwort.trim() : '', st = t.status || 'neu', key = st + '|' + a, alt = stand.tickets[d.id];
    if (alt === key) continue;
    if (alt === a && alt !== undefined) { stand.tickets[d.id] = key; continue }   // alter Merk-Stand (nur Antwort): nichts nachschicken
    stand.tickets[d.id] = key;
    if (!a && st === 'neu') continue;
    const nr = t.nr || d.id, titel = st === 'erledigt' ? `Ticket Nr. ${nr} ist erledigt ✅` : st === 'arbeit' ? `Ticket Nr. ${nr}: Josef arbeitet daran 🔧` : st === 'abgelehnt' ? `Ticket Nr. ${nr}: wird nicht umgesetzt` : `Antwort zu Ticket Nr. ${nr} 💬`;
    if (ticketsBereit && t.uid) await senden(t.uid, { titel, text: (a || 'Schau unter Mein Bereich → Fehler melden / Idee → Meine Tickets.').slice(0, 120), tag: 'ticket-' + d.id, url: './', ttl: 7 * 24 * 3600 });
  }
  ticketsBereit = true; merke();
}, 'Tickets'), e => log('Tickets gestoppt', e.message));

log('Push-Dienst läuft' + (EMU ? ' (Emulator, trocken)' : ''));
process.on('SIGTERM', () => { merke(); process.exit(0) });
