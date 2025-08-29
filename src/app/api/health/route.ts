import { NextResponse } from "next/server";
import { getAdminDb, isAdminDegraded, getResolvedProjectId } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Attempt to initialize and get the DB instance. This will set the degraded flag if it fails.
    await getAdminDb(); 
    
    // Return the current state.
    return NextResponse.json({ 
        ok: !isAdminDegraded(), 
        adminDegraded: isAdminDegraded(),
        projectId: getResolvedProjectId() 
    });
  } catch (e: any) {
    // This catch is for unexpected synchronous errors during the process.
    return NextResponse.json({ 
        ok: false, 
        adminDegraded: true, // If we're in the catch block, it's definitely degraded.
        error: String(e?.message || e),
        projectId: getResolvedProjectId()
    }, { status: 500 });
  }
}
