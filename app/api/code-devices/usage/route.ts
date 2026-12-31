import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { watchCodeUsage } from "@/lib/server/code-sessions/usage";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * The coding agents' plans of the caller's online computers (MIN-1431), as
 * each last read them. A POST because it also asks those computers to read
 * them again, once a minute at most; a new reading is broadcast.
 */

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-usage-watch", { limit: 120 });
  if (limited) return limited;
  return NextResponse.json({ machines: await watchCodeUsage(auth.user.id) }, { headers: { "Cache-Control": "no-store" } });
}
