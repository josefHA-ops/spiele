#!/usr/bin/env node
/* Push-Dienst der Spiele-App (Schritt 13, Josef 20.12.) – läuft dauerhaft auf dem NUC (LXC 103, Benutzer claude).
   Start/Überwachung: admin/push-start.sh (cron: @reboot und alle 5 Minuten, startet nur, wenn er nicht schon läuft).
   Der Dienstkonto-Schlüssel liegt NUR auf dem NUC: /home/claude/.config/spiele-firebase/key.json (nie ins Repo).

   Was er tut (kostenlos: Firebase Cloud Messaging, Spark-Tarif):
     1. Einladung an einen Tisch   Realtime DB einladungen/<an>/<von>   → „Steffi lädt dich an den Tisch ein“
     2. „Du bist dran“             Realtime DB wecken/<an>/<von>        → „Du bist dran – Kniffel: Steffi hat gewürfelt …“ (Auftrag wird danach gelöscht)
     4. Leere Tische (1 Stunde nichts passiert) auflösen: tische.js
     3. Ticket: Status/Antwort     Firestore tickets/<nr>               → EINE Meldung „Dein Ticket Nr. 4 ist erledigt ✅“ + Antwort
   Glocke (Auftrag A, 21.12.2026) – Einträge in Realtime DB glocke/<uid>/<id> (Startseite, glocke.js):
     - „Du bist dran“ nur, wenn die Person auf KEINEM Gerät Push an hat; der Eintrag verschwindet nach ihrem Zug
     - Ticket umgesetzt / nicht umgesetzt / Rückfrage (nicht für Admins = Josef)
     - Rekord geknackt (nur Spiele gegen Menschen; Allein-Spiele aus der Bestenliste), erster Lauf still
     - gelesene Einträge älter als 30 Tage werden alle 6 Stunden gelöscht
   Angeben (Plan Y): Rekord-Karte im privaten Chat → Meldung „🏆 Josef gibt an“ an den Empfänger
   Empfänger-Adressen: Firestore users/<uid>/daten/push → tokens { kurz: { tok, ton } } (legt push.js an).
   Ungültige Adressen werden gelöscht. Gleiche Meldung an dieselbe Person höchstens alle 45 s (dran) bzw. einmal (Einladung).
   Test:  PUSH_EMU=1 → Emulator (localhost), schickt nichts an Google, schreibt nur ins Protokoll („TROCKEN …“). */
const { titel } = require('./titel.js');
require('../stufen.js'); const Stufen = globalThis.Stufen;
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
let stand = { tickets: {} };   // + rekorde: { key: {uid, w} }
try { stand = JSON.parse(fs.readFileSync(STAND, 'utf8')) } catch (e) { }
const merke = () => { try { fs.mkdirSync(path.dirname(STAND), { recursive: true }); fs.writeFileSync(STAND, JSON.stringify(stand)) } catch (e) { log('Stand nicht gespeichert', e.message) } };

const zuletzt = new Map();   // Sperre gegen Doppelte: Schlüssel → Zeit
function frei(k, ms) { const t = Date.now(), a = zuletzt.get(k); if (a && t - a < ms) return false; zuletzt.set(k, t); if (zuletzt.size > 2000) zuletzt.clear(); return true }

const pushN = new Map();   // uid → Anzahl Handys mit Push (zuletzt gesehen)
async function senden(uid, m) {
  const ref = db.doc(`users/${uid}/daten/push`), snap = await ref.get();
  const tokens = Object.entries((snap.exists && snap.data().tokens) || {}).filter(([, v]) => v && typeof v.tok === 'string');
  pushN.set(uid, tokens.length);
  if (!tokens.length) { log('kein Handy angemeldet', uid.slice(0, 6), m.tag); return 0 }
  const nachr = tokens.map(([, v]) => ({
    token: v.tok,
    data: { titel: m.titel, text: m.text, tag: m.tag, url: m.url || './', ton: v.ton ? '1' : '0' },
    webpush: { headers: { Urgency: 'high', TTL: String(m.ttl || 3600) } }
  }));
  if (EMU) { log('TROCKEN an', uid.slice(0, 6), tokens.length + ' Handy(s):', m.titel, '–', m.text); return tokens.length }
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
  return tokens.length;
}
const glocke = (uid, id, e) => rt.ref(`glocke/${uid}/${id}`).set({ ...e, t: Date.now() });
/* Bricht Firebase einen Lauscher ab, kommt er nicht von selbst wieder (22.12. passiert) → Dienst beenden, crontab startet ihn binnen 5 Minuten neu */
const tot = wo => e => { log(wo + ' gestoppt – Neustart', e.message); merke(); process.exit(1) };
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
}, 'Einladungen'), tot('Einladungen'));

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
/* 2. „Du bist dran“: Aufträge abarbeiten und löschen. Glocke nur ohne Push (A7); pro Tisch nur beim aktuell Dranen */
const dranBei = new Map();   // Tisch → uid mit Glocken-Eintrag
rt.ref('wecken').on('value', sicher(async s => {
  const alle = s.val() || {};
  for (const [an, von] of Object.entries(alle)) for (const [vonUid, w] of Object.entries(von || {})) {
    await rt.ref(`wecken/${an}/${vonUid}`).remove();
    if (!w || w.art !== 'dran' || Date.now() - (w.t || 0) > 5 * 60 * 1000) continue;
    const tisch = String(w.tisch || '').replace(/[.#$\[\]\/]/g, '_').slice(0, 20);
    if (tisch && dranBei.has(tisch) && dranBei.get(tisch) !== an) { await rt.ref(`glocke/${dranBei.get(tisch)}/dran_${tisch}`).remove(); dranBei.delete(tisch) }
    const sp = String(w.spiel || '').slice(0, 30), zug = String(w.zug || '').slice(0, 20);
    const n = frei(`dran/${an}/${w.tisch}`, 45000) ? await senden(an, { ...dranText(sp, zug), tag: 'dran', url: './', ttl: 900 }) : (pushN.get(an) || 0);
    if (!n && tisch) { await glocke(an, 'dran_' + tisch, { a: 'dran', k: sp ? `Du bist dran bei ${sp}` : 'Du bist dran', l: zug ? `${zug} hat gezogen – die anderen warten auf dich.` : '', z: 'tisch:' + tisch, g: 'dran' }); dranBei.set(tisch, an) }
  }
}, 'Wecken'), tot('Wecken'));

/* 3. Ticket-Antworten: neue oder geänderte Antwort → Meldung an den Ticket-Schreiber */
let ticketsBereit = !!Object.keys(stand.tickets).length;
db.collection('tickets').onSnapshot(sicher(async q => {
  for (const d of q.docs) {
    /* A11: Status und Antwort in EINER Meldung („Ticket Nr. 4 erledigt“ + Antwort) */
    const t = d.data(), a = typeof t.antwort === 'string' ? t.antwort.trim() : '', st = t.status || 'neu', key = st + '|' + a, alt = stand.tickets[d.id];
    if (alt === key) continue;
    if (alt === a && alt !== undefined) { stand.tickets[d.id] = key; continue }   // alter Merk-Stand (nur Antwort): nichts nachschicken
    stand.tickets[d.id] = key;
    /* Josef 25.12.: nur Rückfrage oder Ergebnis melden, nie einen Zwischenstand („in Arbeit“). „erledigt“ erst setzen, wenn es live ist. */
    if (!['rueckfrage', 'erledigt', 'abgelehnt'].includes(st)) continue;
    const nr = t.nr || d.id, titel = st === 'erledigt' ? `Ticket Nr. ${nr} ist erledigt ✅` : st === 'abgelehnt' ? `Ticket Nr. ${nr}: wird nicht umgesetzt` : `Rückfrage zu Ticket Nr. ${nr} ❓`;
    const GL = { erledigt: 'umgesetzt ✅', abgelehnt: 'nicht umgesetzt', rueckfrage: 'Rückfrage ❓' };
    if (ticketsBereit && t.uid && GL[st] && !(await istAdmin(t.uid))) {
      const kurz = String(t.text || '').split('\n')[0].replace(/\s+/g, ' ').trim(), titelT = kurz.length > 40 ? kurz.slice(0, 38) + '…' : kurz;
      await glocke(t.uid, 'ticket_' + nr, { a: 'ticket', k: `Dein Ticket „${titelT}“: ${GL[st]}`, l: a || (st === 'rueckfrage' ? 'Josef hat eine Frage – schau unter „Meine Tickets“.' : ''), z: 'ticket:' + nr, g: 'ticket' }).catch(e => log('Glocke Ticket', e.message));
    }
    if (ticketsBereit && t.uid) await senden(t.uid, { titel, text: (a || 'Schau unter Mein Bereich → Fehler melden / Idee → Meine Tickets.').slice(0, 120), tag: 'ticket-' + d.id, url: './', ttl: 7 * 24 * 3600 });
  }
  ticketsBereit = true; merke();
}, 'Tickets'), tot('Tickets'));

async function istAdmin(uid) { try { return (await rt.ref('admins/' + uid).get()).exists() } catch (e) { return false } }

/* 4. Rekorde (Glocke, Josef 21.12.): bester Wert je Spiel; wird ein Platz in den Top 3 verloren → Glocke bei dem, der abrutscht.
   Allein-Spiele: Bestenliste (punkte). Kniffel: höchste Punktzahl. Karten: längste Siegesserie.
   Brettspiele: längste Siegesserie UND schnellster Sieg (wenigste Züge, x.zuege). Nur Spielebuch-Einträge aus der App (nur Menschen). */
const SPIELE = (() => { try { const t = fs.readFileSync(path.join(__dirname, '..', 'spiele.js'), 'utf8'); return [...t.matchAll(/id: "([^"]+)", datei: "([^"]+)"[^}]*?name: "([^"]+)"/g)].map(m => ({ id: m[1], datei: m[2], name: m[3] })) } catch (e) { return [] } })();
const spielVon = id => SPIELE.filter(s => id === s.id || id.startsWith(s.id + '-')).sort((a, b) => b.id.length - a.id.length)[0];
const KARTEN = ['watten', 'kritisch', 'neunerln', 'stiche'], BRETT = ['vier-gewinnt', 'muehle', 'drei-in-reih', 'schiffe'];
let best = [], buch = [], rekTimer = null;
function rekordeRechnen() {
  const R = {};   // key → {klein, nutzer: Map uid → {uid, name, w}}
  const nimm = (key, uid, name, w, klein) => {
    if (!uid || typeof w !== 'number') return;
    const k = R[key] ||= { klein: !!klein, nutzer: new Map() }, a = k.nutzer.get(uid);
    if (!a || (klein ? w < a.w : w > a.w)) { k.nutzer.delete(uid); k.nutzer.set(uid, { uid, name, w }) }   // neu hinten: Reihenfolge = wer den Wert zuerst hatte
  };
  for (const b of [...best].sort((x, y) => Stufen.seit(x) - Stufen.seit(y))) if (b && b.uid && !('stufe' in b)) nimm('solo|' + b.spiel, b.uid, b.name, Stufen.LEVEL.includes(b.spiel) ? Stufen.zahl(b) : b.punkte);
  const L = buch.filter(e => e && Array.isArray(e.sp)).sort((a, b) => a.datum - b.datum);
  const serie = {};
  for (const e of L) {
    const sieg = new Set((e.s || []).map(i => e.sp[i] && e.sp[i].u).filter(Boolean));
    for (const p of e.sp) {
      if (!p || !p.u) continue;
      if (e.spiel === 'kniffel') nimm('kniffel|punkte', p.u, p.n, p.pt);
      if (KARTEN.includes(e.spiel) || BRETT.includes(e.spiel)) {
        const k = e.spiel + '|' + p.u; serie[k] = sieg.has(p.u) ? (serie[k] || 0) + 1 : 0;
        nimm(e.spiel + '|serie', p.u, p.n, serie[k]);
      }
      if (BRETT.includes(e.spiel) && sieg.has(p.u) && e.x && typeof e.x.zuege === 'number' && e.x.zuege > 0) nimm(e.spiel + '|zuege', p.u, p.n, e.x.zuege, true);
    }
  }
  for (const k of Object.values(R)) k.top = [...k.nutzer.values()].filter(x => k.klein || x.w > 0).sort((x, y) => k.klein ? x.w - y.w : y.w - x.w).slice(0, 3);   // Gleichstand: wer zuerst war, bleibt vorn
  return R;
}
/* Die drei Titel im Spielebuch → rekorde/titel (Regeln dazu in titel.js). Nur Accounts mit Google-Anmeldung, wie in den Ranglisten. */
async function titelPruefen(R) {
  try {
    const m = (await rt.ref('members').get()).val() || {};
    const t = titel(R, stand.rekorde, stand.titel, uid => !!(m[uid] && m[uid].g));
    const sauber = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, { ...v, name: String(v.name || '').slice(0, 30) }]));
    if (JSON.stringify(sauber) !== JSON.stringify(stand.titel || {})) log('Titel', Object.entries(sauber).map(([k, v]) => k + ':' + v.uid.slice(0, 6)).join(' '));
    /* Josef 22.12.: wem ein Titel abgenommen wird, der bekommt eine Glocken-Meldung (nicht beim ersten Lauf) */
    for (const [k, v] of Object.entries(sauber)) {
      const alt = stand.titel && stand.titel[k]; if (!alt || alt.uid === v.uid) continue;
      const n = String(v.name || 'Jemand').slice(0, 20), t = TITELNAME[k];
      await glocke(alt.uid, 'titel_' + k, { a: 'info', k: `${n} hat dir den Titel „${t}“ abgenommen`, l: `${n} ist jetzt ${t}. Hol ihn dir zurück! Alle Titel stehen im Spielebuch.`, z: '', g: 'titel:' + k });
    }
    stand.titel = sauber;
    await rt.ref('rekorde/titel').set(sauber);
  } catch (e) { log('Titel', e.message) }
}
const TITELNAME = { koenig: 'Rekordkönig', jaeger: 'Rekordjäger', serie: 'Unaufhaltsam' };
const WAS = { punkte: ['', 'Punkte'], serie: [' (Siegesserie)', 'Siege in Folge'], zuege: [' (schnellster Sieg)', 'Züge'] };
/* Top 3 je Rekord (Josef 21.12.): wer durch einen neuen Wert einen Platz verliert, bekommt eine Glocken-Meldung. Alter Stand ohne Liste = nur Platz 1. */
async function rekordePruefen() {
  const R = rekordeRechnen(), erst = !stand.rekorde; stand.rekorde ||= {};
  for (const [key, v] of Object.entries(stand.rekorde)) if (key.startsWith('solo|') && Stufen.veraltet(key.slice(5), v.w)) delete stand.rekorde[key];   // Umstellung auf Level: still neu anlegen
  await titelPruefen(R);   // VOR dem Überschreiben von stand.rekorde: braucht die bisherigen Halter
  for (const [key, k] of Object.entries(R)) {
    const top = k.top, r = top[0]; if (!r || (r.w <= 0 && !k.klein)) continue;
    const alt = stand.rekorde[key], [sp, art] = key.split('|');
    const alteListe = alt ? (alt.liste || [{ uid: alt.uid, w: alt.w }]) : [];
    stand.rekorde[key] = { uid: r.uid, w: r.w, liste: top.map(x => ({ uid: x.uid, w: x.w })) };
    const rk = key.replace(/[.#$\[\]\/|]/g, '_');
    if (!alt || alt.uid !== r.uid || alt.w !== r.w) await rt.ref('rekorde/' + rk).set({ uid: r.uid, name: String(r.name || '').slice(0, 30), w: r.w, t: Date.now() }).catch(() => { });
    if (erst || !alt) continue;
    const s = spielVon(sp === 'solo' ? art : sp); if (!s) continue;
    const [zus, einh] = sp === 'solo' ? ['', 'Punkte'] : WAS[art];
    const wer = top.find(x => { const o = alteListe.find(y => y.uid === x.uid); return !o || o.w !== x.w });   // wessen Wert ist neu → der Überholer
    if (!wer) continue;
    for (let i = 0; i < alteListe.length; i++) {
      const o = alteListe[i]; if (o.uid === wer.uid) continue;
      const neuI = top.findIndex(x => x.uid === o.uid), pos = neuI < 0 ? 3 : neuI;
      if (pos <= i || !(k.klein ? wer.w < o.w : wer.w > o.w)) continue;   // Platz gehalten oder verbessert, Gleichstand knackt nichts
      const z = w => sp === 'solo' && Stufen.LEVEL.includes(art) ? Stufen.text(w) : w, ez = sp === 'solo' && Stufen.LEVEL.includes(art) ? '' : ' ' + einh;
      const n = String(wer.name || 'Jemand').slice(0, 20), platz = pos > 2 ? 'Du bist nicht mehr in den Top 3.' : `Du bist jetzt auf Platz ${pos + 1}.`;
      await glocke(o.uid, `rekord_${rk}`, { a: 'rekord', k: `${n} hat deinen Rekord in ${s.name}${zus} geknackt: ${z(o.w)} → ${z(wer.w)}`, l: `Dein Rekord: ${z(o.w)}${ez}. Jetzt: ${z(wer.w)}${ez} von ${n}. ${platz} Holst du ihn dir zurück?`, z: 'spiel:' + s.datei, g: 'rekord:' + wer.uid, vn: n });
      log('Rekord geknackt', key, o.uid.slice(0, 6), o.w, '→', wer.w, 'Platz', pos + 1);
    }
  }
  merke();
}
const rekordeBald = () => { clearTimeout(rekTimer); rekTimer = setTimeout(sicher(rekordePruefen, 'Rekorde'), EMU ? 500 : 5000) };
let bestDa = false, buchDa = false;
db.collection('bestenliste').onSnapshot(q => { best = q.docs.map(d => d.data()); bestDa = true; if (buchDa) rekordeBald() }, tot('Bestenliste'));
db.collection('buch').where('quelle', '==', 'app').onSnapshot(q => { buch = q.docs.map(d => d.data()); buchDa = true; if (bestDa) rekordeBald() }, tot('Spielebuch'));

/* 5. Aufräumen: gelesene Glocken-Einträge älter als 30 Tage löschen (alle 6 Stunden) */
async function aufraeumen() {
  const alle = (await rt.ref('glocke').get()).val() || {}, grenze = Date.now() - 30 * 864e5, weg = {};
  for (const [u, L] of Object.entries(alle)) for (const [id, x] of Object.entries(L || {})) if (x && x.r && (x.t || 0) < grenze && x.r < grenze) weg[`${u}/${id}`] = null;
  if (Object.keys(weg).length) { await rt.ref('glocke').update(weg); log('Glocke aufgeräumt', Object.keys(weg).length) }
}
setTimeout(sicher(aufraeumen, 'Aufräumen'), 60000); setInterval(sicher(aufraeumen, 'Aufräumen'), 6 * 3600 * 1000);

/* 6. Angeben (Plan Y, 21.12.): Rekord-Karte im privaten Chat → Meldung aufs Handy des Empfängers (nur wenn er Push an hat).
   Erkennung über die Chat-Übersicht chats/<an>/<von> = { n, t, x: „🏆 …“, neu: true } (schreibt angeben.js). Nur Neues seit dem Start. */
const angebenAb = Date.now();
const angebenPruefen = sicher(async s => {
  const an = s.key, v = s.val() || {};
  for (const [von, c] of Object.entries(v)) {
    if (!c || c.neu !== true || typeof c.x !== 'string' || !c.x.startsWith('🏆') || typeof c.t !== 'number' || c.t < angebenAb) continue;
    if (!frei(`angeben|${an}|${von}|${c.t}`, 864e5)) continue;
    await senden(an, { titel: `🏆 ${String(c.n || 'Jemand').slice(0, 20)} gibt an`, text: c.x.replace(/^🏆\s*/, '').slice(0, 100), tag: 'angeben-' + von, url: './' });
    log('Angeben', von.slice(0, 6), '→', an.slice(0, 6));
  }
}, 'Angeben');
rt.ref('chats').on('child_added', angebenPruefen, tot('Chats')); rt.ref('chats').on('child_changed', angebenPruefen, tot('Chats'));

/* 7. Tische ohne Bewegung nach 1 Stunde auflösen (Josef 22.12.) */
require('./tische.js')({ rt, stand, merke, log, sicher, tot });

/* 8. Kreise: wer sieht wen (Josef 24.12.) */
require('./kreise.js')({ rt, db, log, sicher, tot });

/* 9. Kauderwelsch-Vorrat (Josef 28.12.2026): Kennt jemand 80 % einer Liste (egal welcher Modus), bekommen die Admins einmal Bescheid. */
async function satzVorrat() {
  const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'kauderwelsch/saetze.js'), 'utf8'))(w);
  const listen = [['familie', 'Familie, schwer'], ['fsk18', 'FSK 18, schwer'], ['leicht_familie', 'Familie, leicht'], ['leicht_fsk18', 'FSK 18, leicht']].map(([k, name]) => ({ k, name, ids: w.KAUDERWELSCH[k].split('\n').filter(Boolean).map(z => z.split('|')[0]) }));
  const max = {}; for (const u of await db.collection('users').listDocuments()) {
    const d = (await u.collection('daten').doc('einstellungen').get()).data(), roh = d && d.d && d.d['kauderwelsch-gesehen2']; if (!roh) continue;
    let g = {}; try { g = JSON.parse(roh) || {} } catch (e) { continue }
    for (const l of listen) max[l.k] = Math.max(max[l.k] || 0, l.ids.filter(i => g[i]).length);
  }
  stand.saetze ||= {};
  for (const l of listen) {
    const n = max[l.k] || 0, key = l.k + ':' + l.ids.length; if (n < l.ids.length * .8 || stand.saetze[key]) continue;
    for (const uid of Object.keys((await rt.ref('admins').get()).val() || {})) await senden(uid, { titel: 'Kauderwelsch: neue Sätze nötig', text: `${l.name}: Jemand kennt schon ${n} von ${l.ids.length} Sätzen.`, tag: 'kw-vorrat', url: './', ttl: 7 * 24 * 3600 });
    stand.saetze[key] = Date.now(); merke(); log('Kauderwelsch-Vorrat', l.k, n + '/' + l.ids.length);
  }
}
setTimeout(sicher(satzVorrat, 'Kauderwelsch-Vorrat'), EMU ? 3000 : 90000); setInterval(sicher(satzVorrat, 'Kauderwelsch-Vorrat'), 24 * 3600 * 1000);

log('Push-Dienst läuft' + (EMU ? ' (Emulator, trocken)' : ''));
process.on('SIGTERM', () => { merke(); process.exit(0) });
