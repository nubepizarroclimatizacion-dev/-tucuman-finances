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
let app: FirebaseApp | null = null;
let db: Firestore | null = null;

// --- Auto-configuration from server-injected defaults or environment variables ---

type Defaults = {
  projectId?: string;
  apiKey?: string;
  appId?: string;
  authDomain?: string;
};

// This check ensures this code only runs in the browser.
if (typeof window !== 'undefined') {
  const DEFAULTS: Defaults = (document.getElementById('__FIREBASE_DEFAULTS__') as any)?.textContent
    ? JSON.parse((document.getElementById('__FIREBASE_DEFAULTS__') as any).textContent)
    : {};

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || DEFAULTS.projectId;
  
  if (!projectId) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        "FIREBASE CONFIG WARNING: projectId no disponible. El cliente de Firestore no se inicializará. La aplicación usará fallback por API si está configurado."
      );
    }
  } else {
    const firebaseConfig: Record<string, string> = { projectId };
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || DEFAULTS.apiKey;
    const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID || DEFAULTS.appId;
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || DEFAULTS.authDomain;
    
    if (apiKey) firebaseConfig.apiKey = apiKey;
    if (appId) firebaseConfig.appId = appId;
    if (authDomain) firebaseConfig.authDomain = authDomain;

    // Initialize Firebase App
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

    // Initialize Firestore with robust settings (v11.9.0+)
    // Using initializeFirestore is key for applying these settings.
    try {
      db = getFirestore(app);
      // This is a re-initialization with new settings, which is okay.
      db = initializeFirestore(app, {
        experimentalForceLongPolling: true,
        useFetchStreams: false,
      });

      // Enable offline persistence with IndexedDB.
      enableIndexedDbPersistence(db, { forceOwnership: true })
        .catch((err) => {
          if (err.code === 'failed-precondition') {
            console.warn('Firestore persistence failed: Multiple tabs open. Some features may be offline-only in one tab.');
          } else if (err.code === 'unimplemented') {
            console.warn('Firestore persistence not available in this browser.');
          }
        });
    } catch (e) {
      console.error("Failed to initialize Firestore with hardened settings:", e);
      db = null; // Ensure db is null if initialization fails
    }
  }
}

/**
 * Provides a way for components to gracefully handle cases where
 * Firestore client fails to initialize (e.g., missing config).
 * @returns The Firestore instance or null.
 */
export function getDbOrNull(): Firestore | null {
  return db;
}


// --- Connectivity utilities ---

/**
 * Manually forces a reconnection attempt to the Firestore backend.
 * This should only be called on the client.
 */
export async function forceReconnect(): Promise<void> {
  if (db) {
    console.log("Attempting to reconnect to Firestore...");
    try {
      await disableNetwork(db);
      await enableNetwork(db);
      console.log("Reconnection attempt finished.");
    } catch (e) {
      console.error("Error during reconnection attempt:", e);
    }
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
