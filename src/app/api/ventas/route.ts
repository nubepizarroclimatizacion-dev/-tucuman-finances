// src/app/api/ventas/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { serverTimestamp } from 'firebase-admin/firestore';
import { PresupuestoMensual, SettingsGlobal } from '@/lib/schemas';

// GET handler to fetch sales for a given month
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ym = searchParams.get('ym'); // YYYY-MM

    if (!ym) {
      return NextResponse.json({ error: 'Missing ym parameter' }, { status: 400 });
    }

    const budgetDoc = await adminDb.collection('presupuestoMensual').doc(ym).get();

    if (!budgetDoc.exists) {
      return NextResponse.json(null);
    }

    const data = budgetDoc.data() as PresupuestoMensual;
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching ventas via proxy:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST handler to save sales for a given month
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { ym, ventas } = body;

    if (!ym || typeof ventas !== 'number') {
      return NextResponse.json({ error: 'Invalid request body: ym (string) and ventas (number) are required.' }, { status: 400 });
    }
    
    // Fetch global settings to get the percentage
    const settingsDoc = await adminDb.collection('settings').doc('global').get();
    if (!settingsDoc.exists) {
        return NextResponse.json({ error: 'Global settings not found. Please initialize them first.' }, { status: 500 });
    }
    const settings = settingsDoc.data() as SettingsGlobal;

    const budgetRef = adminDb.collection('presupuestoMensual').doc(ym);
    const existingDoc = await budgetRef.get();
    const existingData = existingDoc.exists ? existingDoc.data() as Partial<PresupuestoMensual> : {};

    // Recalculate budget based on new sales
    const presupuestoCompras = ventas * settings.porcentajeComprasSobreVentas;
    const usadoCompromisos = existingData.usadoCompromisos || 0;
    const usadoProyeccionCompras = existingData.usadoProyeccionCompras || 0;
    const disponibleCompras = presupuestoCompras - (usadoCompromisos + usadoProyeccionCompras);

    const dataToSave: Partial<PresupuestoMensual> = {
      yearMonth: ym,
      ventas,
      presupuestoCompras,
      disponibleCompras,
      actualizadoAt: serverTimestamp() as any,
    };
    
    // Use set with merge to create or update the document
    await budgetRef.set(dataToSave, { merge: true });

    return NextResponse.json({ ok: true, message: `Ventas para ${ym} guardadas.` });
  } catch (error: any) {
    console.error('Error saving ventas via proxy:', error);
    return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
  }
}
