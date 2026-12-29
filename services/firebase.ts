import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: "AIzaSyB2K-YqVSUZSn-rxCUErR0KcS9u28MR10g",
  authDomain: "flatapp-student-2026.firebaseapp.com",
  projectId: "flatapp-student-2026",
  storageBucket: "flatapp-student-2026.firebasestorage.app",
  messagingSenderId: "1062422799185",
  appId: "1:1062422799185:web:cbda38a0c4d02a988aa970",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
/** Région des Cloud Functions (functions/src/index.ts). */
export const functions = getFunctions(app, 'europe-west1');
