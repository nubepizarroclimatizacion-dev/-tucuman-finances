// src/lib/firebase-admin.ts
import { getApps, initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";
import { ensureFirebaserc } from "./project-id";

let _db: Firestore | null = null;
let _adminIsDegraded = false;
let _initPromise: Promise<void> | null = null;


async function initializeAdmin() {
  if (_db) return; // Already initialized
  try {
    const projectId = await ensureFirebaserc();

    const credential = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
      ? cert(JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('ascii')))
      : applicationDefault();
      
    const app = getApps().length
      ? getApps()[0]
      : initializeApp({ credential, projectId });

    const db = getFirestore(app);
    // Ping the database to check connectivity/credentials
    await db.listCollections(); 
    _db = db;
    console.log("Firebase Admin SDK initialized successfully.");
  } catch (error: any) {
    const message = String(error?.message || '');
    if (
        message.includes('Could not refresh access token') || 
        message.includes('Getting metadata from plugin failed') ||
        message.includes('UNAVAILABLE')
    ) {
      console.warn("Firebase Admin SDK failed to initialize due to credential/network issues. Entering degraded mode.", message);
      _adminIsDegraded = true;
      _db = null; // Ensure db is null
    } else {
       console.error("An unexpected error occurred during Firebase Admin SDK initialization:", error);
       _adminIsDegraded = true;
       _db = null;
       // Re-throw unexpected errors
       throw error;
    }
  }
}

/**
 * Gets the Firestore Admin instance. Returns null if initialization failed and the
 * SDK is in a degraded state.
 */
export async function getAdminDb(): Promise<Firestore | null> {
  // Use a promise to prevent multiple initialization attempts
  if (!_initPromise) {
    _initPromise = initializeAdmin();
  }
  await _initPromise;
  return _db;
}

/**
 * Checks if the Firebase Admin SDK is running in a degraded state due to
 * initialization failures.
 */
export function isAdminDegraded(): boolean {
  return _adminIsDegraded;
}
