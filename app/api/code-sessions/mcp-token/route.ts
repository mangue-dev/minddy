import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { CODE_AGENT_CLIS } from "@/lib/code-agent/capabilities";
import { getAuthedUser } from "@/lib/server/api-auth";
import { issueCodeAgentToken } from "@/lib/server/oauth/code-agent";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * POST /api/code-sessions/mcp-token: the token a CLI started by the desktop
 * app uses on minddy's MCP server (MIN-1132). The app's main process calls it
 * with the window's session when a conversation starts; the page never sees
 * the token.
 */

export const runtime = "nodejs";

const inputSchema = z.object({
  cli: z.enum(CODE_AGENT_CLIS),
  deviceId: z.uuid(),
  /** The token the app already holds for this CLI. */
  held: z.string().max(200).nullish(),
});

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-mcp-token", { limit: 30 });
  if (limited) return limited;

  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const issued = await issueCodeAgentToken({
    userId: auth.user.id,
    deviceId: parsed.data.deviceId,
    cli: parsed.data.cli,
    held: parsed.data.held ?? null,
  });
  if (!issued) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  return NextResponse.json({ token: issued.token, expiresIn: issued.expiresIn }, {
    headers: { "Cache-Control": "no-store" },
  });
}
