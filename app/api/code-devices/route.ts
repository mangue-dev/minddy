import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { listOnlineCodeDevices } from "@/lib/server/code-sessions/remote";

/**
 * The caller's desktop installations online now, with what their CLIs
 * declare (MIN-1200): whether a machine can run a code agent, and whether a
 * conversation of one of them can be driven from this device.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ devices: await listOnlineCodeDevices(auth.user.id) });
}
