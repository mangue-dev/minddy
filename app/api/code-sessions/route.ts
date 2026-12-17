import { NextResponse, type NextRequest } from "next/server";

import { createCodeSessionSchema, listCodeSessionsSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { codeSessionView, createCodeSession, listCodeSessions } from "@/lib/server/code-sessions/repository";

/**
 * Code agent sessions (MIN-1132). GET lists an issue's sessions, with those of
 * its linked pull requests (`?issueId=`), the caller's own pull request and free
 * sessions (`?mine=1`), or the caller's own sessions stored as working on a
 * computer (`?workingOn=<device id>`). POST creates a session for the caller.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const parsed = listCodeSessionsSchema.safeParse(params.get("mine") === "1" ? { mine: true }
    : params.has("workingOn") ? { workingOn: params.get("workingOn") }
    : { issueId: params.get("issueId") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const sessions = await listCodeSessions(auth.user.id, parsed.data);
  return NextResponse.json({ sessions });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const parsed = createCodeSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const result = await createCodeSession(auth.user.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json({ session: await codeSessionView(result.row, auth.user.id) }, { status: 201 });
}
