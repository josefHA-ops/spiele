/* Spielebuch (Plan Spiele-Optimierung, Teil B): Ergebnisse speichern und auswerten.
   - App-Spiele: ablauf.js legt am Spielende einen Eintrag in localStorage "buch-ausgang" (auch offline).
     Diese Datei schickt ihn, sobald möglich, nach Firestore (buch/{id}). Spiele gegen den Computer werden nicht eingetragen.
   - Echte Spiele (Papier, Karten am Tisch …) trägt nur Josef über spielebuch.html ein.
   - Freie Namen (Mitspieler ohne Account) stehen in buchnamen/{schlüssel}; Josef kann sie einem Account zuordnen.
   Eintrag: {spiel, name, datum(ms), quelle:'app'|'echt', von:uid, sp:[{n:Name, u:uid|null, p:Platz, pt:Punkte|null}], s:[Sieger-Index], x:{kniffel:[…], vergessen:[…]}} */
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

/* Ticket 9 (Josef 20.12.): Accounts ohne Google-Anmeldung (members/<uid> ohne g) tauchen in Ranglisten, Vergleich und Abzeichen nicht auf */
export const versteckt = new Set();
export async function versteckteLaden() {
  try { const m = (await fb.F.get(fb.R('members'))).val() || {}; versteckt.clear(); for (const [id, p] of Object.entries(m)) if (!(p && p.g)) versteckt.add(id) } catch (e) { }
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
  let best = [];   // A12: Allein-Spiele-Abzeichen aus der Bestenliste
  try { best = (await F.getDocs(F.collection(db, 'bestenliste'))).docs.map(d => d.data()).filter(b => b && b.uid && !('stufe' in b)) } catch (e) { }
  return { eintraege, namen, ich: u.uid, best };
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
/* Abzeichen (B3) – über alle Einträge, unabhängig vom Zeitraum */
export const ABZEICHEN = [
  { id: 'erster', e: '🥇', name: 'Erster Sieg', text: 'Die erste Partie gewonnen.' },
  { id: 'zehn', e: '🏆', name: 'Zehnfach-Sieger', text: '10 Partien gewonnen.' },
  { id: 'stamm', e: '🪑', name: 'Stammgast', text: '25 Partien gespielt.' },
  { id: 'hundert', e: '💯', name: 'Hundert Partien', text: '100 Partien gespielt.' },
  { id: 'allround', e: '🎯', name: 'Allrounder', text: 'In 4 verschiedenen Spielen gewonnen.' },
  { id: 'kniffel', e: '🎲', name: 'Kniffel!', text: 'Einen Kniffel gewürfelt (in der App).' },
  { id: 'kniffel10', e: '🎰', name: 'Kniffel-Sammler', text: '10 Kniffel gewürfelt (in der App).' },
  { id: 'k300', e: '🚀', name: '300er', text: 'Kniffel mit mindestens 300 Punkten beendet.' },
  { id: 'klopf', e: '🙈', name: 'Klopf-Vergesser', text: 'Beim Neunerln das Klopfen vergessen und erwischt worden.' },
  { id: 'zweiter', e: '🥈', name: 'Ewiger Zweiter', text: '10-mal Platz 2.' },
  { id: 'pech', e: '🌧️', name: 'Pechvogel', text: '10-mal Letzter (bei mindestens 3 Spielern).' },
  { id: 'admiral', e: '⚓', name: 'Admiral', text: '5-mal Schiffe versenken gewonnen.' },
  { id: 'echt', e: '🃏', name: 'Am echten Tisch', text: '10 echte Partien (ohne App) gespielt.' },
  /* A12 (20.12., Vorschläge Gemini Aufgabe 12): neue Spiele. Drei in Reih nur Partien gegen echte Mitspieler (nur die stehen im Spielebuch).
     Allein-Spiele aus der Bestenliste (bester Lauf je Account: Punkte + Level). „Schwer“-Abzeichen → „Level 5 erreicht“. */
  { id: 'dr1', e: '🥨', name: 'Brezn-Meister', text: 'Drei in Reih: den ersten Sieg gegen einen echten Mitspieler.' },
  { id: 'dr10', e: '🏅', name: 'Unschlagbar', text: 'Drei in Reih: 10 Siege gegen echte Mitspieler.' },
  { id: 'drremis', e: '🦊', name: 'Taktik-Fuchs', text: 'Drei in Reih: 5-mal unentschieden.' },
  { id: 'dr20', e: '🎯', name: 'Stammspieler 3×3', text: 'Drei in Reih: 20 Partien gegen echte Mitspieler.' },
  { id: 'bw100', e: '🐛', name: 'Erster Bissen', text: 'Brezn-Wurm: mindestens 100 Punkte in einem Lauf.', solo: ['brezn-wurm', 'punkte', 100] },
  { id: 'bw300', e: '👑', name: 'Brezn-König', text: 'Brezn-Wurm: mindestens 300 Punkte in einem Lauf.', solo: ['brezn-wurm', 'punkte', 300] },
  { id: 'bwl5', e: '🪨', name: 'Felsen-Schlängler', text: 'Brezn-Wurm: Level 5 erreicht.', solo: ['brezn-wurm', 'level', 5] },
  { id: 'gf300', e: '🐐', name: 'Gipfelstürmer', text: 'Gams-Flucht: mindestens 300 Punkte in einem Lauf.', solo: ['gams-flucht', 'punkte', 300] },
  { id: 'gf800', e: '⛰️', name: 'Berg-Sprinter', text: 'Gams-Flucht: mindestens 800 Punkte in einem Lauf.', solo: ['gams-flucht', 'punkte', 800] },
  { id: 'gfl5', e: '🏔️', name: 'Gemsen-Ass', text: 'Gams-Flucht: Level 5 erreicht.', solo: ['gams-flucht', 'level', 5] },
  { id: 'as5', e: '✈️', name: 'Erster Rundflug', text: 'Alm-Segler: mindestens 5 Tore in einem Flug.', solo: ['alm-segler', 'punkte', 5] },
  { id: 'as15', e: '🌤️', name: 'Thermik-Profi', text: 'Alm-Segler: mindestens 15 Tore in einem Flug.', solo: ['alm-segler', 'punkte', 15] },
  { id: 'as30', e: '🕊️', name: 'Gipfelflieger', text: 'Alm-Segler: mindestens 30 Tore in einem Flug.', solo: ['alm-segler', 'punkte', 30] },
  { id: 'asl5', e: '💨', name: 'Föhn-Meister', text: 'Alm-Segler: Level 5 erreicht.', solo: ['alm-segler', 'level', 5] },
  { id: 'kp1000', e: '📦', name: 'Sauber gestapelt', text: 'Kistl-Packer: mindestens 1.000 Punkte in einem Spiel.', solo: ['kistl-packer', 'punkte', 1000] },
  { id: 'kp4000', e: '🏗️', name: 'Lager-Meister', text: 'Kistl-Packer: mindestens 4.000 Punkte in einem Spiel.', solo: ['kistl-packer', 'punkte', 4000] },
  { id: 'kpl5', e: '🙈', name: 'Blind-Packer', text: 'Kistl-Packer: Level 5 erreicht (ohne Landeplatz-Vorschau).', solo: ['kistl-packer', 'level', 5] },
];
export function abzeichen(eintraege, namen, best = []) {
  const z = new Map(), Z = k => { let r = z.get(k); if (!r) { r = { partien: 0, siege: 0, spieleGew: new Set(), kniffel: 0, k300: 0, vergessen: 0, zweiter: 0, letzter: 0, schiffe: 0, echt: 0, dr: 0, drSieg: 0, drRemis: 0, solo: {} }; z.set(k, r) } return r };
  for (const b of best) if (b && b.uid && b.spiel) {   // Ticket 20: beide Brezn-Wurm-Listen zählen für dieselben Abzeichen (bester Wert)
    const id = String(b.spiel).replace(/-durch$/, ''), alt = Z(b.uid).solo[id] || { punkte: 0, level: 0 };
    Z(b.uid).solo[id] = { punkte: Math.max(alt.punkte, +b.punkte || 0), level: Math.max(alt.level, +b.level || 0) };
  }
  for (const e of eintraege) {
    const n = e.sp.length, x = e.x || {};
    e.sp.forEach((s, i) => {
      const r = Z(schluessel(s, namen)); r.partien++;
      if (gewonnen(e, i)) { r.siege++; r.spieleGew.add(e.name); if (e.spiel === 'schiffe') r.schiffe++ }
      if (e.spiel === 'drei-in-reih') { r.dr++; if (gewonnen(e, i)) r.drSieg++; if (!(e.s || []).length) r.drRemis++ }
      if (s.p === 2) r.zweiter++;
      if (n >= 3 && s.p === n && !gewonnen(e, i)) r.letzter++;
      if (e.quelle === 'echt') r.echt++;
      if (x.kniffel && x.kniffel[i]) r.kniffel += x.kniffel[i];
      if (e.spiel === 'kniffel' && (s.pt || 0) >= 300) r.k300++;
      if (x.vergessen && x.vergessen[i]) r.vergessen += x.vergessen[i];
    });
  }
  const erg = new Map();
  for (const [k, r] of z) {
    if (!sichtbar(k)) continue;
    const hat = { erster: r.siege >= 1, zehn: r.siege >= 10, stamm: r.partien >= 25, hundert: r.partien >= 100, allround: r.spieleGew.size >= 4, kniffel: r.kniffel >= 1, kniffel10: r.kniffel >= 10, k300: r.k300 >= 1, klopf: r.vergessen >= 1, zweiter: r.zweiter >= 10, pech: r.letzter >= 10, admiral: r.schiffe >= 5, echt: r.echt >= 10, dr1: r.drSieg >= 1, dr10: r.drSieg >= 10, drremis: r.drRemis >= 5, dr20: r.dr >= 20 };
    for (const a of ABZEICHEN) if (a.solo) { const b = r.solo[a.solo[0]]; hat[a.id] = !!b && b[a.solo[1]] >= a.solo[2] }
    erg.set(k, ABZEICHEN.filter(a => hat[a.id]));
  }
  return erg;
}
/* Platz aus Punkten (mehr = besser, außer mehrBesser=false); Gleichstand = gleicher Platz */
export function plaetzeAusPunkten(pt, mehrBesser = true) {
  return pt.map(v => 1 + pt.filter(w => mehrBesser ? w > v : w < v).length);
}
window.Buch = { app, senden };
