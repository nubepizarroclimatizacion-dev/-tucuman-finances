import { NextResponse } from "next/server";
import { getAdminDb, isAdminDegraded, getResolvedProjectId } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projectId = getResolvedProjectId();
    // This will trigger initialization and set the degraded flag if it fails
    await getAdminDb(); 
    
    return NextResponse.json({ 
        ok: !isAdminDegraded(), 
        adminDegraded: isAdminDegraded(),
        projectId 
    });
  } catch (e: any) {
    // This catch is for synchronous errors during initialization
    return NextResponse.json({ 
        ok: false, 
        adminDegraded: true, // If we're here, it's definitely degraded
        error: String(e?.message || e),
        projectId: getResolvedProjectId()
    }, { status: 500 });
  }
}
