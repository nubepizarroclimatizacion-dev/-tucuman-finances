// src/lib/firebase-admin.ts
import { getApps, initializeApp, applicationDefault, cert, App } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

// This is a stateful, lazy-initialized module.
let _app: App | null = null;
let _db: Firestore | null = null;
let _adminIsDegraded = false;
let _initPromise: Promise<void> | null = null;
let _resolvedProjectId: string | null = null;

/**
 * Initializes the Firebase Admin SDK. This function is designed to be called
 * internally and ensures that initialization only happens once.
 */
function initializeAdmin() {
  // Prevent multiple initialization attempts by returning the existing promise.
  if (_initPromise) {
    return _initPromise;
  }

  _initPromise = (async () => {
    try {
      // Step 1: Resolve credentials. We only use the Service Account from env vars.
      const saKey = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
      
      // If no service account is found, enter degraded mode immediately.
      if (!saKey) {
        console.warn("Firebase Admin SDK: GOOGLE_APPLICATION_CREDENTIALS_JSON is not set. Entering degraded mode.");
        _adminIsDegraded = true;
        return;
      }
      
      const serviceAccount = JSON.parse(
          saKey.startsWith('{') ? saKey : Buffer.from(saKey, 'base64').toString('utf8')
      );
      const credential = cert(serviceAccount);
      
      // Step 2: Resolve Project ID.
      const explicitProjectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
      const projectId = serviceAccount.project_id || explicitProjectId;

      if (!projectId) {
        console.warn("Firebase Admin SDK: Project ID could not be resolved from SA or env. Entering degraded mode.");
        _adminIsDegraded = true;
        return;
      }
      _resolvedProjectId = projectId;
      
      // Step 3: Initialize the app if it doesn't exist.
      if (getApps().length === 0) {
        _app = initializeApp({ credential, projectId });
      } else {
        _app = getApps()[0];
      }

      // Step 4: Get Firestore and perform a "ping" to verify credentials.
      const db = getFirestore(_app);
      await db.listCollections(); // A lightweight operation to check connectivity and auth.
      _db = db;
      console.log("Firebase Admin SDK initialized successfully.");

    } catch (error: any) {
      const errorMessage = String(error?.message || '').toLowerCase();
      // Catch specific, common errors that indicate a non-recoverable config issue.
      if (
        errorMessage.includes('could not refresh access token') ||
        errorMessage.includes('metadata from plugin failed') ||
        errorMessage.includes('failed to parse service account') ||
        errorMessage.includes('error getting access token')
      ) {
        console.warn(`Firebase Admin SDK failed to initialize due to a credential issue: ${error.message}. Entering degraded mode.`);
      } else {
        console.error("An unexpected error occurred during Firebase Admin SDK initialization:", error);
      }
      _adminIsDegraded = true;
      _db = null; // Ensure db is null on failure.
    }
  })();

  return _initPromise;
}

/**
 * Gets the Firestore Admin instance. Returns null if initialization failed and the
 * SDK is in a degraded state. This is the primary function to be used by API routes.
 */
export async function getAdminDb(): Promise<Firestore | null> {
  // Ensure initialization has been attempted before returning the database instance.
  await initializeAdmin();
  return _db;
}

/**
 * Checks if the Firebase Admin SDK is running in a degraded state due to
 * initialization failures.
 */
export function isAdminDegraded(): boolean {
  // If initialization hasn't started, it's not degraded yet.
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
