// Quelle für ../firebase.js (gebündelt mit esbuild, siehe firebase/build.sh).
// Nur die Teile von Firebase, die die App braucht.
export { initializeApp, deleteApp } from 'firebase/app';
export {
  initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, signOut,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, linkWithPopup, unlink, deleteUser, connectAuthEmulator, inMemoryPersistence
} from 'firebase/auth';
export {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc,
  serverTimestamp, Timestamp, collection, getDocs, query, where, runTransaction
} from 'firebase/firestore/lite';
export { signInAnonymously } from 'firebase/auth';
export {
  getDatabase, connectDatabaseEmulator, ref, get, set, update, remove, onValue, onDisconnect, query as dbQuery, limitToLast, onChildAdded, push,
  serverTimestamp as dbTime, goOffline, goOnline
} from 'firebase/database';
