import { spitz } from '../spitz.js';
import { admin } from './zustand.js';
/* U4: Spielzeit – alle Accounts mit Google-Anmeldung (wie Ranglisten), Realtime Database zeit/<uid>/<gerät>/<spiel> = Sekunden */
let S = null, laeuft = null;
export const stand = () => S;
export const vergessen = () => { S = null; laeuft = null };
export const laden = () => laeuft ||= holen();
async function holen() {
  try {
    const { F, R, auth } = await import('../fb.js'); await auth.authStateReady();
    const ich = auth.currentUser && auth.currentUser.uid;
    const mv = (await F.get(R('members'))).val() || {};
    let zv = {};
    if (admin()) zv = (await F.get(R('zeit'))).val() || {};
    else {   // nur die eigene Zeit und die, die für mich freigegeben sind (sonst sperrt die Datenbank)
      const gesperrt = e => /permission/i.test((e && (e.message || e.code)) || '');
      await Promise.all(Object.keys(mv).map(async u => {
        try { zv[u] = (await F.get(R('zeit/' + u))).val() } catch (e) { if (u === ich || !gesperrt(e)) throw e }
      }));
    }
    S = Object.entries(zv).filter(([u]) => mv[u] && (mv[u].g || u === ich)).map(([u, ger]) => {
      const sek = {}; for (const g of Object.values(ger || {})) for (const [sp, v] of Object.entries(g || {})) if (typeof v === 'number') sek[sp] = (sek[sp] || 0) + v;
      return { uid: u, name: spitz(u, mv[u].name || '?'), sek, ges: Object.values(sek).reduce((a, b) => a + b, 0) };
    }).filter(x => x.ges > 0);
  } catch (e) { console.warn('Spielzeit', e); S = /permission/i.test(e && (e.message || e.code) || '') ? 'gesperrt' : 'fehler' }
  return S;
}
export const dauer = s => s < 60 ? 'unter 1 Min' : s < 3600 ? Math.round(s / 60) + ' Min' : Math.floor(s / 3600) + ' Std ' + Math.round((s % 3600) / 60) + ' Min';
