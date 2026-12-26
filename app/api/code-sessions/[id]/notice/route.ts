import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { readCodeNotice } from "@/lib/server/code-sessions/notices";
import { authorizeCodeSession, codeSessionView } from "@/lib/server/code-sessions/repository";

/**
 * What the agent of one of the caller's own conversations last said to them
 * (MIN-1304): its turn ended, or it asks something. The desktop app reads it
 * to show the banner of a conversation another machine runs, without reading
 * the whole conversation.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const access = await authorizeCodeSession(auth.user.id, id, "read");
  if (!access.ok) return NextResponse.json({ error: "not_found" }, { status: access.status });
  if (access.row.user_id !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const [session, notice] = await Promise.all([codeSessionView(access.row, auth.user.id), readCodeNotice(access.row)]);
  return NextResponse.json({ session, notice });
}
