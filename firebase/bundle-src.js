// Quelle für ../firebase.js (gebündelt mit esbuild, siehe firebase/build.sh).
// Nur die Teile von Firebase, die die App braucht.
export { initializeApp, deleteApp } from 'firebase/app';
export {
  initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, signOut,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, linkWithPopup, deleteUser, connectAuthEmulator, inMemoryPersistence
} from 'firebase/auth';
export {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc,
  serverTimestamp, Timestamp
} from 'firebase/firestore/lite';
