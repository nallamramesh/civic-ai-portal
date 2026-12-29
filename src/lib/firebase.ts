import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const PLACEHOLDER_VALUES = new Set([
  '',
  'your_firebase_api_key',
  'your_project_id.firebaseapp.com',
  'your_project_id',
  'your_project_id.firebasestorage.app',
  'your_messaging_sender_id',
  'your_firebase_app_id',
]);

export const missingFirebaseEnvKeys: string[] = [];

if (PLACEHOLDER_VALUES.has(firebaseConfig.apiKey)) missingFirebaseEnvKeys.push('VITE_FIREBASE_API_KEY');
if (PLACEHOLDER_VALUES.has(firebaseConfig.authDomain)) missingFirebaseEnvKeys.push('VITE_FIREBASE_AUTH_DOMAIN');
if (PLACEHOLDER_VALUES.has(firebaseConfig.projectId)) missingFirebaseEnvKeys.push('VITE_FIREBASE_PROJECT_ID');
if (PLACEHOLDER_VALUES.has(firebaseConfig.storageBucket)) missingFirebaseEnvKeys.push('VITE_FIREBASE_STORAGE_BUCKET');
if (PLACEHOLDER_VALUES.has(firebaseConfig.messagingSenderId)) missingFirebaseEnvKeys.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
if (PLACEHOLDER_VALUES.has(firebaseConfig.appId)) missingFirebaseEnvKeys.push('VITE_FIREBASE_APP_ID');

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;
export const FUNCTIONS_REGION = import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION?.trim() || 'asia-south1';
export const FCM_VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim() || '';
export const PORTAL_SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL?.trim() || 'support@civic-ai.example';
export const PORTAL_SUPPORT_PHONE = import.meta.env.VITE_SUPPORT_PHONE?.trim() || 'Not configured';
// Free Spark Mode (default: true) runs using ONLY Auth + Cloud Firestore (no Blaze, Storage, or Cloud Functions required).
// Set VITE_SPARK_FREE_MODE=false after upgrading to Blaze and deploying Cloud Functions & Storage.
export const IS_SPARK_FREE_MODE = import.meta.env.VITE_SPARK_FREE_MODE?.trim() !== 'false';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let functions: Functions | null = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  functions = getFunctions(app, FUNCTIONS_REGION);

  const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
  if (useEmulators && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    const g = window as unknown as { __civicAiEmulatorsConnected?: boolean };
    if (!g.__civicAiEmulatorsConnected) {
      connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, 'localhost', 8080);
      connectStorageEmulator(storage, 'localhost', 9199);
      connectFunctionsEmulator(functions, 'localhost', 5001);
      g.__civicAiEmulatorsConnected = true;
    }
  }
}

export function getFirebasePublicConfig() {
  return firebaseConfig;
}

/**
 * Creates a temporary secondary Firebase App so an Admin/Super Admin can provision
 * a new Employee/Admin account in Spark mode without signing out their own session.
 */
export function createSecondaryAuthApp(): { secondaryApp: FirebaseApp; secondaryAuth: Auth } {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured.');
  }
  const name = `civic-provision-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, name);
  return { secondaryApp, secondaryAuth: getAuth(secondaryApp) };
}

export function assertFirebaseConfigured(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
} {
  if (!isFirebaseConfigured || !app || !auth || !db || !storage || !functions) {
    throw new Error(
      `Firebase is not configured yet. Missing environment variables: ${missingFirebaseEnvKeys.join(', ')}. Copy .env.example to .env and add your Firebase project credentials.`
    );
  }
  return { app, auth, db, storage, functions };
}

export { app, auth, db, storage, functions };
