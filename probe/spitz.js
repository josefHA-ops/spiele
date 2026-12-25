/* „So nenne ich …“ (Josef 25.12.2026): Den Namen einer Person legt nur der Verwalter fest. Jeder kann andere aber für sich selbst
   anders nennen (Fenster „Person“). Nur im eigenen Account gespeichert (users/<uid>/daten/spitznamen), niemand sonst sieht es.
   NIE über das Netz schicken: nur beim Anzeigen spitz() benutzen. In Spielen stehen die echten Namen (der Text kommt dort vom Gastgeber). */
const K = 'spitznamen';
const ich = () => ((window.Auth && Auth.konto) || {}).uid;
const lies = () => { try { const d = JSON.parse(localStorage.getItem(K)); return d && d.uid === ich() ? d.n || {} : {} } catch (e) { return {} } };
const merke = n => { try { localStorage.setItem(K, JSON.stringify({ uid: ich(), n })) } catch (e) { } };
export const spitz = (uid, echt) => (uid && lies()[uid]) || echt;
export async function laden() {   // true = hat sich geändert
  if (!ich() || !window.Konto) return false;
  const vor = JSON.stringify(lies()), n = (await Konto.store.get(K)) || {}; merke(n);
  return JSON.stringify(n) !== vor;
}
export async function setze(uid, name) {   // leer = wieder der echte Name
  const n = { ...((await Konto.store.get(K)) || {}) }; name = String(name || '').trim().slice(0, 14);
  if (name) n[uid] = name; else delete n[uid];
  await Konto.store.set(K, n); merke(n);
}
