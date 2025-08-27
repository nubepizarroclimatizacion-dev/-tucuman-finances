// src/lib/project-id.ts
import fs from "node:fs";
import path from "node:path";

function readJsonSafe(p: string): any | null {
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {}
  return null;
}

export function resolveProjectId(): string {
  const env = process.env;

  // 1) Envs típicas
  if (env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) return env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
  if (env.GCLOUD_PROJECT) return env.GCLOUD_PROJECT!;
  if (env.GOOGLE_CLOUD_PROJECT) return env.GOOGLE_CLOUD_PROJECT!;

  // 2) FIREBASE_CONFIG / __FIREBASE_DEFAULTS__
  try {
    if (env.FIREBASE_CONFIG) {
      const j = JSON.parse(env.FIREBASE_CONFIG);
      if (j?.projectId) return j.projectId;
    }
  } catch {}
  try {
    if (env.__FIREBASE_DEFAULTS__) {
      const j = JSON.parse(env.__FIREBASE_DEFAULTS__);
      if (j?.projectId) return j.projectId;
    }
  } catch {}

  // 3) Fallbacks de archivos locales (Studio clona estos archivos)
  //    - .firebaserc: { "projects": { "default": "<id>", ... } }
  //    - firebase.json: { "projects": { "default": "<id>" } } o hosting site con id
  const root = process.cwd();
  const firebaserc = readJsonSafe(path.join(root, ".firebaserc"));
  if (firebaserc?.projects?.default) return firebaserc.projects.default;

  const firebaseJson = readJsonSafe(path.join(root, "firebase.json"));
  if (firebaseJson?.projects?.default) return firebaseJson.projects.default;
  if (firebaseJson?.projectId) return firebaseJson.projectId;

  // 4) Si no se pudo, error explícito
  throw new Error(
    "PROJECT_ID_MISSING: No se pudo resolver el Project ID. Definí NEXT_PUBLIC_FIREBASE_PROJECT_ID o asegurá .firebaserc/firebase.json con 'projects.default'."
  );
}
