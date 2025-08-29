import { NextResponse } from "next/server";
import { getAdminDb, isAdminDegraded } from "@/lib/firebase-admin";
import { ymToId } from "@/lib/utils/ids";
import { PresupuestoMensual } from "@/lib/schemas";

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

    const snap = await db
      .collection("presupuestoMensual")
      .orderBy("yearMonth", "desc")
      .limit(limit)
      .get();

    const items = snap.docs.map(d => d.data() as PresupuestoMensual);
    return NextResponse.json({ ok: true, offline: false, items }, { headers: { "Cache-Control": "no-store" } });
  
  } catch (e: any) {
    console.error("[API /ventas GET] Error fetching sales summaries:", e);
    // If a query fails for reasons other than initialization, we also report it as an offline/degraded state
    // to the client, which is a safe fallback.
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
        // This indicates a server/credential failure, not a client error.
        // Respond with 503 Service Unavailable to indicate the server is not ready.
        return NextResponse.json({ error: "El servidor no está disponible para procesar la solicitud." }, { status: 503 });
    }
    
    const body = await req.json();
    const ymId = ymToId(body?.ym);
    const ventas = Number(body?.ventas || 0);

    if (!ventas || ventas <= 0) {
      return NextResponse.json({ error: "El monto de ventas debe ser un número positivo." }, { status: 400 });
    }

    const docRef = db.collection("presupuestoMensual").doc(ymId);

    // Set the data, merging it with any existing document to preserve other fields.
    await docRef.set(
      {
        yearMonth: ymId,
        ventas,
        actualizadoAt: new Date(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, id: ymId });
  
  } catch (e: any) {
    console.error("[API /ventas POST] Error saving sales:", e);
    return NextResponse.json({ error: "No se pudieron guardar las ventas. " + String(e?.message || e) }, { status: 500 });
  }
}
