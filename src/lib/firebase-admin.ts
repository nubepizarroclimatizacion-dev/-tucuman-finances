// src/lib/firebase-admin.ts
import { getApps, initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { ensureFirebaserc } from "./project-id";

let _db: FirebaseFirestore.Firestore | null = null;

export async function getAdminDb() {
  if (_db) return _db;

  const projectId = await ensureFirebaserc();

  const credential = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
    ? cert(JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('ascii')))
    : applicationDefault();

  const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential, projectId });

  _db = getFirestore(app);
  return _db!;
}
