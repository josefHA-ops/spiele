/* Push-Benachrichtigungen (Schritt 13, Josef 20.12.): Einladung an einen Tisch, „Du bist dran“ (App im Hintergrund),
   Antwort auf ein Ticket. Ton schaltbar in „Mein Bereich“, Standard: lautlos.
   Ablauf: Handy holt sich bei Google (Firebase Cloud Messaging, kostenlos) eine Adresse („Token“) und legt sie im
   Account ab: users/<uid>/daten/push → { tokens: { <kurz>: { tok, ton, t, geraet } } }.
   Der Push-Dienst auf dem NUC (admin/push-dienst.js) schickt dorthin die Meldungen; sw.js zeigt sie an.
   localStorage: push = { k } (dieses Handy ist angemeldet), push-ton = true (mit Ton). */
import { F, app, db, auth, EMU } from './fb.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const kurz = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return 'k' + (h >>> 0).toString(36) };
const ref = uid => F.doc(db, 'users', uid, 'daten', 'push');
const geraet = () => (/Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'Rechner') + ' ' + new Date().toISOString().slice(0, 10);

/* Kann dieses Handy überhaupt Push? (iPhone nur als installierte App; im Test-Modus nie) */
export async function geht() {
  if (EMU || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return false;
  try { return await F.pushGeht() } catch (e) { return false }
}
export const istAn = () => !!(ls.get('push') && window.Notification && Notification.permission === 'granted');
export const blockiert = () => !!(window.Notification && Notification.permission === 'denied');
export const mitTon = () => ls.get('push-ton') === true;

async function token() {
  const reg = await navigator.serviceWorker.ready;
  return F.getToken(F.getMessaging(app), { serviceWorkerRegistration: reg });
}
async function eintragen(tok) {
  await auth.authStateReady(); const u = auth.currentUser; if (!u || u.isAnonymous) throw new Error('ohne Account');
  const alt = ls.get('push'), k = kurz(tok), tokens = { [k]: { tok, ton: mitTon(), t: Date.now(), geraet: geraet() } };
  if (alt && alt.k && alt.k !== k) tokens[alt.k] = F.deleteField();
  await F.setDoc(ref(u.uid), { tokens }, { merge: true });
  ls.set('push', { k });
}
/* Einschalten (nur nach Tippen, sonst fragt das Handy nicht) */
export async function an() {
  if (!(await geht())) throw new Error('geht nicht');
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? 'blockiert' : 'abgelehnt');
  await eintragen(await token());
}
export async function aus() {
  const alt = ls.get('push'); ls.set('push', null);
  try { await F.deleteToken(F.getMessaging(app)) } catch (e) { }
  try { await auth.authStateReady(); const u = auth.currentUser; if (u && alt && alt.k) await F.setDoc(ref(u.uid), { tokens: { [alt.k]: F.deleteField() } }, { merge: true }) } catch (e) { }
}
export async function ton(v) { ls.set('push-ton', v ? true : null); if (istAn()) await eintragen(await token()) }
/* Beim Start der App: Adresse aktuell halten (Google erneuert sie ab und zu) – höchstens einmal am Tag */
export async function auffrischen() {
  try {
    if (!istAn() || !(await geht())) return;
    const heute = new Date().toISOString().slice(0, 10); if (ls.get('push-tag') === heute) return;
    await eintragen(await token()); ls.set('push-tag', heute);
  } catch (e) { console.warn('Push', e) }
}
/* Abmelden vom Account: dieses Handy bekommt keine Meldungen mehr für ihn */
export async function abmelden() { if (ls.get('push')) await aus() }
