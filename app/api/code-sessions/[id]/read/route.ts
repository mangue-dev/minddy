import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { authorizeCodeSession, markCodeSessionRead } from "@/lib/server/code-sessions/repository";

/**
 * The owner of a code agent session saw how its last turn ended (MIN-1300).
 * Being unread is theirs alone: another member who reads the conversation
 * changes nothing. Reading is enough, so an owner whose role in the project no
 * longer allows writing can still clear it.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const access = await authorizeCodeSession(auth.user.id, id, "read");
  if (!access.ok) return NextResponse.json({ error: "not_found" }, { status: access.status });
  if (access.row.user_id !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await markCodeSessionRead(access.row);
  return NextResponse.json({ ok: true });
}
