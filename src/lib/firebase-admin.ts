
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
      const saKey = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
      const explicitProjectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
      
      let credential;
      let projectId = explicitProjectId;

      if (saKey) {
        const serviceAccount = JSON.parse(
            saKey.startsWith('{') ? saKey : Buffer.from(saKey, 'base64').toString('ascii')
        );
        credential = cert(serviceAccount);
        if (!projectId) {
            projectId = serviceAccount.project_id;
        }
      } else {
        // Use Application Default Credentials, which works in many GCP environments automatically.
        credential = applicationDefault();
      }
      
      if (!projectId) {
         const config = process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG) : {};
         projectId = config.projectId;
      }
      
      if (!projectId) {
        console.warn("Firebase Admin SDK: Project ID could not be resolved. Entering degraded mode.");
        _adminIsDegraded = true;
        return;
      }

      _resolvedProjectId = projectId;

      if (getApps().length === 0) {
        _app = initializeApp({ credential, projectId });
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
      // Catch common credential and connectivity errors
      if (
          message.includes('Could not refresh access token') || 
          message.includes('Getting metadata from plugin failed') ||
          message.includes('UNAVAILABLE') ||
          message.includes('Failed to parse service account') ||
          message.includes('Error getting access token')
      ) {
        console.warn("Firebase Admin SDK failed to initialize due to credential/network issues. Entering degraded mode.", message);
        _adminIsDegraded = true;
        _db = null; // Ensure db is null
      } else {
         console.error("An unexpected error occurred during Firebase Admin SDK initialization:", error);
         _adminIsDegraded = true;
         _db = null;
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
