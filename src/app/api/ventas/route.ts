import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { ymToId } from "@/lib/ids";
import { PresupuestoMensual } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?limit=12  -> últimos N meses
export async function GET(req: Request) {
  try {
    const db = getAdminDb();
    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit") || 12);

    const snap = await db
      .collection("presupuestoMensual")
      .orderBy("yearMonth", "desc")
      .limit(limit)
      .get();

    const items = snap.docs.map(d => d.data() as PresupuestoMensual);
    return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch (e: any) {
    console.error("Error fetching sales summaries:", e);
    return NextResponse.json({ error: "No se pudo obtener el resumen de ventas. " + String(e?.message || e) }, { status: 500 });
  }
}

// POST { ym: 'YYYY-MM', ventas: number }
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ymId = ymToId(body?.ym);
    const ventas = Number(body?.ventas || 0);

    if (!ventas || ventas <= 0) {
      return NextResponse.json({ error: "El monto de ventas debe ser un número positivo." }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = db.collection("presupuestoMensual").doc(ymId);

    await docRef.set(
      {
        yearMonth: ymId,
        ventas,
        actualizadoAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, id: ymId });
  } catch (e: any)
   {
    console.error("Error saving sales:", e);
    return NextResponse.json({ error: "No se pudieron guardar las ventas. " + String(e?.message || e) }, { status: 500 });
  }
}
