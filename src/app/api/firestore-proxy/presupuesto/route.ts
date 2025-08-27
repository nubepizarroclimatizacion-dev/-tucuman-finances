// src/app/api/firestore-proxy/presupuesto/route.ts
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { Timestamp } from 'firebase-admin/firestore';
import { PresupuestoMensual, CompromisoDiario, Presupuesto, SettingsGlobal } from '@/lib/schemas';

async function fetchVentas(ym: string): Promise<number> {
    const doc = await adminDb.collection('presupuestoMensual').doc(ym).get();
    return doc.exists ? (doc.data() as PresupuestoMensual).ventas : 0;
}

async function fetchCompromisos(monthStart: Date, monthEnd: Date): Promise<number> {
    const snapshot = await adminDb
        .collection('compromisosDiarios')
        .where('dateTS', '>=', Timestamp.fromDate(monthStart))
        .where('dateTS', '<=', Timestamp.fromDate(monthEnd))
        .get();
    return snapshot.docs.reduce((sum, doc) => sum + (doc.data() as CompromisoDiario).plan, 0);
}

async function fetchCompras(monthStart: Date, monthEnd: Date, soloAut: boolean): Promise<number> {
    let query: FirebaseFirestore.Query = adminDb
        .collection('presupuestos')
        .where('fechaPedidoTS', '>=', Timestamp.fromDate(monthStart))
        .where('fechaPedidoTS', '<=', Timestamp.fromDate(monthEnd));

    if (soloAut) {
        // This is a simplification. A full solution for OR queries is more complex.
        query = query.where('autorizacion', '==', 'AUTORIZADO');
    }
    
    const snapshot = await query.get();
    return snapshot.docs.reduce((sum, doc) => sum + (doc.data() as Presupuesto).importeTotal, 0);
}

async function fetchSettings(): Promise<Partial<SettingsGlobal>> {
    const doc = await adminDb.collection('settings').doc('global').get();
    return doc.exists ? (doc.data() as SettingsGlobal) : { porcentajeComprasSobreVentas: 0.8 };
}


export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ym = searchParams.get('ym');
    const soloAut = searchParams.get('soloAut') === 'true';

    if (!ym) {
      return NextResponse.json({ error: 'Missing ym parameter' }, { status: 400 });
    }

    const monthDate = parseISO(`${ym}-01T12:00:00.000Z`);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthDate);

    const [ventasMes, compromisosMes, comprasMes, settings] = await Promise.all([
        fetchVentas(ym),
        fetchCompromisos(monthStart, monthEnd),
        fetchCompras(monthStart, monthEnd, soloAut),
        fetchSettings()
    ]);
    
    const porcentaje = settings.porcentajeComprasSobreVentas || 0.8;
    const presupuestoBruto = ventasMes * porcentaje;
    const disponible = presupuestoBruto - compromisosMes;
    const saldoFinal = disponible - comprasMes;

    return NextResponse.json({
        ventasMes,
        porcentaje,
        presupuestoBruto,
        compromisosMes,
        comprasMes,
        disponible,
        saldoFinal,
    });

  } catch (error) {
    console.error('Error in presupuesto proxy:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

    