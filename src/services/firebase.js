import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { reportError } from './analytics';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

let cachedApp = null;
let cachedDb = null;
let cachedAuth = null;

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseClients() {
  if (!isFirebaseConfigured()) {
    return { configured: false, app: null, auth: null, db: null };
  }

  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    }
    if (!cachedAuth) {
      cachedAuth = getAuth(cachedApp);
    }
    if (!cachedDb) {
      cachedDb = getFirestore(cachedApp);
    }
    return { configured: true, app: cachedApp, auth: cachedAuth, db: cachedDb };
  } catch (err) {
    reportError(err, { stage: 'firebase_init' });
    return { configured: false, app: null, auth: null, db: null };
  }
}

export async function ensureTutorAuthUid() {
  const { configured, auth } = getFirebaseClients();
  if (!configured || !auth) return 'local_tutor';
  if (auth.currentUser?.uid) return auth.currentUser.uid;

  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

/**
 * Applies a single queued mutation to Cloud Firestore under tutors/{tutorUid}/{collection}/{docId}.
 */
export async function syncOperationToFirestore(operation) {
  const { configured, db } = getFirebaseClients();
  if (!configured || !db) {
    // Local-first mode: simulate successful sync acknowledgment when Firebase env isn't wired yet
    return { synced: true, mode: 'local_only' };
  }

  const uid = await ensureTutorAuthUid();
  const ref = doc(db, 'tutors', uid, operation.collection, operation.docId);

  if (operation.action === 'delete') {
    await deleteDoc(ref);
    return { synced: true, mode: 'firestore' };
  }

  await setDoc(
    ref,
    {
      ...operation.payload,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return { synced: true, mode: 'firestore' };
}
