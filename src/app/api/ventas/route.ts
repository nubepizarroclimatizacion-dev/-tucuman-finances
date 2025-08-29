import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const ym = url.searchParams.get('ym'); // YYYY-MM
  
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) {
    return NextResponse.json({ error: 'Missing or invalid ym parameter. Use YYYY-MM format.' }, { status: 400 });
  }

  try {
    const snap = await adminDb.collection('presupuestoMensual').doc(ym).get();
    const data = snap.exists ? snap.data() : { ventas: 0 };
    return NextResponse.json({ ym, ventas: data?.ventas ?? 0 });
  } catch (e: any) {
    console.error(`[API Ventas GET] Error fetching for ${ym}:`, e.message);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ym, ventas } = body;

    if (!ym || typeof ventas !== 'number' || !/^\d{4}-\d{2}$/.test(ym)) {
      return NextResponse.json({ error: 'Invalid body. Required: { ym: "YYYY-MM", ventas: number }' }, { status: 400 });
    }

    const docRef = adminDb.collection('presupuestoMensual').doc(ym);
    const docSnap = await docRef.get();

    if (docSnap.exists) {
        await docRef.update({
            ventas,
            updatedAt: FieldValue.serverTimestamp(),
        });
    } else {
        await docRef.set({
            yearMonth: ym, // Also store the yearMonth in the doc
            ventas,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
    }
    
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error(`[API Ventas POST] Error saving:`, e.message);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
