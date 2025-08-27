// src/app/api/ventas/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { serverTimestamp } from 'firebase-admin/firestore';
import { PresupuestoMensual } from '@/lib/schemas';
import { ymToId } from '@/lib/utils/ids';

export const dynamic = 'force-dynamic'; // force dynamic behavior


// GET handler to fetch monthly sales summaries
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 12;

    if (isNaN(limit) || limit <= 0) {
        return NextResponse.json({ error: 'Invalid limit parameter' }, { status: 400 });
    }

    const snapshot = await adminDb
        .collection('presupuestoMensual')
        .orderBy('yearMonth', 'desc')
        .limit(limit)
        .get();
    
    const budgets = snapshot.docs.map(doc => doc.data() as PresupuestoMensual);
    
    return NextResponse.json(budgets);

  } catch (error: any) {
    console.error('Error fetching sales summaries:', error);
    return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
  }
}


// POST handler to save sales for a given month
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { ym, ventas } = body;
    const ymId = ymToId(ym);

    if (!ymId || typeof ventas !== 'number' || ventas < 0) {
      return NextResponse.json({ error: 'Invalid request body: ym (string) and a positive ventas (number) are required.' }, { status: 400 });
    }
    
    const settingsDoc = await adminDb.collection('settings').doc('global').get();
    const settings = settingsDoc.exists ? settingsDoc.data() : { porcentajeComprasSobreVentas: 0.8 };

    const budgetRef = adminDb.collection('presupuestoMensual').doc(ymId);

    const presupuestoCompras = ventas * (settings?.porcentajeComprasSobreVentas || 0.8);
    
    const dataToSave: Partial<PresupuestoMensual> = {
      yearMonth: ymId,
      ventas,
      presupuestoCompras,
      actualizadoAt: serverTimestamp() as any,
    };
    
    await budgetRef.set(dataToSave, { merge: true });

    return NextResponse.json({ ok: true, message: `Ventas para ${ymId} guardadas.` });
  } catch (error: any) {
    console.error('Error saving sales:', error);
    return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
  }
}
