"use client";

import { initializeApp, getApps, getApp, FirebaseOptions } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const cfg: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

if (typeof window !== 'undefined' && !cfg.projectId) {
  // Evitar ruidos de consola: muestra un mensaje claro sólo una vez.
  // La app seguirá funcionando para páginas que no lean Firestore desde el cliente.
  console.error('FIREBASE WEB CONFIG ERROR: falta NEXT_PUBLIC_FIREBASE_PROJECT_ID');
}

const app = getApps().length ? getApp() : initializeApp(cfg);
export const db = (typeof window !== 'undefined' && cfg.projectId) ? getFirestore(app) : null;
