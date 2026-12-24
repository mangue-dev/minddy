import { NextResponse, type NextRequest } from "next/server";

import { CODE_MESSAGE_MAX_CHARS } from "@/lib/code-agent/desktop";
import { codeCommandInputSchema } from "@/lib/code-agent/remote-schemas";
import { getAuthedUser } from "@/lib/server/api-auth";
import { createCodeCommand } from "@/lib/server/code-sessions/remote";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * Sends a command to a code agent session from another device of its owner
 * (MIN-1200): a message, a stop, an answer. Only the owner sends one, and only
 * while the computer that runs the session is online (409 `device_offline`).
 * The response names the command, whose progress `/api/code-commands/[id]`
 * reports.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

/** A message at its longest, with its files' names and the JSON around it. */
const MAX_BODY_CHARS = CODE_MESSAGE_MAX_CHARS * 2 + 20_000;

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-commands-send", { limit: 120 });
  if (limited) return limited;
  const { id } = await params;

  const text = await request.text().catch(() => "");
  if (text.length > MAX_BODY_CHARS) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const parsed = codeCommandInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(auth.user.id, id, "write");
  if (!access.ok) {
    return NextResponse.json({ error: access.status === 404 ? "not_found" : "forbidden" }, { status: access.status });
  }
  const result = await createCodeCommand(access.row, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  return NextResponse.json({ command: result.command }, { status: 201 });
}
