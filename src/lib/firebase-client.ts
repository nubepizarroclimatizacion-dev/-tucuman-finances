// IMPORTANT: This file is client-only.
'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, experimentalAutoDetectLongPolling } from 'firebase/firestore';

// Create a .env.local file in your project root and add your Firebase config.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

// Use experimentalAutoDetectLongPolling for environments where WebSocket is not available.
// https://firebase.google.com/docs/firestore/manage-data/enable-offline#web-modular-api
experimentalAutoDetectLongPolling(db);

if (process.env.NODE_ENV === 'development') {
  try {
    connectFirestoreEmulator(db, 'localhost', 8080);
    console.log("Connected to Firestore emulator");
  } catch (error) {
    console.error("Error connecting to Firestore emulator:", error);
  }
}

export { app, db };
