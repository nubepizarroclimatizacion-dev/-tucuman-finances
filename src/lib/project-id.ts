// src/lib/project-id.ts
export function resolveProjectId(): string {
  const env = process.env;

  // 1) Variables estándar de GCP/Firebase Studio
  if (env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) return env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
  if (env.GCLOUD_PROJECT) return env.GCLOUD_PROJECT!;
  if (env.GOOGLE_CLOUD_PROJECT) return env.GOOGLE_CLOUD_PROJECT!;

  // 2) FIREBASE_CONFIG (JSON string) – usado por Hosting/Functions/Studio
  if (env.FIREBASE_CONFIG) {
    try { 
      const config = JSON.parse(env.FIREBASE_CONFIG);
      if (config.projectId) return config.projectId as string;
    } catch {}
  }
  
  // This check is for server-side environments where __FIREBASE_DEFAULTS__ might be set
  if (env.__FIREBASE_DEFAULTS__) {
    try { 
       const defaults = JSON.parse(env.__FIREBASE_DEFAULTS__);
       if (defaults.projectId) return defaults.projectId as string;
    } catch {}
  }

  throw new Error(
    "PROJECT_ID_MISSING: No se pudo resolver el Project ID de Firebase. Defina NEXT_PUBLIC_FIREBASE_PROJECT_ID o asegúrese de que el entorno (GCP, Firebase Hosting) provea una variable de configuración estándar (GCLOUD_PROJECT, FIREBASE_CONFIG)."
  );
}
