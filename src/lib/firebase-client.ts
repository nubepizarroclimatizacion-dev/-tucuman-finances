'use client';
// IMPORTANT: This file is designed for CLIENT-SIDE USE ONLY.
// It should NEVER be imported by Server Components or other server-side code.
// Its primary purpose is to initialize the Firebase client SDK and configure it
// for robust connectivity in various network environments.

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

// This function provides a way for components to gracefully handle cases where
// Firestore client fails to initialize (e.g., missing config).
export function getDbOrNull(): Firestore | null {
    return db || null;
}

// This check ensures this code only runs in the browser.
if (typeof window !== 'undefined') {
  // Resolve projectId, crucial for Firebase initialization.
  const projectId = 
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 
    process.env.GCLOUD_PROJECT || 
    process.env.GOOGLE_CLOUD_PROJECT ||
    (globalThis as any)?.__FIREBASE_DEFAULTS__?.projectId;

  if (!projectId) {
      if (process.env.NODE_ENV !== 'production') {
        console.error("FIREBASE CONFIG ERROR: Falta projectId. Definí NEXT_PUBLIC_FIREBASE_PROJECT_ID o configurá __FIREBASE_DEFAULTS__.");
      }
  }

  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  if (projectId && !getApps().length) {
    app = initializeApp(firebaseConfig);
    // Initialize Firestore with long-polling to avoid WebSocket issues in restrictive networks.
    // This is the recommended approach for hardening the connection. (SDK v11.9.0)
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
      useFetchStreams: false,
    });

    // Enable offline persistence with IndexedDB.
    try {
        enableIndexedDbPersistence(db, { forceOwnership: true })
          .then(() => console.log('Firestore persistence enabled.'))
          .catch((err) => {
            if (err.code === 'failed-precondition') {
              console.warn('Firestore persistence failed: Multiple tabs open. Some features may be offline-only in one tab.');
            } else if (err.code === 'unimplemented') {
              console.warn('Firestore persistence not available in this browser.');
            }
          });
    } catch(e) {
        console.warn("Could not enable Firestore persistence", e);
    }
  } else if (projectId) {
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
