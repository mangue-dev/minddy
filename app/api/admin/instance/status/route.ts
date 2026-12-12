import { NextResponse, type NextRequest } from "next/server";

import { getAuthedAdmin } from "@/lib/server/admin";
import { instanceStatus } from "@/lib/server/instance-ops/view";

/**
 * GET: the instance's state for the admin dashboard's Instance tab
 * (MIN-1146): what the host agent last reported, and the operations asked
 * from the dashboard with how far each got. Every call re-runs the live
 * admin check.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json(await instanceStatus(), { headers: { "Cache-Control": "private, no-store" } });
}
