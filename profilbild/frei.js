/* Profilbilder freischalten (Josef 27./28.12.): wie weit bin ich je Spiel, was ist frei, Glocke bei einem neuen Bild.
   Allein-Spiele: höchstes Level (Segler: Tore) aus Handy (stufe:, best:) und Bestenliste. Mitspiel-Spiele: Siege aus dem Spielebuch
   (nur gegen echte Leute, Partien gegen den Computer stehen dort nicht). Ein freies Bild bleibt frei.
   Als Profilbild steht im „profil“: e = 'pb:<spiel>:<0–4>'. */
import { BILDER, svg } from './daten.js';
import '../stufen.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
export const SAETZE = Object.fromEntries(BILDER.map(s => [s.id, s]));
export const LEER = 'Spiel los und schalte neue Bilder frei!';
const meineUid = () => ((window.Konto && Konto.user) || (window.Auth && Auth.konto) || ls.get('konto') || {}).uid || null;

/* Stand je Spiel, je Account auf diesem Handy gemerkt */
function merk() {
  const uid = meineUid(), m = ls.get('pb-stand');
  return m && m.uid === uid ? m : { uid, wert: {}, t: 0, siege: {}, offen: [] };
}
/* Merkfolge zählt seit 30.12. anders: neuer Name, damit alte Level nichts freischalten */
const merkName = id => id === 'merkfolge' ? 'merkfolge-reihe' : id;
export function wert(id) {
  const s = SAETZE[id]; if (!s) return 0;
  const m = merk();
  if (s.art === 'siege') return (m.siege[id] || []).length;
  let w = m.wert[merkName(id)] || 0;
  const roh = ls.get('best:' + id) || 0, best = Stufen.alt(id, roh) ? 0 : roh;
  if (s.einheit) w = Math.max(w, best);
  else w = Math.max(w, (ls.get('stufe:' + id) || {}).lv || 0, best >= Stufen.BASIS ? Stufen.lv(best) : 0);
  return w;
}
export const offenBis = id => SAETZE[id].b.filter(b => wert(id) >= b[1]).length;   // so viele der 5 sind frei
export const bedingung = (id, i) => {
  const s = SAETZE[id], n = s.b[i][1];
  return s.art === 'siege' ? `Gewinne ${n} Spiele gegen echte Leute` : s.einheit ? `Schaffe ${n} ${s.einheit}` : `Erreiche Level ${n}`;
};
export const stand = id => SAETZE[id].art === 'siege' ? `Du hast ${wert(id)} ${wert(id) === 1 ? 'Sieg' : 'Siege'}` : SAETZE[id].einheit ? `Dein Bestwert: ${wert(id)} ${SAETZE[id].einheit}` : `Du bist bei Level ${Math.max(1, wert(id))}`;
/* Alle freien Bilder als 'pb:<spiel>:<nr>' */
export const alleFreien = () => BILDER.flatMap(s => Array.from({ length: offenBis(s.id) }, (_, i) => `pb:${s.id}:${i}`));
export function bildVon(e) {
  const [p, id, i] = String(e || '').split(':');
  return p === 'pb' && SAETZE[id] ? SAETZE[id].b[+i] || null : null;
}
/* Das Bild füllt den runden Behälter */
export const fuellend = b => svg(b).replace('<svg ', '<svg style="display:block;width:100%;height:100%;border-radius:50%" ');

export function waehlen(e) {
  const p = ls.get('profil') || {};
  ls.set('profil', { f: p.f || '#3d4d66', e });
  if (window.Tisch && Tisch.profil) Tisch.profil();
  document.dispatchEvent(new Event('einst'));
}

/* Neu freigeschaltet → Glocke. Beim allerersten Mal nur merken (sonst eine Flut alter Bilder).
   pb-frei wird mit dem Account abgeglichen; gleiche Kennung = auch bei zwei Handys nur eine Meldung. */
let geladen = false;
async function melden() {
  if (!window.Auth || !Auth.konto || window.Testversion) return;
  const alt = ls.get('pb-frei');
  if (!alt && !geladen) return;   // erst wenn Bestenliste und Spielebuch da sind
  const neu = {}, dazu = [];
  for (const s of BILDER) {
    const n = offenBis(s.id), a = (alt && alt[s.id]) || 0;
    neu[s.id] = Math.max(n, a);
    if (alt) for (let i = a; i < n; i++) dazu.push([s.id, i]);
  }
  if (JSON.stringify(neu) === JSON.stringify(alt)) return;
  ls.set('pb-frei', neu);
  document.dispatchEvent(new Event('einst'));
  if (!dazu.length) return;
  try {
    const fb = await import('../fb.js'); await fb.auth.authStateReady();
    const u = fb.auth.currentUser; if (!u || u.isAnonymous) return;
    for (const [id, i] of dazu) await fb.F.set(fb.R(`glocke/${u.uid}/pb_${id}_${i}`), { a: 'bild', k: `Neues Profilbild: ${SAETZE[id].b[i][0]}`, z: 'bild:' + id, t: fb.F.dbTime() });
  } catch (e) { console.warn('Profilbild-Glocke', e) }
}
/* Ein Lauf im Allein-Spiel (solo.js): Level bzw. Tore merken */
export function solo(id, level, punkte) {
  const s = SAETZE[id]; if (!s) return;
  const m = merk(), w = s.einheit ? punkte | 0 : level | 0;
  if (w > (m.wert[merkName(id)] || 0)) { m.wert[merkName(id)] = w; ls.set('pb-stand', m) }
  return melden();
}
/* Stand aus Bestenliste und Spielebuch holen (nur mit Account) */
let laeuft = null, zuletzt = 0;
export function laden(sofort) {
  if (laeuft) return sofort ? laeuft.then(() => laden(true)) : laeuft;
  if (!sofort && Date.now() - zuletzt < 6e4) return Promise.resolve();
  return laeuft = holen().catch(e => console.warn('Profilbilder', e)).finally(() => { laeuft = null });
}
async function holen() {
  const fb = await import('../fb.js'); await fb.auth.authStateReady();
  const u = fb.auth.currentUser; if (!u || u.isAnonymous || !window.Auth || !Auth.konto) return;
  const B = await import('../buch.js'), { F, db } = fb;
  const m0 = merk(), von = m0.uid === u.uid ? m0.t : 0;
  const [best, buch, namen] = await Promise.all([
    F.getDocs(F.query(F.collection(db, 'bestenliste'), F.where('uid', '==', u.uid))),
    F.getDocs(von ? F.query(F.collection(db, 'buch'), F.where('t', '>', F.Timestamp.fromMillis(von))) : F.collection(db, 'buch')),
    F.getDocs(F.collection(db, 'buchnamen'))]);
  const m = merk(), heisst = Object.fromEntries(namen.docs.map(d => [d.id, d.data()]));
  for (const d of best.docs) {
    const e = d.data(), id = SAETZE[e.spiel] ? e.spiel : Object.keys(SAETZE).find(k => e.spiel.startsWith(k + '-'));   // Wurm „durch die Wand“
    if (!id || SAETZE[id].art !== 'level' || Stufen.alt(e.spiel, e.punkte)) continue;
    const w = SAETZE[id].einheit ? e.punkte : Stufen.LEVEL.includes(id) ? Stufen.lv(Stufen.zahl(e)) : e.level || 0;
    m.wert[merkName(id)] = Math.max(m.wert[merkName(id)] || 0, w);
  }
  const sieg = (spiel, eid) => { const l = m.siege[spiel] || (m.siege[spiel] = []); if (!l.includes(eid)) l.push(eid) };
  for (const d of buch.docs) {
    const e = d.data(); if (!SAETZE[e.spiel] || !Array.isArray(e.sp)) continue;
    if (e.t && e.t.toMillis) m.t = Math.max(m.t, e.t.toMillis());
    (e.s || []).forEach(i => {
      const s = e.sp[i]; if (!s) return;
      if (s.u === u.uid) sieg(e.spiel, d.id);
      else if (!s.u && !m.offen.some(o => o[1] === d.id && o[2] === B.nameKey(s.n))) m.offen.push([e.spiel, d.id, B.nameKey(s.n)]);   // Name, den Josef später zuordnen kann
    });
  }
  for (const [spiel, eid, key] of m.offen) if ((heisst[key] || {}).uid === u.uid) sieg(spiel, eid);
  ls.set('pb-stand', m);
  zuletzt = Date.now(); geladen = true;
  await melden();
}
