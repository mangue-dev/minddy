import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

import { withoutMentionLabels } from "@/lib/mention-link";
import { withoutStoredMentionTargets } from "@/lib/pages-mentions";
import { getAuthedUser, type AuthedResult } from "@/lib/server/api-auth";
import { hasProjectAccess } from "@/lib/server/project-access";
import { getClientIp } from "@/lib/server/request-ip";
import { hasForeignOrigin, isMutatingMethod } from "@/lib/server/same-origin";
import { getServiceClient } from "@/lib/supabase-service";
import {
  guestActorId,
  guestReachesPage,
  openPageGuestSlot,
  setPageGuest,
  type GuestPageActor,
} from "@/lib/server/page-guest";
import { resolveShareGuest, shareGuestCookieName } from "@/lib/server/share-guests";
import { shareUnlockedBy } from "@/lib/server/share-unlock";
import { requestOrigin } from "@/lib/server/same-origin";
import { findShareByToken } from "@/lib/server/view-shares";
import { SHARE_HEADER, SHARE_LOCKED_CODE } from "@/lib/share-access";

/**
 * WHO a page request acts for (MIN-1065): a project member, or the guest of a
 * share link. This is the only module that knows shares exist; everything
 * below it sees an actor.
 *
 * A request names a share with the `x-minddy-share` header, which the guest
 * shell adds to every call of the page API (lib/share-context.tsx). The
 * header alone opens nothing:
 *
 * 1. a signed-in account with access to the project acts as that MEMBER, with
 *    or without the header. A member who opens a share link of their own
 *    project keeps their role;
 * 2. otherwise the share must be live and belong to the project the route
 *    names, a protected share must have been unlocked in this browser (its
 *    HTTP-only cookie), and the page the route names must be the shared page
 *    or, with subpages included, below it;
 * 3. commenting and editing also take a guest session (a name, another
 *    HTTP-only cookie). Without one the guest reads.
 *
 * Everything is read live on each request: disabling the share, changing its
 * password or access, or removing a guest takes effect on their next call.
 *
 * Mutating guest requests must come from the application's own origin, like
 * a member's: the cookies that authorize them are sent by the browser.
 */

export interface MemberPageActor {
  kind: "member";
  /** The account id: the `actorId` of every page function. */
  id: string;
  user: User;
  auth: Extract<AuthedResult, { ok: true }>;
  /** The key rate limits count this actor under. */
  rateKey: string;
}

export type ResolvedGuestActor = GuestPageActor & { rateKey: string };

export type PageActor = MemberPageActor | ResolvedGuestActor;

/**
 * What a share guest sees of a page row, as in the branch list: the root
 * without its parent, so nothing says where the branch hangs, and none of the
 * project's favorites or trash bookkeeping (MIN-1106). The body and the text
 * of database values travel without the names old mentions stored, which may
 * be those of pages the link excludes (MIN-1379).
 */
export function pageForActor<T extends Record<string, unknown>>(actor: PageActor, page: T): T {
  if (actor.kind !== "guest") return page;
  const { deleted_root_id: _root, parent_block_removed: _removed, content, ...rest } = page;
  return {
    ...withoutMentionLabels(rest),
    ...("content" in page ? { content: withoutStoredMentionTargets(content) } : {}),
    ...(page.id === actor.rootPageId ? { parent_id: null } : {}),
    ...("favorite" in page ? { favorite: false } : {}),
  } as unknown as T;
}

/**
 * A live collaboration answer (a snapshot, or accepted steps) as its actor
 * receives it: a guest's holds no name an old mention stored. The stored
 * document keeps it; positions are the same on both sides.
 */
export function collaborationForActor<T>(actor: PageActor, answer: T): T {
  return actor.kind === "guest" ? withoutStoredMentionTargets(answer) : answer;
}

export type PageActorResult =
  | { ok: true; actor: PageActor }
  | { ok: false; response: NextResponse };

function refusal(status: number, error: string, code?: string): { ok: false; response: NextResponse } {
  return {
    ok: false,
    response: NextResponse.json(code ? { error, code } : { error },
      { status, headers: { "Cache-Control": "no-store" } }),
  };
}

function shareToken(request: NextRequest, fromReferer = false): string | null {
  const value = request.headers.get(SHARE_HEADER);
  if (value) return value.length <= 256 ? value : null;
  return fromReferer ? refererShareToken(request) : null;
}

/**
 * The share a FILE request comes from. An image or a download is fetched by
 * the browser itself, which sends no custom header: the share is then read
 * from the address of the page that embeds it, `/p/<token>` on this origin.
 * It only names the share, exactly like the header; the unlock cookie and the
 * branch check still decide.
 */
function refererShareToken(request: NextRequest): string | null {
  if (request.method !== "GET") return null;
  const referer = request.headers.get("referer");
  if (!referer) return null;
  try {
    const url = new URL(referer);
    if (url.origin !== requestOrigin(request)) return null;
    const match = /^\/p\/([A-Za-z0-9_-]{16,128})(?:\/|$)/.exec(url.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * The actor of a page request. `pageId` is the page the route names, or null
 * for a route about the project's pages as a whole (the list), which then
 * serves a guest their branch only.
 *
 * Without the share header this is exactly `getAuthedUser`.
 */
export async function resolvePageActor(
  request: NextRequest,
  projectId: string,
  pageId: string | null,
  { fileRequest = false }: {
    /** A file read: the share may be named by the embedding page's address. */
    fileRequest?: boolean;
  } = {}
): Promise<PageActorResult> {
  // Synchronously, before any await: the route handler resumes in this
  // context, and the page modules read the guest from it.
  openPageGuestSlot();
  const token = shareToken(request, fileRequest);
  const auth = await getAuthedUser(request);
  if (!token) {
    if (!auth.ok) return auth;
    return { ok: true, actor: memberActor(auth) };
  }
  if (auth.ok && await hasProjectAccess(auth.user.id, projectId)) {
    return { ok: true, actor: memberActor(auth) };
  }

  if (isMutatingMethod(request.method) && hasForeignOrigin(request)) {
    console.error("[page-actor] cross_origin_request_refused");
    return refusal(403, "Forbidden");
  }

  const share = await findShareByToken(token);
  if (!share?.page_id) return refusal(404, "Not found");
  const service = getServiceClient();
  const { data: root } = await service.from("pages")
    .select("id, project_id, projects!inner(id, deleted_at)")
    .eq("id", share.page_id).eq("project_id", projectId)
    .is("deleted_at", null).is("projects.deleted_at", null)
    .maybeSingle();
  if (!root) return refusal(404, "Not found");

  const readCookie = (name: string) => request.cookies.get(name)?.value;
  if (!shareUnlockedBy(share, readCookie)) {
    // The password was never entered here, or the share changed since.
    return refusal(401, "Unauthorized", SHARE_LOCKED_CODE);
  }

  const session = share.level === "password" && share.access !== "read"
    ? await resolveShareGuest(share, readCookie(shareGuestCookieName(share.token)))
    : null;
  const guest: GuestPageActor = {
    kind: "guest",
    id: guestActorId(share.id, session?.id ?? null),
    shareId: share.id,
    token: share.token,
    guestId: session?.id ?? null,
    name: session?.name ?? null,
    projectId,
    rootPageId: share.page_id,
    includeChildren: share.include_children,
    access: share.access,
    canComment: !!session && (share.access === "comment" || share.access === "edit"),
    canWrite: !!session && share.access === "edit",
    generation: share.generation,
  };
  setPageGuest(guest);
  if (pageId !== null && !(await guestReachesPage(service, guest, pageId))) {
    return refusal(404, "Not found");
  }
  return {
    ok: true,
    actor: {
      ...guest,
      // Readers of one link share its id: count them per address instead.
      rateKey: session ? guest.id : `${guest.id}:${getClientIp(request)}`,
    },
  };
}

/**
 * For the routes whose member path reads through the session's RLS client
 * (comments, activity, backlinks): the guest a request acts for, a refusal,
 * or null when the request is a member's and the route goes on as before.
 */
export async function shareGuestOfRequest(
  request: NextRequest,
  projectId: string,
  pageId: string
): Promise<{ guest: ResolvedGuestActor } | { response: NextResponse } | null> {
  if (!shareToken(request)) return null;
  const resolved = await resolvePageActor(request, projectId, pageId);
  if (!resolved.ok) return { response: resolved.response };
  return resolved.actor.kind === "guest" ? { guest: resolved.actor } : null;
}

function memberActor(auth: Extract<AuthedResult, { ok: true }>): MemberPageActor {
  return { kind: "member", id: auth.user.id, user: auth.user, auth, rateKey: auth.user.id };
}

/**
 * The account of a route that only project members use (sharing, duplicating,
 * importing, exporting, searching). A share link never opens it: a request
 * that names one without a signed-in account is refused as such, rather than
 * answered like a visitor who forgot to sign in.
 */
export async function requireMember(
  request: NextRequest,
  options?: Parameters<typeof getAuthedUser>[1]
): Promise<AuthedResult> {
  const auth = await getAuthedUser(request, options);
  if (!auth.ok && shareToken(request)) return refusal(403, "Forbidden");
  return auth;
}

/** The answer to a guest who asks for a gesture their link does not grant. */
export function guestForbidden(): NextResponse {
  return NextResponse.json({ error: "Forbidden" },
    { status: 403, headers: { "Cache-Control": "no-store" } });
}
