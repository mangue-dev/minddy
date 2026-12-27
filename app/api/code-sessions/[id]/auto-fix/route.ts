import { NextResponse, type NextRequest } from "next/server";

import { codeAutoFixSchema } from "@/lib/code-agent/sessions";
import { findPullRequest } from "@/lib/server/agent/pull-requests";
import { afterOrNow } from "@/lib/server/after-safe";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkCodeAutoFix, setCodeAutoFix } from "@/lib/server/code-sessions/auto-fix";
import { authorizeCodeSession, codeSessionView } from "@/lib/server/code-sessions/repository";

/**
 * Turns on or off the automatic fix of a failing CI for one of a session's pull
 * requests (MIN-1252). Only its owner does, from a page: the agent then works
 * on their computer without being asked. 409 `no_pull_request` when it
 * is not an open one of the session, `fork` when its branch is in a fork. A CI that is
 * already red is fixed right away.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = codeAutoFixSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) {
    return NextResponse.json({ error: access.status === 404 ? "not_found" : "forbidden" }, { status: access.status });
  }
  const { pullRequestId, enabled } = parsed.data;
  const result = await setCodeAutoFix(access.row, pullRequestId, enabled, true);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });

  if (enabled) {
    afterOrNow(async () => {
      const pullRequest = await findPullRequest(pullRequestId);
      if (pullRequest) await checkCodeAutoFix([pullRequest]);
    });
  }
  return NextResponse.json({ session: await codeSessionView(access.row, auth.user.id) });
}
