import { NextResponse, type NextRequest } from "next/server";
import { getLocale } from "next-intl/server";

import { createCodeSessionSchema, listCodeSessionsSchema } from "@/lib/code-agent/sessions";
import { getAuthedUser } from "@/lib/server/api-auth";
import { actsOnDevice, forbiddenForRunner, getCodeActor } from "@/lib/server/code-sessions/runner-auth";
import { afterOrNow } from "@/lib/server/after-safe";
import { codeSessionView, createCodeSession, listCodeSessions } from "@/lib/server/code-sessions/repository";
import { titleCodeSession, writesOwnCodeTitle } from "@/lib/server/code-sessions/title";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * Code agent sessions (MIN-1132). GET lists an issue's sessions, with those of
 * its linked pull requests (`?issueId=`), those that worked on a pull request
 * (`?pullRequestId=`), the caller's own pull request and free sessions
 * (`?mine=1`), their side chats of a conversation (`?sideChatsOf=`), or the caller's own sessions stored as working on a
 * computer (`?workingOn=<device id>`). That last list is all a runner may read,
 * for its own machine, with the teammates' sessions it runs (MIN-1212). POST creates a session for the caller;
 * its title is then written from its first message, after the response.
 */

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;

  const params = request.nextUrl.searchParams;
  const workingOn = params.get("workingOn");
  if (actor.kind === "runner" && (!workingOn || !actsOnDevice(actor, workingOn))) return forbiddenForRunner();
  const parsed = listCodeSessionsSchema.safeParse(params.get("mine") === "1" ? { mine: true }
    : params.has("workingOn") ? { workingOn: params.get("workingOn") }
    : params.has("pullRequestId") ? { pullRequestId: params.get("pullRequestId") }
    : params.has("sideChatsOf") ? { sideChatsOf: params.get("sideChatsOf") }
    : { issueId: params.get("issueId") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const sessions = await listCodeSessions(actor.userId, parsed.data);
  // On a shared runner, the machine's owner signed in to a page sees no teammate's session here.
  return NextResponse.json({ sessions: actor.kind === "runner" || !workingOn ? sessions
    : sessions.filter((session) => session.owner.id === actor.userId) });
}

export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const limited = rateLimitRefusal(auth.user.id, "code-sessions-create", { limit: 60 });
  if (limited) return limited;

  const parsed = createCodeSessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const result = await createCodeSession(auth.user.id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });
  const message = parsed.data.firstMessage;
  // The copy a side chat starts from keeps the title OpenCode gave the main conversation.
  if (message && (result.row.side_chat_of || !writesOwnCodeTitle(parsed.data.cli))) {
    const locale = await getLocale();
    afterOrNow(() => titleCodeSession({ row: result.row, userId: auth.user.id, message, locale }));
  }
  return NextResponse.json({ session: await codeSessionView(result.row, auth.user.id) }, { status: 201 });
}
