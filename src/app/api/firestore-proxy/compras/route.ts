// src/app/api/firestore-proxy/compras/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { Timestamp } from 'firebase-admin/firestore';
import { Presupuesto } from '@/lib/schemas';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ym = searchParams.get('ym'); // YYYY-MM
    const soloAut = searchParams.get('soloAut') === 'true';

    if (!ym) {
      return NextResponse.json({ error: 'Missing ym parameter' }, { status: 400 });
    }

    const monthDate = parseISO(`${ym}-01T12:00:00.000Z`);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthDate);

    let comprasQuery: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = adminDb
      .collection('presupuestos')
      .where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart))
      .where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd));

    if (soloAut) {
        // Firestore Admin SDK does not support 'in' with multiple different fields.
        // We fetch authorized and then can filter more if needed or do separate queries.
        // For this proxy, let's keep it simple and just query for AUTORIZADO.
        // A more complex query might require merging results from two queries.
         comprasQuery = comprasQuery.where('autorizacion', '==', 'AUTORIZADO');
    }

    const snapshot = await comprasQuery.get();
    
    const totalCompras = snapshot.docs.reduce((sum, doc) => {
        const data = doc.data() as Presupuesto;
        
        // Additional client-side-like filtering if needed for complex 'OR' cases
        if (soloAut && data.autorizacion !== 'AUTORIZADO' && data.estado !== 'FACTURADO') {
            return sum;
        }

        return sum + (data.importeTotal || 0);
    }, 0);


    return NextResponse.json({ total: totalCompras });
  } catch (error) {
    console.error('Error in compras proxy:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

    