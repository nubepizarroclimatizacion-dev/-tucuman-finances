// src/lib/project-id.ts
import fs from "node:fs";
import path from "node:path";
import http from "node:http";

function readJsonSafe(p: string): any | null {
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {}
  return null;
}

function tryMetadataServer(): Promise<string | null> {
  // Intento contra metadata server en entornos GCP/Workstations
  const urls = [
    "http://metadata.google.internal/computeMetadata/v1/project/project-id",
    "http://metadata/computeMetadata/v1/project/project-id",
  ];
  return new Promise((resolve) => {
    let done = false;
    const tryOne = (i: number) => {
      if (i >= urls.length || done) return resolve(null);
      const req = http.request(urls[i], {
        method: "GET",
        headers: { "Metadata-Flavor": "Google" },
        timeout: 200, // Short timeout
      }, (res) => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          let data = "";
          res.on("data", (c) => (data += c));
          res.on("end", () => { done = true; resolve(data.trim()); });
        } else {
          tryOne(i + 1);
        }
      });
      req.on("error", () => tryOne(i + 1));
      req.on("timeout", () => req.destroy());
      req.end();
    };
    tryOne(0);
  });
}

export async function resolveProjectId(): Promise<string> {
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

  // 3) Archivos locales
  const root = process.cwd();
  const firebaserc = readJsonSafe(path.join(root, ".firebaserc"));
  if (firebaserc?.projects?.default) return firebaserc.projects.default;

  const firebaseJson = readJsonSafe(path.join(root, "firebase.json"));
  if (firebaseJson?.projects?.default) return firebaseJson.projects.default;
  if (firebaseJson?.projectId) return firebaseJson.projectId;

  // 4) Metadata server (GCP/Workstations)
  const meta = await tryMetadataServer();
  if (meta) return meta;

  throw new Error(
    "PROJECT_ID_MISSING: No se pudo resolver el Project ID desde envs, archivos ni metadata."
  );
}

/** Garantiza que .firebaserc exista con projects.default persistido. */
export async function ensureFirebaserc(): Promise<string> {
  const root = process.cwd();
  const p = path.join(root, ".firebaserc");
  const current = readJsonSafe(p);
  if (current?.projects?.default) return current.projects.default;

  const id = await resolveProjectId();
  const next = { projects: { default: id } };
  try {
    fs.writeFileSync(p, JSON.stringify(next, null, 2));
    console.log(`Project ID "${id}" persistido en .firebaserc`);
  } catch (e) {
    console.warn(`No se pudo escribir .firebaserc: ${e}`);
  }
  return id;
}
