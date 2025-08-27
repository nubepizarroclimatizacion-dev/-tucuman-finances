import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { resolveProjectId } from "@/lib/project-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getAdminDb();
    // ping mínimo: leer collecciones
    await db.listCollections(); // operación barata
    return NextResponse.json({ ok: true, projectId: resolveProjectId() });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
