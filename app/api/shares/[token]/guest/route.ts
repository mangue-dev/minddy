import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getClientIp } from "@/lib/server/request-ip";
import { hasForeignOrigin } from "@/lib/server/same-origin";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import {
  createShareGuest,
  normalizeGuestName,
  resolveShareGuest,
  revokeShareGuest,
  shareGuestCookieName,
  shareGuestCookieOptions,
} from "@/lib/server/share-guests";
import { shareUnlockedBy } from "@/lib/server/share-unlock";
import { findShareByToken, liveSharedPageProject } from "@/lib/server/view-shares";
import { SHARE_LOCKED_CODE } from "@/lib/share-access";

type RouteContext = { params: Promise<{ token: string }> };

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * The GUEST SESSION of a share link (MIN-1065), the one route sharing adds.
 *
 * Reading a protected link takes its password. Commenting or editing also
 * takes a name: POST opens the session that carries it, in an HTTP-only
 * cookie scoped to this share. DELETE ends it, which is how a guest changes
 * their name or leaves a shared computer.
 *
 * The visitor has no account, so the checks a session usually carries are
 * made here: same origin, the share's unlock cookie, and two rate limits (per
 * address, and per share whatever the address).
 */
async function unlockedShare(request: NextRequest, token: string) {
  if (hasForeignOrigin(request)) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE }) };
  }
  const share = token.length <= 256 ? await findShareByToken(token) : null;
  const projectId = share?.page_id ? await liveSharedPageProject(share.page_id) : null;
  if (!share || !projectId) {
    return { response: NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE }) };
  }
  if (!shareUnlockedBy(share, (name) => request.cookies.get(name)?.value)) {
    return {
      response: NextResponse.json({ error: "Unauthorized", code: SHARE_LOCKED_CODE },
        { status: 401, headers: NO_STORE }),
    };
  }
  return { share, projectId };
}

/** POST { name } — join the share as a guest. */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const ip = getClientIp(request);
  const limited = rateLimitRefusal(ip, "share-guest-join", { limit: 10 }) ??
    rateLimitRefusal(`share:${token.slice(0, 64)}`, "share-guest-join-all", { limit: 60 });
  if (limited) return limited;

  const found = await unlockedShare(request, token);
  if ("response" in found) return found.response;
  const { share, projectId } = found;
  const t = await getTranslations("ApiErrors");
  // A name only opens what the link grants: nothing on a read-only link.
  if (share.level !== "password" || share.access === "read") {
    return NextResponse.json({ error: t("shareForbidden") }, { status: 403, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400, headers: NO_STORE });
  }
  const name = normalizeGuestName((body as { name?: unknown } | null)?.name);
  if (!name) {
    return NextResponse.json({ error: t("shareGuestNameInvalid") }, { status: 400, headers: NO_STORE });
  }

  // A session already open on this share is replaced, not stacked.
  const cookieName = shareGuestCookieName(share.token);
  const previous = await resolveShareGuest(share, request.cookies.get(cookieName)?.value);
  if (previous) await revokeShareGuest(share.id, previous.id, null);

  // An account that happens to be signed in is recorded, never required.
  const account = await getAuthedUser(request);
  const created = await createShareGuest({
    shareId: share.id,
    projectId,
    generation: share.generation,
    name,
    userId: account.ok ? account.user.id : null,
  });
  if (!created.ok) {
    if (created.reason === "too_many_guests") {
      return NextResponse.json({ error: t("shareGuestLimit") }, { status: 409, headers: NO_STORE });
    }
    if (created.reason === "database_error") {
      return NextResponse.json({ error: t("databaseError") }, { status: 500, headers: NO_STORE });
    }
    // The share changed or closed between the page load and this request.
    return NextResponse.json({ error: "Unauthorized", code: SHARE_LOCKED_CODE },
      { status: 401, headers: NO_STORE });
  }

  const response = NextResponse.json(
    { guest: { id: created.guest.id, name: created.guest.name }, access: share.access },
    { status: 201, headers: NO_STORE });
  response.cookies.set(cookieName, created.token, shareGuestCookieOptions());
  return response;
}

/** DELETE — leave the share: the session ends and its cookie is cleared. */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const found = await unlockedShare(request, token);
  if ("response" in found) return found.response;
  const cookieName = shareGuestCookieName(found.share.token);
  const session = await resolveShareGuest(found.share, request.cookies.get(cookieName)?.value);
  if (session) await revokeShareGuest(found.share.id, session.id, null);
  const response = NextResponse.json({ ok: true }, { headers: NO_STORE });
  response.cookies.set(cookieName, "", { ...shareGuestCookieOptions(), maxAge: 0 });
  return response;
}
