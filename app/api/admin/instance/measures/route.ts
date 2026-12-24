import { NextResponse, type NextRequest } from "next/server";

import { isInstanceMeasureRange } from "@/lib/instance-ops";
import { getAuthedAdmin } from "@/lib/server/admin";
import { instanceMeasures } from "@/lib/server/instance-ops/measures";

/**
 * GET ?range=day|week|month: the processor, memory and disk use the host
 * agent recorded, for the Instance tab's charts. `measures` is `null` where
 * no agent keeps a history.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedAdmin(request);
  if (!auth.ok) return auth.response;
  const range = request.nextUrl.searchParams.get("range") ?? "day";
  if (!isInstanceMeasureRange(range)) return NextResponse.json({ error: "Unknown range" }, { status: 400 });
  return NextResponse.json({ measures: await instanceMeasures(range) }, { headers: { "Cache-Control": "private, no-store" } });
}
