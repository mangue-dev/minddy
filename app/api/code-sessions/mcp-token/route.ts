import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_AGENT_CLIS } from "@/lib/code-agent/capabilities";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { actsOnDevice, forbiddenForRunner, getCodeActor } from "@/lib/server/code-sessions/runner-auth";
import { isCodeDeviceShared, wasCodeDeviceShared } from "@/lib/server/code-sessions/sharing";
import { issueCodeAgentToken, revokeCodeAgentGrants, type CodeAgentProject } from "@/lib/server/oauth/code-agent";
import { getProjectAccess } from "@/lib/server/project-access";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * POST /api/code-sessions/mcp-token: the token a CLI started by the desktop
 * app or a runner uses on minddy's MCP server (MIN-1132, MIN-1212). The app's
 * main process calls it with the window's session when a conversation starts,
 * the runner with its machine token for its own machine; the page never sees
 * the token.
 *
 * A runner always names the session, one that its own machine runs. For a
 * teammate's (MIN-1215), the token is the teammate's, from a grant limited to
 * the session's project and tied to the share, while the project is still
 * shared and the teammate can still write in it. For its owner's, the token is
 * the owner's; it reaches the session's project only once the runner has been
 * shared, even if it no longer is (MIN-1275): whoever used it may have copied
 * its machine token. One of its owner's without a project (MIN-1308) names no
 * project to limit a token to: it gets the owner's whole access while the
 * runner was never shared, and none after.
 */

export const runtime = "nodejs";

const inputSchema = z.object({
  cli: z.enum(CODE_AGENT_CLIS),
  deviceId: z.uuid(),
  /** The token the app already holds for this CLI. */
  held: z.string().max(200).nullish(),
  /** The session a runner asks for; required from a runner. */
  sessionId: z.uuid().nullish(),
});

/** No token without a project on a machine that was shared: the CLI starts without minddy's tools. */
function noProject() {
  return NextResponse.json({ error: "project_required" }, { status: 409 });
}

export async function POST(request: NextRequest) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const limited = rateLimitRefusal(actor.userId, "code-mcp-token", { limit: 30 });
  if (limited) return limited;

  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!actsOnDevice(actor, parsed.data.deviceId)) return forbiddenForRunner();

  let userId = actor.userId;
  let project: CodeAgentProject | null = null;
  if (actor.kind === "person") {
    if (parsed.data.sessionId) return forbiddenForRunner();
  } else {
    if (!parsed.data.sessionId) return NextResponse.json({ error: "session_required" }, { status: 400 });
    const session = await authorizeCodeSession(actor.userId, parsed.data.sessionId, "machine");
    if (!session.ok) return NextResponse.json({ error: "not_found" }, { status: session.status });
    if (session.row.device_id !== actor.deviceId) return forbiddenForRunner();
    const projectId = session.row.project_id;
    if (!projectId) {
      if (await wasCodeDeviceShared(actor.userId, actor.deviceId)) return noProject();
    } else if (session.row.user_id === actor.userId) {
      project = { projectId, limited: await wasCodeDeviceShared(actor.userId, actor.deviceId), share: null };
    } else {
      if (!(await isCodeDeviceShared(actor.userId, actor.deviceId, projectId))) {
        return NextResponse.json({ error: "not_shared" }, { status: 409 });
      }
      if (!(await getProjectAccess(session.row.user_id, projectId))?.canWrite) return forbiddenForRunner();
      userId = session.row.user_id;
      project = { projectId, limited: true, share: { deviceUserId: actor.userId, deviceId: actor.deviceId, projectId } };
    }
  }

  const issue = (held: string | null) => issueCodeAgentToken({
    userId, deviceId: parsed.data.deviceId, cli: parsed.data.cli, held, project,
  });
  let issued = await issue(parsed.data.held ?? null);
  if (actor.kind === "runner" && !project?.limited && await wasCodeDeviceShared(actor.userId, actor.deviceId)) {
    // Shared while this token was being made: the share revoked those it saw, this ends the others.
    await revokeCodeAgentGrants(actor.userId, actor.deviceId, { accountWide: true });
    if (!project) return noProject();
    project = { ...project, limited: true };
    issued = await issue(null);
  }
  if (!issued) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  return NextResponse.json({ token: issued.token, expiresIn: issued.expiresIn }, {
    headers: { "Cache-Control": "no-store" },
  });
}
