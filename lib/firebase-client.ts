import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  Firestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(config).every(Boolean);

type FirebaseClient = {
  auth: ReturnType<typeof getAuth>;
  db: Firestore;
};

const globalForFirebase = globalThis as typeof globalThis & {
  firebaseClient?: FirebaseClient;
};

export function getFirebaseClient(): FirebaseClient {
  if (!firebaseConfigured) throw new Error("Konfigurasi Firebase belum lengkap.");
  if (globalForFirebase.firebaseClient) return globalForFirebase.firebaseClient;

  const app = getApps().length ? getApp() : initializeApp(config);
  const client: FirebaseClient = {
    auth: getAuth(app),
    db: initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    }),
  };
  globalForFirebase.firebaseClient = client;
  return client;
}
