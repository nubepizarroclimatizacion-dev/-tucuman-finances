// IMPORTANT: This file is server-only and should not be included in client-side code.
import 'server-only';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

let app: App;

// The service account is automatically provided in the Firebase Hosting environment.
// For local development, it's read from the FIREBASE_SERVICE_ACCOUNT_BASE64 env var.
if (getApps().length === 0) {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
      ? JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('ascii'))
      : undefined;

    app = initializeApp({
        credential: serviceAccount ? cert(serviceAccount) : undefined,
    });
} else {
    app = getApps()[0];
}

const adminDb = getFirestore(app);

export { adminDb };
