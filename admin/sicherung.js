#!/usr/bin/env node
/* Nächtliche Sicherung der Online-Daten (Josef 22.12.2026): Accounts, Firestore und Realtime Database
   in eine Datei /home/claude/sicherung-spiele/JJJJ-MM-TT.json.gz (nur für den Benutzer claude lesbar, 30 Tage).
   Die Dateien enthalten persönliche Daten – nie ins Repo, nie weitergeben.
     admin/sicherung.sh              sichern (läuft jede Nacht per crontab)
     admin/sicherung.sh zurueck DATEI [--wirklich]   Firestore + Realtime Database zurückschreiben
   Ohne --wirklich geht Zurückschreiben nur in den Emulator. Accounts (Anmeldungen) werden nur gesichert, nicht automatisch zurückgespielt. */
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getDatabase } = require('firebase-admin/database');
const KEY = '/home/claude/.config/spiele-firebase/key.json', ORT = process.env.SICHERUNG_ORT || '/home/claude/sicherung-spiele';
const DBURL = 'https://jhs-spiele-default-rtdb.europe-west1.firebasedatabase.app';
const emu = !!process.env.FIRESTORE_EMULATOR_HOST;
initializeApp(emu ? { projectId: process.env.GCLOUD_PROJECT || 'jhs-spiele', databaseURL: DBURL } : { credential: cert(require(KEY)), databaseURL: DBURL });
const db = getFirestore(), rt = getDatabase();
const pack = v => v instanceof Timestamp ? { __zeit: [v.seconds, v.nanoseconds] } : Array.isArray(v) ? v.map(pack)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)])) : v;
const auspacken = v => Array.isArray(v) ? v.map(auspacken) : v && typeof v === 'object'
  ? (v.__zeit ? new Timestamp(...v.__zeit) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, auspacken(x)]))) : v;

async function sammeln(col, docs) {
  for (const ref of await col.listDocuments()) {
    const d = await ref.get(); if (d.exists) docs[ref.path] = pack(d.data());
    for (const unter of await ref.listCollections()) await sammeln(unter, docs);
  }
}
async function sichern() {
  const konten = []; let seite;
  do { const r = await getAuth().listUsers(1000, seite); konten.push(...r.users.map(u => u.toJSON())); seite = r.pageToken } while (seite);
  const firestore = {}; for (const c of await db.listCollections()) await sammeln(c, firestore);
  const echtzeit = (await rt.ref().get()).val() || {};
  fs.mkdirSync(ORT, { recursive: true, mode: 0o700 });
  const datei = path.join(ORT, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }) + '.json.gz');
  fs.writeFileSync(datei + '.neu', zlib.gzipSync(JSON.stringify({ zeit: new Date().toISOString(), konten, firestore, echtzeit })), { mode: 0o600 });
  fs.renameSync(datei + '.neu', datei);
  fs.readdirSync(ORT).filter(f => /^\d{4}-\d\d-\d\d\.json\.gz$/.test(f)).sort().slice(0, -30).forEach(f => fs.unlinkSync(path.join(ORT, f)));
  console.log(`${new Date().toISOString()} OK ${path.basename(datei)}: ${konten.length} Accounts, ${Object.keys(firestore).length} Einträge, Echtzeit: ${Object.keys(echtzeit).join(' ')}`);
}
async function zurueck(datei, wirklich) {
  if (!emu && !wirklich) throw new Error('Zurückschreiben in die echten Daten nur mit --wirklich');
  const s = JSON.parse(zlib.gunzipSync(fs.readFileSync(datei)));
  for (const [p, x] of Object.entries(s.firestore)) await db.doc(p).set(auspacken(x));
  if (Object.keys(s.echtzeit).length) await rt.ref().update(s.echtzeit);
  console.log(`Zurückgeschrieben: ${Object.keys(s.firestore).length} Einträge und die Echtzeit-Daten`);
}
const [befehl, datei, flag] = process.argv.slice(2);
(befehl === 'zurueck' ? zurueck(datei, flag === '--wirklich') : sichern())
  .then(() => process.exit(0), e => { console.error(new Date().toISOString(), 'FEHLER', e.message); process.exit(1) });
