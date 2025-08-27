import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { ensureFirebaserc } from "@/lib/project-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projectId = await ensureFirebaserc();
    const db = await getAdminDb();
    await db.listCollections(); // ping
    return NextResponse.json({ ok: true, projectId });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
