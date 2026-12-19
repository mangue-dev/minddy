import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_AGENT_CLIS } from "@/lib/code-agent/capabilities";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { actsOnDevice, forbiddenForRunner, getCodeActor } from "@/lib/server/code-sessions/runner-auth";
import { isCodeDeviceShared } from "@/lib/server/code-sessions/sharing";
import { issueCodeAgentToken } from "@/lib/server/oauth/code-agent";
import type { GrantShare } from "@/lib/server/oauth/grants";
import { getProjectAccess } from "@/lib/server/project-access";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * POST /api/code-sessions/mcp-token: the token a CLI started by the desktop
 * app or a runner uses on minddy's MCP server (MIN-1132, MIN-1212). The app's
 * main process calls it with the window's session when a conversation starts,
 * the runner with its machine token for its own machine; the page never sees
 * the token.
 *
 * A runner names the session for a teammate's conversation on it (MIN-1215):
 * the token is then the teammate's, from a grant limited to the session's
 * project and tied to the share, while the project is still shared and the
 * teammate can still write in it.
 */

export const runtime = "nodejs";

const inputSchema = z.object({
  cli: z.enum(CODE_AGENT_CLIS),
  deviceId: z.uuid(),
  /** The token the app already holds for this CLI. */
  held: z.string().max(200).nullish(),
  /** A runner's session started by a teammate (MIN-1215). */
  sessionId: z.uuid().nullish(),
});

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
  let share: GrantShare | null = null;
  if (parsed.data.sessionId) {
    if (actor.kind !== "runner") return forbiddenForRunner();
    const session = await authorizeCodeSession(actor.userId, parsed.data.sessionId, "machine");
    if (!session.ok) return NextResponse.json({ error: "not_found" }, { status: session.status });
    if (session.row.device_id !== actor.deviceId) return forbiddenForRunner();
    if (session.row.user_id !== actor.userId) {
      const projectId = session.row.project_id;
      if (!(await isCodeDeviceShared(actor.userId, actor.deviceId, projectId))) {
        return NextResponse.json({ error: "not_shared" }, { status: 409 });
      }
      if (!(await getProjectAccess(session.row.user_id, projectId))?.canWrite) return forbiddenForRunner();
      userId = session.row.user_id;
      share = { deviceUserId: actor.userId, deviceId: actor.deviceId, projectId };
    }
  }

  const issued = await issueCodeAgentToken({
    userId,
    deviceId: parsed.data.deviceId,
    cli: parsed.data.cli,
    held: parsed.data.held ?? null,
    share,
  });
  if (!issued) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  return NextResponse.json({ token: issued.token, expiresIn: issued.expiresIn }, {
    headers: { "Cache-Control": "no-store" },
  });
}
