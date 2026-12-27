import { NextResponse, type NextRequest } from "next/server";

import { verifyCronSecret } from "@/lib/server/cron-auth";
import { runInstanceAlertPass } from "@/lib/server/instance-ops/alerts";

/**
 * Instance alerts (MIN-1294): compares what the host agent last reported
 * with the normal ranges, and tells the administrators what left them or
 * came back. The scheduler calls this route, so it runs: only the server's
 * own watch (`watchSilentScheduler`) can find it silent.
 */
export async function GET(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const now = Date.now();
  const pass = await runInstanceAlertPass({ schedulerReportedAt: new Date(now).toISOString() }, now);
  return NextResponse.json({ ok: true, ...pass });
}
