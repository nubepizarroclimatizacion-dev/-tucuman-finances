'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Use initializeFirestore to enable long polling, which is more reliable
// on restrictive networks than the default WebSockets approach.
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

if (process.env.NODE_ENV === 'development') {
  try {
    connectFirestoreEmulator(db, 'localhost', 8080);
    console.log("Successfully connected to Firestore emulator");
  } catch (error) {
    console.error("*******************************************************");
    console.error("Could not connect to Firestore emulator.");
    console.error("Please ensure the emulator is running.");
    console.error("Run 'firebase emulators:start --only firestore'");
    console.error("*******************************************************");
  }
}

export { app, db };
