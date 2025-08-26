// IMPORTANT: This file is server-only and should not be included in client-side code.
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Create a .env.local file in your project root and add these variables.
// Make sure to base64-encode your service account JSON before adding it.
// e.g., `cat your-service-account-file.json | base64`
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
  ? JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('ascii'))
  : undefined;

if (!getApps().length) {
  initializeApp({
    credential: serviceAccount ? cert(serviceAccount) : undefined,
  });
}

const adminDb = getFirestore();

export { adminDb };
