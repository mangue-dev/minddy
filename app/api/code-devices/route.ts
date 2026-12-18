import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { listCodeDevices } from "@/lib/server/code-sessions/remote";

/**
 * Every machine of the caller, online or not (MIN-1200, MIN-1212): desktop
 * installations and runners, with what their CLIs declare, how much of each
 * plan they used and the version they run. A machine stays listed once
 * offline until its owner removes it.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ devices: await listCodeDevices(auth.user.id) });
}
