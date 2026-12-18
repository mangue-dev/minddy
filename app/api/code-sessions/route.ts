import { NextResponse, type NextRequest } from "next/server";
import { getLocale } from "next-intl/server";

import { createCodeSessionSchema, listCodeSessionsSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { afterOrNow } from "@/lib/server/after-safe";
import { codeSessionView, createCodeSession, listCodeSessions } from "@/lib/server/code-sessions/repository";
import { titleCodeSession, writesOwnCodeTitle } from "@/lib/server/code-sessions/title";

/**
 * Code agent sessions (MIN-1132). GET lists an issue's sessions, with those of
 * its linked pull requests (`?issueId=`), the caller's own pull request and free
 * sessions (`?mine=1`), or the caller's own sessions stored as working on a
 * computer (`?workingOn=<device id>`). POST creates a session for the caller;
 * its title is then written from its first message, after the response.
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
  const message = parsed.data.firstMessage;
  if (message && !writesOwnCodeTitle(parsed.data.cli)) {
    const locale = await getLocale();
    afterOrNow(() => titleCodeSession({ row: result.row, userId: auth.user.id, message, locale }));
  }
  return NextResponse.json({ session: await codeSessionView(result.row, auth.user.id) }, { status: 201 });
}
