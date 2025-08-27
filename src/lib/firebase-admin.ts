// src/lib/firebase-admin.ts
import { getApps, initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { resolveProjectId } from "./project-id";

let _db: FirebaseFirestore.Firestore | null = null;

export function getAdminDb() {
  if (_db) return _db;
  
  try {
    const projectId = resolveProjectId();

    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 
        ? Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('ascii')
        : null;

    const credential = serviceAccountString
      ? cert(JSON.parse(serviceAccountString))
      : applicationDefault();

    const app = getApps().length
      ? getApps()[0]
      : initializeApp({ credential, projectId });

    _db = getFirestore(app);
    return _db!;

  } catch(e) {
    console.error("FATAL: Could not initialize Firebase Admin SDK.", e);
    // Re-throw the error to make it clear that the server cannot function without this.
    throw new Error(`Failed to initialize Firebase Admin: ${(e as Error).message}`);
  }
}
