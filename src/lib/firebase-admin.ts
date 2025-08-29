// src/lib/firebase-admin.ts
import { getApps, initializeApp, applicationDefault, cert, App } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

let _app: App | null = null;
let _db: Firestore | null = null;
let _adminIsDegraded = false;
let _initPromise: Promise<void> | null = null;
let _resolvedProjectId: string | null = null;

function initializeAdmin() {
  // Prevent multiple initialization attempts
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    try {
      const saKey = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;

      if (!saKey) {
        console.warn("Firebase Admin SDK: Service account key (FIREBASE_SERVICE_ACCOUNT_BASE64 or GOOGLE_APPLICATION_CREDENTIALS_JSON) is not set. Entering degraded mode.");
        _adminIsDegraded = true;
        return;
      }
      
      const serviceAccount = JSON.parse(Buffer.from(saKey, 'base64').toString('ascii'));
      
      _resolvedProjectId = serviceAccount.project_id || process.env.FIREBASE_PROJECT_ID || null;

      if (!_resolvedProjectId) {
         console.warn("Firebase Admin SDK: Project ID is missing in both service account and FIREBASE_PROJECT_ID env var. Entering degraded mode.");
         _adminIsDegraded = true;
         return;
      }

      if (getApps().length === 0) {
        _app = initializeApp({
          credential: cert(serviceAccount),
          projectId: _resolvedProjectId,
        });
      } else {
        _app = getApps()[0];
      }
      
      const db = getFirestore(_app);
      // Ping the database to check connectivity/credentials
      await db.listCollections(); 
      _db = db;
      console.log("Firebase Admin SDK initialized successfully.");
    } catch (error: any) {
      const message = String(error?.message || '');
      if (
          message.includes('Could not refresh access token') || 
          message.includes('Getting metadata from plugin failed') ||
          message.includes('UNAVAILABLE') ||
          message.includes('Failed to parse service account')
      ) {
        console.warn("Firebase Admin SDK failed to initialize due to credential/network issues. Entering degraded mode.", message);
        _adminIsDegraded = true;
        _db = null; // Ensure db is null
      } else {
         console.error("An unexpected error occurred during Firebase Admin SDK initialization:", error);
         _adminIsDegraded = true;
         _db = null;
         // Do not re-throw unexpected errors, just enter degraded mode.
      }
    }
  })();

  return _initPromise;
}

/**
 * Gets the Firestore Admin instance. Returns null if initialization failed and the
 * SDK is in a degraded state.
 */
export async function getAdminDb(): Promise<Firestore | null> {
  await initializeAdmin();
  return _db;
}

/**
 * Checks if the Firebase Admin SDK is running in a degraded state due to
 * initialization failures.
 */
export function isAdminDegraded(): boolean {
  // We need to trigger initialization to know if we are degraded.
  // The promise ensures it only runs once.
  if (!_initPromise) initializeAdmin();
  return _adminIsDegraded;
}

/**
 * Returns the project ID resolved during initialization, or null if it could not be resolved.
 */
export function getResolvedProjectId(): string | null {
    if (!_initPromise) initializeAdmin();
    return _resolvedProjectId;
}
