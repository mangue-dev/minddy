import { NextResponse, type NextRequest } from "next/server";

import { CODE_LIVE_BODY_MAX_CHARS, codeLiveBatchSchema } from "@/lib/code-agent/live-text";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  broadcastCodeLive, codeLiveKey, isCodeLiveTextAvailable, sealCodeLiveItems,
} from "@/lib/server/code-sessions/live-text";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { actsOnDevice, getCodeActor } from "@/lib/server/code-sessions/runner-auth";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * The text an agent is writing, for its owner's other devices (MIN-1213,
 * `lib/code-agent/live-text.ts`).
 *
 * POST: the machine that runs the session (the owner's desktop app, or the
 * runner of that machine) sends what was written; it is sealed and broadcast
 * to the owner's private topic, never stored.
 *
 * GET: the session's live key, for its owner signed in to a page, to open
 * those broadcasts. Another member, or a runner, gets none.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

/** A turn sends about five batches a second; two sessions writing at once stay under it. */
const PUBLISH_LIMIT = { limit: 900, windowMs: 60_000 };
const KEY_LIMIT = { limit: 120, windowMs: 60_000 };

function denied(status: 403 | 404) {
  return NextResponse.json({ error: status === 404 ? "not_found" : "forbidden" }, { status });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const limited = rateLimitRefusal(actor.userId, "code-session-live", PUBLISH_LIMIT);
  if (limited) return limited;
  const { id } = await params;

  const text = await request.text().catch(() => "");
  if (text.length > CODE_LIVE_BODY_MAX_CHARS) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const parsed = codeLiveBatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(actor.userId, id, "write");
  if (!access.ok) return denied(access.status);
  if (!actsOnDevice(actor, access.row.device_id)) return denied(404);
  if (!isCodeLiveTextAvailable()) return NextResponse.json({ live: false });

  const envelope = await sealCodeLiveItems(access.row.user_id, access.row.id, parsed.data.items);
  const sent = await broadcastCodeLive(access.row.user_id, envelope);
  return NextResponse.json({ live: true, sent });
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const userId = auth.user.id;
  const limited = rateLimitRefusal(userId, "code-session-live-key", KEY_LIMIT);
  if (limited) return limited;
  const { id } = await params;

  const raw = request.nextUrl.searchParams.get("version");
  const version = raw === null ? undefined : Number(raw);
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const access = await authorizeCodeSession(userId, id, "read");
  if (!access.ok) return denied(access.status);
  // The live text is its owner's alone, like the commands that drive it.
  if (access.row.user_id !== userId) return denied(404);
  if (!isCodeLiveTextAvailable()) return NextResponse.json({ error: "unavailable" }, { status: 404 });

  const derived = await codeLiveKey(userId, access.row.id, version).catch(() => null);
  if (!derived) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    return NextResponse.json(
      { version: derived.version, key: derived.key.toString("base64url") },
      { headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    derived.key.fill(0);
  }
}
