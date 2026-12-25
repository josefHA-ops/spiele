#!/usr/bin/env node
/* Admin-Skript der Spiele-App (nur auf dem NUC, nur Josef bzw. Claude auf Zuruf).
   Der Dienstkonto-Schlüssel liegt NUR auf dem NUC: /home/claude/.config/spiele-firebase/key.json
   (niemals ins Repo – das Repo ist öffentlich).

   Aufruf:  admin/spiele-admin <befehl> ...
     liste                               alle Accounts anzeigen
     anlegen "Voller Name" [--admin]   Account mit Namen + Startcode, gibt Einladungslink aus
     google  adresse@gmail.com         Google-Adresse freischalten, gibt Einladungslink aus
     link    "Name"                      neuen Einladungslink (Name + neuer Code, siehe reset)
     reset   "Name"                      „Passwort zurücksetzen“: Name + neuer Code geht wieder.
                                         Accounts ohne eigenes Passwort (alle außer Admins): Google-Verbindung wird gelöst,
                                         beim nächsten Anmelden kommt wieder die Frage „Mit Google verbinden“.
                                         Admins: Zufallscode, beim nächsten Anmelden neu wählen.
     sperren "Name" | entsperren "Name"
     loeschen "Name"
     name    "Name" "Neuer Anzeigename"
     admin   "Name"                      Admin-Recht geben (nur für Josef gedacht)
     abgleich                            Online-Liste/Tisch-Rechte neu aus den Accounts aufbauen (läuft nach jedem Befehl automatisch)
   Tickets (Plan K – ändern NUR nach Josefs ausdrücklichem OK je Ticket):
     tickets [alle]                      offene Tickets (neu / in Arbeit) bzw. alle anzeigen
     ticket  <Nr>                        ein Ticket ausführlich (Text, Gerät, Version, Seite)
     ticket-setzen <Nr> <neu|arbeit|rueckfrage|erledigt|abgelehnt> ["Antwort an den Ersteller"]
   "Name" darf der Anmeldename, der Anzeigename oder die Google-Adresse sein. */
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getDatabase } = require('firebase-admin/database');
const crypto = require('crypto');

const KEY = process.env.SPIELE_KEY || '/home/claude/.config/spiele-firebase/key.json';
const SITE = process.env.SPIELE_URL || 'https://josefha-ops.github.io/spiele/';
const DOMAIN = 'spiele.invalid', START = '1234', PW = p => 'Sp-' + p, DAYS = 7;

const DBURL = 'https://jhs-spiele-default-rtdb.europe-west1.firebasedatabase.app';
if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-spiele', databaseURL: DBURL });
else initializeApp({ credential: cert(require(KEY)), databaseURL: DBURL });
const auth = getAuth(), db = getFirestore(), rt = getDatabase();
const mailKey = m => String(m || '').toLowerCase().replace(/\./g, ',');

/* Realtime Database (Tisch, online, Einladungen) aus den Accounts abgleichen:
   members = wer einen Tisch eröffnen / online gesehen werden darf, admins = Josef, allowMail = freigeschaltete Google-Adressen */
async function abgleich() {
  const users = await db.collection('users').get(), allow = await db.collection('allow').get();
  const members = {}, admins = {}, allowMail = {}, locked = new Set();
  const alt = (await rt.ref('members').get()).val() || {};   // Bild (av) behalten, das setzt die Person selbst
  for (const d of users.docs) {
    const x = d.data();
    if (x.status !== 'active') { if (x.email) locked.add(x.email); continue }
    let g = x.admin === true;   // Ticket 9: g = mit Google angemeldet → für andere sichtbar
    if (!g) try { g = (await auth.getUser(d.id)).providerData.some(p => p.providerId === 'google.com') } catch (e) { }
    members[d.id] = { name: (x.display || x.fullName || (x.email || '').split('@')[0] || 'Spieler').slice(0, 20), ...(g ? { g: true } : {}), ...(alt[d.id] && alt[d.id].av ? { av: alt[d.id].av } : {}) };
    if (x.admin === true) admins[d.id] = true;
  }
  for (const d of allow.docs) if (!locked.has(d.id)) allowMail[mailKey(d.id)] = true;
  await rt.ref().update({ members, admins, allowMail });
  for (const uid of Object.keys((await rt.ref('online').get()).val() || {})) if (!members[uid]) await rt.ref('online/' + uid).remove();
  return Object.keys(members).length;
}

function nameKey(n) {
  return String(n).trim().toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
}
const mailOf = n => nameKey(n) + '@' + DOMAIN;
/* Startcode je Account (22.12.: nicht mehr 1234 – der Code der App ist öffentlich). Im Emulator fest, für die Tests. */
const startCode = () => process.env.FIRESTORE_EMULATOR_HOST ? START : code().slice(0, 6);
function code() { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from(crypto.randomBytes(14), x => A[x % A.length]).join('') }
const ts = () => FieldValue.serverTimestamp();
const exp = () => Timestamp.fromMillis(Date.now() + DAYS * 864e5);
const die = m => { console.error('FEHLER: ' + m); process.exit(1) };

async function find(q) {
  const all = await db.collection('users').get(), k = nameKey(q), l = q.trim().toLowerCase();
  const hit = all.docs.filter(d => { const x = d.data(); return x.nameKey === k || (x.display || '').toLowerCase() === l || (x.email || '') === l });
  if (!hit.length) die(`Kein Account „${q}“ gefunden. (liste zeigt alle)`);
  if (hit.length > 1) die(`„${q}“ ist nicht eindeutig: ` + hit.map(d => d.data().fullName || d.data().email).join(', '));
  return { uid: hit[0].id, ...hit[0].data() };
}
async function newInvite(u, pw) {
  const c = code();
  const d = u.kind === 'google' ? { kind: 'google', email: u.email } : { kind: 'name', uid: u.uid, email: mailOf(u.fullName), fullName: u.fullName, ...(pw ? { pw } : {}) };
  await db.doc('invites/' + c).set({ ...d, used: false, by: 'admin-skript', created: ts(), expires: exp() });
  return SITE + '?einladung=' + c;
}
const who = u => u.fullName || u.email;

const [cmd, a1, a2, a3] = process.argv.slice(2);
const ST = { neu: 'neu', arbeit: 'in Arbeit', erledigt: 'erledigt', abgelehnt: 'abgelehnt', rueckfrage: 'Rückfrage' };
const datum = t => t && t.toDate ? t.toDate().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) : '?';
(async () => {
  switch (cmd) {
    case 'liste': {
      const all = await db.collection('users').get();
      if (!all.size) return console.log('Noch keine Accounts.');
      for (const d of all.docs) {
        const x = d.data(); let dis = false, pv = [];
        try { const au = await auth.getUser(d.id); dis = au.disabled; pv = au.providerData.map(p => p.providerId) } catch (e) { }
        const art = x.kind === 'google' ? 'Google' : pv.includes('password') ? (x.ohnePw ? 'Name+Code' : 'Name+Passwort') + (pv.includes('google.com') ? ' + Google' : '') : 'nur Google';
        console.log(`- ${who(x)} | Anzeigename: ${x.display || '(noch keiner)'} | ${art}${x.admin ? ' | ADMIN' : ''}${x.status !== 'active' || dis ? ' | GESPERRT' : ''}${x.mustSetup ? ' | Einrichtung offen' : ''}`);
      }
      break;
    }
    case 'anlegen': {
      if (!a1) die('Name fehlt: anlegen "Voller Name"');
      const full = a1.trim().replace(/\s+/g, ' ');
      if (!nameKey(full)) die('Name braucht Buchstaben.');
      const pw = startCode();
      const u = await auth.createUser({ email: mailOf(full), password: PW(pw), displayName: full }).catch(e => die(e.code === 'auth/email-already-exists' ? 'Diesen Namen gibt es schon.' : e.message));
      const isAdmin = process.argv.includes('--admin');
      await db.doc('users/' + u.uid).set({ kind: 'name', fullName: full, nameKey: nameKey(full), display: full.slice(0, 14).trim(), mustSetup: true, status: 'active', admin: isAdmin, created: ts(), by: 'admin-skript' });
      console.log(`Account „${full}“ angelegt${isAdmin ? ' (Admin)' : ''}. Startcode ${pw}.\nEinladungslink (7 Tage, bis Google verbunden): ${await newInvite({ uid: u.uid, kind: 'name', fullName: full }, pw)}`);
      break;
    }
    case 'google': {
      const mail = (a1 || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) die('Bitte eine Adresse angeben: google name@gmail.com "Name"');
      const gn = (a2 || '').trim().slice(0, 14); if (!gn) die('Name fehlt: google name@gmail.com "Name"');
      await db.doc('allow/' + mail).set({ by: 'admin-skript', name: gn, created: ts() });
      console.log(`„${mail}“ freigeschaltet.\nEinladungslink (7 Tage, bis Google verbunden): ${await newInvite({ kind: 'google', email: mail })}`);
      break;
    }
    case 'link':
    case 'reset': {
      if (!a1) die('Name fehlt.');
      const u = await find(a1), pw = u.kind === 'google' ? '' : startCode();
      if (u.kind === 'google') {
        if (cmd === 'reset') die(`${who(u)} meldet sich mit Google an – da gibt es kein Passwort zum Zurücksetzen.`);
      } else if (u.admin) {
        await auth.updateUser(u.uid, { password: PW(pw), disabled: false });
        await db.doc('users/' + u.uid).update({ mustSetup: true, status: 'active' });
        await auth.revokeRefreshTokens(u.uid);
      } else {
        // Plan Spiele-Optimierung H: Name + Code wieder einschalten (z. B. Google-Konto weg)
        const au = await auth.getUser(u.uid), g = au.providerData.some(p => p.providerId === 'google.com');
        await auth.updateUser(u.uid, { email: mailOf(u.fullName), password: PW(pw), disabled: false, ...(g ? { providersToUnlink: ['google.com'] } : {}) });
        await db.doc('users/' + u.uid).update({ status: 'active', ...(u.mustSetup ? {} : { ohnePw: true }) });
        await auth.revokeRefreshTokens(u.uid);
      }
      const txt = u.kind === 'google' ? '' : u.admin ? `Passwort ist jetzt ${pw} und muss beim nächsten Anmelden neu gewählt werden.\n`
        : `Anmelden mit Name + Code ${pw} geht wieder (Google-Verbindung gelöst). Beim Anmelden kommt wieder „Mit Google verbinden“.\n`;
      console.log(`${who(u)}: ${txt}Einladungslink (7 Tage, bis Google verbunden): ${await newInvite(u, pw)}`);
      break;
    }
    case 'sperren':
    case 'entsperren': {
      if (!a1) die('Name fehlt.');
      const u = await find(a1), off = cmd === 'sperren';
      await auth.updateUser(u.uid, { disabled: off });
      if (off) await auth.revokeRefreshTokens(u.uid);
      await db.doc('users/' + u.uid).update({ status: off ? 'locked' : 'active' });
      console.log(`${who(u)} ist jetzt ${off ? 'gesperrt' : 'wieder freigegeben'}.`);
      break;
    }
    case 'loeschen': {
      if (!a1) die('Name fehlt.');
      const u = await find(a1);
      if (u.admin) die('Admin-Accounts löscht das Skript nicht.');
      await auth.deleteUser(u.uid).catch(() => { });
      await db.recursiveDelete(db.doc('users/' + u.uid));
      if (u.email && u.kind === 'google') await db.doc('allow/' + u.email).delete();
      const inv = await db.collection('invites').where('email', '==', u.kind === 'google' ? u.email : mailOf(u.fullName)).get();
      await Promise.all(inv.docs.map(d => d.ref.delete()));
      console.log(`${who(u)} ist gelöscht.`);
      break;
    }
    case 'name': {
      if (!a1 || !a2) die('So: name "Name" "Neuer Anzeigename"');
      const u = await find(a1), d = a2.trim().slice(0, 14);
      if (!d) die('Neuer Anzeigename fehlt.');
      await db.doc('users/' + u.uid).update({ display: d });
      console.log(`${who(u)} heißt jetzt „${d}“.`);
      break;
    }
    case 'tickets': {
      const s = await db.collection('tickets').get();
      const L = s.docs.map(d => d.data()).filter(t => a1 === 'alle' || t.status === 'neu' || t.status === 'arbeit').sort((a, b) => a.nr - b.nr);
      if (!L.length) console.log(a1 === 'alle' ? 'Noch keine Tickets.' : 'Keine offenen Tickets.');
      for (const t of L) console.log(`Nr. ${t.nr} | ${t.art === 'idee' ? 'Idee' : 'Fehler'} | ${t.spiel} | ${ST[t.status] || t.status} | ${t.name} | ${datum(t.t)}\n   ${String(t.text).replace(/\s+/g, ' ').slice(0, 160)}${t.antwort ? '\n   Antwort: ' + t.antwort : ''}`);
      process.exit(0);
    }
    case 'ticket': {
      const d = await db.doc('tickets/' + Number(a1)).get(); if (!d.exists) die(`Ticket ${a1} gibt es nicht.`);
      const t = d.data();
      console.log(`Ticket Nr. ${t.nr} – ${t.art === 'idee' ? 'Idee' : 'Fehler'} – Status: ${ST[t.status] || t.status}\nVon: ${t.name} · ${datum(t.t)}\nSpiel: ${t.spiel} · Seite: ${t.seite} · Version: ${t.version}\nGerät: ${t.geraet}\n\n${t.text}${t.antwort ? '\n\nAntwort: ' + t.antwort : ''}`);
      process.exit(0);
    }
    case 'ticket-setzen': {
      if (!ST[a2]) die('Status muss neu, arbeit, rueckfrage, erledigt oder abgelehnt sein.');
      const r = db.doc('tickets/' + Number(a1)); if (!(await r.get()).exists) die(`Ticket ${a1} gibt es nicht.`);
      await r.update({ status: a2, ...(a3 != null ? { antwort: String(a3).slice(0, 1000) } : {}), geaendert: ts() });
      console.log(`Ticket ${a1}: Status „${ST[a2]}“${a3 != null ? ', Antwort gespeichert' : ''}.`);
      process.exit(0);
    }
    case 'abgleich': {
      console.log(`Abgeglichen: ${await abgleich()} aktive Accounts.`);
      break;
    }
    case 'admin': {
      const u = await find(a1 || '');
      await db.doc('users/' + u.uid).update({ admin: true });
      console.log(`${who(u)} ist jetzt Admin.`);
      break;
    }
    default:
      console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\s?/, ''));
      process.exit(0);
  }
  if (cmd !== 'abgleich' && cmd !== 'liste') await abgleich();
  process.exit(0);
})().catch(e => die(e.message));
