import { NextResponse, type NextRequest } from "next/server";

import { CODE_LIVE_BODY_MAX_CHARS, parseCodeLiveItems } from "@/lib/code-agent/live-text";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  broadcastCodeLive, codeLiveKey, isCodeLiveTextAvailable, sealCodeLiveItems,
} from "@/lib/server/code-sessions/live-text";
import { authorizeCodeSession } from "@/lib/server/code-sessions/repository";
import { actsOnDevice, getCodeActor, rateLimitKey, recordingAccess, recordsOnMachine } from "@/lib/server/code-sessions/runner-auth";
import { mayCodeSessionRun } from "@/lib/server/code-sessions/sharing";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";

/**
 * The text an agent is writing, for its owner's other devices (MIN-1213,
 * `lib/code-agent/live-text.ts`).
 *
 * POST: the machine that runs the session (the owner's desktop app, or the
 * runner of that machine) sends what was written; it is sealed and broadcast
 * to the owner's private topic, never stored. A teammate who lost their
 * access to a shared runner's project stops receiving it (MIN-1275).
 *
 * GET: the session's live key, for its owner signed in to a page, to open
 * those broadcasts. Another member, or a runner, gets none.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

/** A turn sends about five batches a second; two sessions writing at once stay under it. */
const PUBLISH_LIMIT = { limit: 900, windowMs: 60_000 };
const KEY_LIMIT = { limit: 120, windowMs: 60_000 };

/** How long an answer about a teammate's access is kept: a turn sends several batches a second. */
const GUEST_ACCESS_MS = 15_000;
const guestAccess = new Map<string, { allowed: boolean; until: number }>();

async function guestMayFollow(row: Parameters<typeof mayCodeSessionRun>[0] & { id: string }): Promise<boolean> {
  const now = Date.now();
  const known = guestAccess.get(row.id);
  if (known && known.until > now) return known.allowed;
  for (const [id, entry] of guestAccess) if (entry.until <= now) guestAccess.delete(id);
  const allowed = await mayCodeSessionRun(row);
  guestAccess.set(row.id, { allowed, until: now + GUEST_ACCESS_MS });
  return allowed;
}

function denied(status: 403 | 404) {
  return NextResponse.json({ error: status === 404 ? "not_found" : "forbidden" }, { status });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const result = await getCodeActor(request);
  if (!result.ok) return result.response;
  const { actor } = result;
  const limited = rateLimitRefusal(rateLimitKey(actor), "code-session-live", PUBLISH_LIMIT);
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
  const items = parseCodeLiveItems(body);
  if (!items) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await authorizeCodeSession(actor.userId, id, recordingAccess(actor));
  if (!access.ok) return denied(access.status);
  if (!actsOnDevice(actor, access.row.device_id)) return denied(404);
  if (!recordsOnMachine(actor, access.row)) return denied(403);
  if (!isCodeLiveTextAvailable()) return NextResponse.json({ live: false });
  if (access.row.user_id !== actor.userId && !(await guestMayFollow(access.row))) return NextResponse.json({ live: true, sent: false });

  const envelope = await sealCodeLiveItems(access.row.user_id, access.row.id, items);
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
