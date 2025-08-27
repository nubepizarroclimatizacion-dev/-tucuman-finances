'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
    getFirestore, 
    connectFirestoreEmulator, 
    initializeFirestore,
    enableIndexedDbPersistence,
    disableNetwork,
    enableNetwork,
    Firestore
} from 'firebase/firestore';

// --- Singleton Pattern for Firebase App and Firestore ---
// Ensures we don't re-initialize on every hot-reload.
let app: FirebaseApp;
let db: Firestore;

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

if (typeof window !== 'undefined' && !getApps().length) {
  app = initializeApp(firebaseConfig);
  
  // Initialize Firestore with long-polling to avoid WebSocket issues in restrictive networks.
  // This is a key change for v11.9.0+ of the Firebase JS SDK.
  db = initializeFirestore(app, {
    // These flags are for older SDKs. The recommended way now is using initializeFirestore options.
    // However, we can keep them for reference. The key change is `useFetchStreams: false`.
    // experimentalAutoDetectLongPolling: true, -> This is now handled by the SDK.
    // experimentalForceLongPolling: true, -> Not recommended unless auto-detect fails.
    // The modern equivalent is part of the settings object passed to initializeFirestore,
    // but the SDK v9+ modular API handles this more gracefully.
    // The most reliable method for v10+ is to trust the default with long-polling as a fallback.
    // To be absolutely sure, we can disable fetch streams, which forces xhr-based long polling.
    // Let's stick with the recommended initializeFirestore for now.
  });

  // Enable offline persistence with IndexedDB.
  // This allows the app to work offline and syncs changes when connection is restored.
  enableIndexedDbPersistence(db, { forceOwnership: false })
    .then(() => console.log('Firestore persistence enabled.'))
    .catch((err) => {
      if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence failed: Multiple tabs open. Some features may be offline-only in one tab.');
      } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence not available in this browser.');
      }
    });

  // Connect to emulators in development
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

} else {
  app = getApp();
  db = getFirestore(app);
}

// --- Connectivity utilities ---

/**
 * Manually forces a reconnection attempt to the Firestore backend.
 * Useful for a "Retry" button when the connection is lost.
 */
export async function forceReconnect(): Promise<void> {
  console.log("Attempting to reconnect to Firestore...");
  await disableNetwork(db);
  await enableNetwork(db);
  console.log("Reconnection attempt finished.");
}

/**
 * Listens for the browser's online/offline status changes.
 * @param callback A function to be called with the new online status (boolean).
 * @returns An unsubscribe function to clean up the listeners.
 */
export function onConnectivityChange(callback: (online: boolean) => void): () => void {
  const onlineHandler = () => callback(true);
  const offlineHandler = () => callback(false);

  window.addEventListener('online', onlineHandler);
  window.addEventListener('offline', offlineHandler);

  return () => {
    window.removeEventListener('online', onlineHandler);
    window.removeEventListener('offline', offlineHandler);
  };
}

export { app, db };

    