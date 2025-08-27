// src/app/api/seed-settings/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';

export async function POST() {
  try {
    const settingsRef = adminDb.collection('settings').doc('global');
    const now = Timestamp.now();

    const settingsData = {
        opcionesCondicionPago: [
            "0 DIAS","7 DIAS","15 DIAS","15/30 DIAS","30 DIAS","45 DIAS",
            "30/45 DIAS","30/60 DIAS","30/45/60 DIAS","30/60/90 DIAS",
            "30/60/90/120 DIAS","30/60/90/120/150/180 DIAS",
            "60 DIAS","60/90 DIAS","60/90/120 DIAS","90 DIAS","45/60/90 DIAS"
        ],
        opcionesEstado: ["COTIZANDO","PENDIENTE DE FACTURAR","FACTURADO"],
        opcionesPrioridad: ["URGENTE","NORMAL"],
        opcionesAutorizacion: ["AUTORIZADO","NEGOCIAR PLAZOS","NO AUTORIZADO"],
        porcentajeComprasSobreVentas: 0.80,
        semanaInicio: "saturday",
        etiquetaSemana: "rango",
        timezone: "America/Argentina/Tucuman",
        presupuestoRestaPagadoEnVezDePlan: false,
        actualizadoAt: now,
    };
    
    const doc = await settingsRef.get();
    if (!doc.exists) {
        await settingsRef.set({ ...settingsData, creadoAt: now });
    } else {
        await settingsRef.set(settingsData, { merge: true });
    }

    return NextResponse.json({ ok: true, message: 'Settings initialized successfully.' });
  } catch (error: any) {
    console.error('Error seeding settings:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

    