import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Log initialization for debugging
console.log('AgriRent: Initializing Firebase...');

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Use initializeFirestore with long polling for maximum compatibility.
// We use the databaseId from the config if it exists, otherwise it defaults to '(default)'.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId || '(default)');

console.log('✅ Firebase initialized successfully.');
