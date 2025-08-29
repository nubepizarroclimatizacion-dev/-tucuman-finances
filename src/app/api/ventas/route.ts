import { NextResponse } from "next/server";
import { getAdminDb, isAdminDegraded } from "@/lib/firebase-admin";
import { ymToId } from "@/lib/utils/ids";
import { FieldValue } from "firebase-admin/firestore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?limit=12  -> últimos N meses
export async function GET(req: Request) {
  try {
    const db = await getAdminDb();
    
    if (!db || isAdminDegraded()) {
      return NextResponse.json({ ok: true, offline: true, items: [] });
    }

    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit") || 12);
    const ym = searchParams.get("ym");

    if (ym) {
      const ymId = ymToId(ym);
      if (!/^\d{4}-\d{2}$/.test(ymId)) {
        return NextResponse.json({ error: "Invalid yearMonth format. Use YYYY-MM." }, { status: 400 });
      }
      const doc = await db.collection("ventasMensuales").doc(ymId).get();
      if (!doc.exists) {
        return NextResponse.json({ ventas: 0 });
      }
      return NextResponse.json(doc.data());
    }

    const snap = await db
      .collection("presupuestoMensual")
      .orderBy("yearMonth", "desc")
      .limit(limit)
      .get();

    const items = snap.docs.map(d => d.data());
    return NextResponse.json({ ok: true, offline: false, items }, { headers: { "Cache-Control": "no-store" } });
  
  } catch (e: any) {
    console.error("[API /ventas GET] Error fetching sales summaries:", e);
    return NextResponse.json({ 
        ok: true, 
        offline: true, 
        items: [], 
        error: "No se pudo obtener el resumen de ventas. " + String(e?.message || e) 
    });
  }
}

// POST { ym: 'YYYY-MM', ventas: number }
export async function POST(req: Request) {
  try {
    const db = await getAdminDb();
    if (!db || isAdminDegraded()) {
        return NextResponse.json({ error: "El servidor no está disponible para procesar la solicitud." }, { status: 503 });
    }
    
    const body = await req.json();
    const ymId = ymToId(body?.yearMonth);
     if (!/^\d{4}-\d{2}$/.test(ymId)) {
      return NextResponse.json({ error: "Invalid yearMonth format. Use YYYY-MM." }, { status: 400 });
    }
    const ventas = Number(body?.ventas || 0);

    if (!ventas || ventas <= 0) {
      return NextResponse.json({ error: "El monto de ventas debe ser un número positivo." }, { status: 400 });
    }
    
    const docRef = db.collection("ventasMensuales").doc(ymId);
    const docSnap = await docRef.get();

    if (docSnap.exists) {
        await docRef.update({
            ventas,
            updatedAt: FieldValue.serverTimestamp(),
        });
    } else {
        await docRef.set({
            ventas,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        });
    }

    // Also update the `presupuestoMensual` collection for consistency with the existing hooks
    const presupuestoRef = db.collection("presupuestoMensual").doc(ymId);
    await presupuestoRef.set({
        yearMonth: ymId,
        ventas,
        actualizadoAt: FieldValue.serverTimestamp(),
    }, { merge: true });


    return NextResponse.json({ ok: true, id: ymId });
  
  } catch (e: any) {
    console.error("[API /ventas POST] Error saving sales:", e);
    return NextResponse.json({ error: "No se pudieron guardar las ventas. " + String(e?.message || e) }, { status: 500 });
  }
}
