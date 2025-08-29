import { getApps, initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Detección de projectId desde varias fuentes
function detectProjectId(): string {
  const fromEnv = process.env.GCLOUD_PROJECT
    || (process.env.FIREBASE_CONFIG && (() => { try { return JSON.parse(process.env.FIREBASE_CONFIG!).projectId; } catch { return undefined; } })())
    || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    || process.env.FIREBASE_PROJECT_ID
    || process.env.GOOGLE_CLOUD_PROJECT;
  if (!fromEnv) throw new Error('FIREBASE CONFIG ERROR: Falta projectId.');
  return fromEnv;
}

function initAdmin() {
  if (getApps().length) return;

  const projectId = detectProjectId();

  // Soporte para credenciales:
  // 1) GOOGLE_APPLICATION_CREDENTIALS (ADC)
  // 2) FIREBASE_SERVICE_ACCOUNT_BASE64 (JSON base64)
  const base64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;

  try {
    if (base64) {
      const json = JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
      initializeApp({ credential: cert(json), projectId });
    } else {
      // ADC (Cloud Workstations/Studio) o local con gcloud auth application-default login
      initializeApp({ credential: applicationDefault(), projectId });
    }
  } catch (e: any) {
     console.error("Failed to initialize Firebase Admin SDK:", e.message);
     // This allows the app to continue in a degraded state if admin SDK fails.
  }
}

initAdmin();

let db: any;
try {
  db = getFirestore();
} catch (e: any) {
  console.error("Failed to get Firestore instance. Admin SDK might not be initialized.", e.message);
  db = null; // Ensure db is null if it fails
}

export const adminDb = db;
