/* Rangliste beim Rätsel des Tages (Josef 22.12.): Realtime DB tagesrang/<spiel>/<tag>/<uid> = {name, p, z, t}.
   p = Wertung, kleiner ist besser (null beim Spiel = nicht geschafft → 999999999). z = Ergebniszeile. Je Tag nur ein Eintrag. */
import { F, R, auth } from './fb.js';
const lesen = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } };
const AUS = 999999999;

async function ich() {
  await auth.authStateReady();
  const u = auth.currentUser; return u && !u.isAnonymous ? u.uid : null;
}
/* eigenes Ergebnis von heute nachreichen (auch wenn es ohne Internet gespielt wurde) */
export async function senden(spiel) {
  const e = lesen('tag-' + spiel), uid = await ich();
  if (!uid || !e || e.tag !== Tages.heute() || lesen('tag-gesendet:' + spiel) === uid + e.tag) return;
  const r = R(`tagesrang/${spiel}/${e.tag}/${uid}`);
  if (!(await F.get(r)).exists()) {
    const k = lesen('konto') || {};
    await F.set(r, { name: String(k.display || k.name || 'Spieler').slice(0, 20), p: e.geschafft && e.p != null ? e.p : AUS, z: String(e.zeile || '').slice(0, 60), t: F.dbTime() });
  }
  localStorage.setItem('tag-gesendet:' + spiel, JSON.stringify(uid + e.tag));
}
/* heutige Rangliste: gleiche Wertung = gleicher Platz; nur Accounts mit Google-Anmeldung (wie überall) */
export async function liste(spiel) {
  const uid = await ich(); if (!uid) return null;
  const [s, m] = await Promise.all([F.get(R(`tagesrang/${spiel}/${Tages.heute()}`)), F.get(R('members'))]);
  const mit = m.val() || {};
  const L = Object.entries(s.val() || {}).filter(([id]) => id === uid || (mit[id] && mit[id].g)).map(([id, x]) => ({ ...x, ich: id === uid })).sort((a, b) => a.p - b.p || a.t - b.t);
  return L.map(x => ({ ...x, aus: x.p >= AUS, platz: 1 + L.filter(y => y.p < x.p).length }));
}
