// src/app/api/firestore-proxy/compromisos/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { Timestamp } from 'firebase-admin/firestore';
import { CompromisoDiario } from '@/lib/schemas';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ym = searchParams.get('ym'); // YYYY-MM

    if (!ym) {
      return NextResponse.json({ error: 'Missing ym parameter' }, { status: 400 });
    }

    const monthDate = parseISO(`${ym}-01T12:00:00.000Z`);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthDate);

    const compromisosQuery = adminDb
      .collection('compromisosDiarios')
      .where('dateTS', '>=', Timestamp.fromDate(monthStart))
      .where('dateTS', '<=', Timestamp.fromDate(monthEnd));

    const snapshot = await compromisosQuery.get();
    
    const totalPlan = snapshot.docs.reduce((sum, doc) => {
        const data = doc.data() as CompromisoDiario;
        return sum + (data.plan || 0);
    }, 0);
    
    const totalPagado = snapshot.docs.reduce((sum, doc) => {
        const data = doc.data() as CompromisoDiario;
        return sum + (data.pagado || 0);
    }, 0);

    return NextResponse.json({ totalPlan, totalPagado });
  } catch (error) {
    console.error('Error in compromisos proxy:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

    