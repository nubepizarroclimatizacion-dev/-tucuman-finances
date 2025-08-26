// Use tsx src/lib/seed.ts to run this script
import 'dotenv/config';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

console.log('Starting Firestore seeding script...');

// Ensure service account is configured
const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
if (!serviceAccountKey) {
  console.error(
    'Error: FIREBASE_SERVICE_ACCOUNT_BASE64 environment variable is not set.'
  );
  console.error(
    'Please encode your service account JSON key to Base64 and set it as an environment variable.'
  );
  process.exit(1);
}

try {
  const serviceAccount = JSON.parse(
    Buffer.from(serviceAccountKey, 'base64').toString('ascii')
  );

  if (!getApps().length) {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }
} catch (e) {
  console.error('Failed to parse or initialize Firebase Admin SDK:', e);
  process.exit(1);
}

const db = getFirestore();
const now = Timestamp.now();

const settingsData = {
  opcionesCondicionPago: [
    '0 DÍAS', '7 DÍAS', '15 DÍAS', '15/30 DÍAS', '30 DÍAS', '45 DÍAS',
    '30/45 DÍAS', '30/60 DÍAS', '30/45/60 DÍAS', '30/60/90 DÍAS',
    '30/60/90/120 DÍAS', '30/60/90/120/150/180 DÍAS', '60 DÍAS',
    '60/90 DÍAS', '60/90/120 DÍAS', '90 DÍAS', '45/60/90 DÍAS',
  ],
  opcionesEstado: ['COTIZANDO', 'PENDIENTE DE FACTURAR', 'FACTURADO'],
  opcionesPrioridad: ['URGENTE', 'NORMAL'],
  opcionesAutorizacion: ['AUTORIZADO', 'NEGOCIAR PLAZOS', 'NO AUTORIZADO'],
  semanaInicio: 'saturday',
  etiquetaSemana: 'rango',
  porcentajeComprasSobreVentas: 0.7,
  timezone: 'America/Argentina/Tucuman',
  presupuestoRestaPagadoEnVezDePlan: false,
  creadoAt: now,
  actualizadoAt: now,
};

const proveedoresData = [
  {
    nombre: 'Proveedor Demo A',
    activo: true,
    creadoAt: now,
    actualizadoAt: now,
  },
  {
    nombre: 'Proveedor Demo B',
    activo: true,
    creadoAt: now,
    actualizadoAt: now,
  },
  {
    nombre: 'Proveedor Demo C (Inactivo)',
    activo: false,
    creadoAt: now,
    actualizadoAt: now,
  },
];

async function seedDatabase() {
  try {
    console.log('Seeding settings/global...');
    const settingsRef = db.collection('settings').doc('global');
    await settingsRef.set(settingsData, { merge: true });
    console.log('✓ settings/global seeded successfully.');

    console.log('Seeding proveedores...');
    const proveedoresBatch = db.batch();
    for (const proveedor of proveedoresData) {
      // Use provider name to create a predictable ID
      const proveedorId = proveedor.nombre.toLowerCase().replace(/\s+/g, '-');
      const proveedorRef = db.collection('proveedores').doc(proveedorId);
      proveedoresBatch.set(proveedorRef, proveedor, { merge: true });
    }
    await proveedoresBatch.commit();
    console.log(`✓ ${proveedoresData.length} proveedores seeded successfully.`);

    console.log('Database seeding completed.');
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

seedDatabase();
