import { NextResponse, type NextRequest } from "next/server";

import { codeSessionIssueSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { authorizeCodeSession, codeSessionView, setCodeSessionIssue } from "@/lib/server/code-sessions/repository";

/**
 * Puts a code agent session on an issue of its project, or takes it off one
 * (MIN-1355). Only its owner does, from a page: on an issue, every member of
 * the project reads it. Taking it off leaves its pull request on the issue.
 * 404 `issue` for an issue that is not in the session's project, 409
 * `already_linked` when it is on another one, `not_linkable` for a session
 * that never is on one (a side chat, a routine's run, one without a project).
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = codeSessionIssueSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) {
    return NextResponse.json({ error: access.status === 404 ? "not_found" : "forbidden" }, { status: access.status });
  }
  const result = await setCodeSessionIssue(access.row, auth.user.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json({ session: await codeSessionView(result.row, auth.user.id) });
}
