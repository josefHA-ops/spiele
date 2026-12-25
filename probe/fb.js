/* Gemeinsamer Firebase-Start für alle Seiten (Startseite und Spiele).
   auth = Anmeldung, db = Firestore (Accounts, Account-Speicher), rt = Realtime Database (Tisch, online, Einladungen). */
import * as F0 from './firebase.js';
const F = window.Testversion.schutz(F0);
import CFG from './firebase-config.js';

export { F, CFG };
// Test-Modus auf dem eigenen Rechner: localStorage "fb-emu" = 1 → lokale Firebase-Nachbildung statt echtem Projekt
export const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !!localStorage.getItem('fb-emu');
export const app = F.initializeApp(CFG);
export const auth = F.initializeAuth(app, {
  persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence],
  popupRedirectResolver: F.browserPopupRedirectResolver
});
export const db = F.getFirestore(app);
export const rt = F.getDatabase(app);
if (EMU) {
  F.connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  F.connectFirestoreEmulator(db, 'localhost', 8080);
  F.connectDatabaseEmulator(rt, 'localhost', 9000);
}
export const R = p => F.ref(rt, p);
/* E-Mail als Schlüssel in der Realtime Database (Punkte sind dort nicht erlaubt) */
export const mailKey = m => String(m || '').toLowerCase().replace(/\./g, ',');
