import { NextResponse, type NextRequest } from "next/server";

import { getAuthedAdmin } from "@/lib/server/admin";
import { instanceAlertsView, setInstanceAlertsEnabled } from "@/lib/server/instance-ops/alert-settings";

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

/**
 * PUT { enabled }: turns the alerts about this server (MIN-1294) on or off,
 * for every administrator. `GET /api/admin/instance/status` reads the state.
 */
export async function PUT(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const body = (await request.json().catch(() => null)) as { enabled?: unknown } | null;
  if (typeof body?.enabled !== "boolean") {
    return NextResponse.json({ error: "enabled must be a boolean" }, { status: 400, headers: PRIVATE_HEADERS });
  }
  await setInstanceAlertsEnabled(body.enabled);
  return NextResponse.json(await instanceAlertsView(), { headers: PRIVATE_HEADERS });
}
