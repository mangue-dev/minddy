import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { listCodeActivity } from "@/lib/server/code-sessions/repository";

/**
 * The caller's own code conversations that work, wait for an answer or ended
 * without them seeing it (MIN-1300): what the rail and Numo's launcher signal
 * on every page. Ids and states only.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ sessions: await listCodeActivity(auth.user.id) });
}
