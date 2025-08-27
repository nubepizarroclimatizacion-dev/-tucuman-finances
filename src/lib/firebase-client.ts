'use client';
// IMPORTANT: This file should only be imported by Client Components.
// It should never be imported by Server Components or other server-side code.

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  enableIndexedDbPersistence,
  disableNetwork,
  enableNetwork,
  Firestore,
} from 'firebase/firestore';

// --- Singleton Pattern for Firebase App and Firestore ---
// Ensures we don't re-initialize on every hot-reload in development.
let app: FirebaseApp | undefined;
let db: Firestore | undefined;

// This check ensures this code only runs in the browser.
if (typeof window !== 'undefined') {
  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    // Initialize Firestore with long-polling to avoid WebSocket issues in restrictive networks.
    // This is the recommended approach for hardening the connection.
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
      useFetchStreams: false,
    });

    // Enable offline persistence with IndexedDB.
    enableIndexedDbPersistence(db, { forceOwnership: false })
      .then(() => console.log('Firestore persistence enabled.'))
      .catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Firestore persistence failed: Multiple tabs open. Some features may be offline-only in one tab.');
        } else if (err.code === 'unimplemented') {
          console.warn('Firestore persistence not available in this browser.');
        }
      });
  } else {
    app = getApp();
    // In a singleton pattern, we should get the existing Firestore instance.
    // If db is already initialized, this will return it.
    db = getFirestore(app);
  }
}

// --- Connectivity utilities ---

/**
 * Manually forces a reconnection attempt to the Firestore backend.
 * This should only be called on the client.
 */
export async function forceReconnect(): Promise<void> {
  if (db) {
    console.log("Attempting to reconnect to Firestore...");
    // The most reliable way to force a reconnection is to quickly disable and re-enable the network.
    await disableNetwork(db);
    await enableNetwork(db);
    console.log("Reconnection attempt finished.");
  }
}

/**
 * Listens for the browser's online/offline status changes.
 * This should only be called on the client.
 * @param callback A function to be called with the new online status (boolean).
 * @returns An unsubscribe function to clean up the listeners.
 */
export function onConnectivityChange(callback: (online: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return () => {}; // Return a no-op function on the server
  }

  const onlineHandler = () => callback(true);
  const offlineHandler = () => callback(false);

  window.addEventListener('online', onlineHandler);
  window.addEventListener('offline', offlineHandler);

  // Set initial status
  callback(navigator.onLine);

  return () => {
    window.removeEventListener('online', onlineHandler);
    window.removeEventListener('offline', offlineHandler);
  };
}


export { app, db };
