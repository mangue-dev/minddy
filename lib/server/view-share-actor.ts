import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { getClientIp } from "@/lib/server/request-ip";
import { hasForeignOrigin, isMutatingMethod } from "@/lib/server/same-origin";
import { shareUnlockedBy } from "@/lib/server/share-unlock";
import { getPublicShareTarget } from "@/lib/server/view-shares";
import { SHARE_HEADER, SHARE_LOCKED_CODE } from "@/lib/share-access";
import { viewConfigOf } from "@/lib/view-filter";
import type { ViewConfig } from "@/lib/types";

/**
 * The GUEST of a shared board view (MIN-1060): someone who holds the link of
 * a view and has no access to its project.
 *
 * It is the board counterpart of `resolvePageActor` (lib/server/page-actor.ts)
 * with one difference. A request names its share with the `x-minddy-share`
 * header, which only the guest shell of a shared view sends
 * (components/share-board-shell.tsx) and which opens nothing by itself:
 *
 * 1. the share must be live, target a view of a live project, be the share
 *    of the project the route names, and a protected share must have been
 *    unlocked in this browser (its HTTP-only cookie);
 * 2. the guest then reads the issues the VIEW shows and nothing else of the
 *    project (lib/server/view-share-board.ts decides which those are).
 *
 * The difference: a signed-in member who opens the link is served as a guest
 * too. On a shared page a member keeps their role, because they may edit it
 * there. A shared board is read-only for everyone, and what its owner checks
 * by opening the link is exactly what a visitor gets; answering them with
 * the whole project would show issues the view hides.
 *
 * Everything is read live on each request: disabling the share or changing
 * its password takes effect on the guest's next call.
 *
 * A view guest only reads. No route accepts a write from one yet, and a
 * mutating request that names a share from another origin is refused here so
 * that the first one to accept a write inherits the check.
 */
export interface ViewShareGuest {
  kind: "view-guest";
  /** `share:<share id>`, never an account id: it grants nothing by itself. */
  id: string;
  shareId: string;
  /** The share's URL token, as the visitor presented it. */
  token: string;
  projectId: string;
  viewId: string;
  /** What the view filters and sorts on, as its owner saved it. */
  config: ViewConfig;
  /** Whose issues an "assigned to me" filter shows: the view's owner. */
  myUserId: string | null;
  generation: number;
  /** The key rate limits count this visitor under. */
  rateKey: string;
}

export type ViewShareGuestResult =
  | { guest: ViewShareGuest }
  /** `otherTarget`: the token names a live share that is not a view's. */
  | { response: NextResponse; otherTarget?: true };

function refusal(status: number, error: string, code?: string): NextResponse {
  return NextResponse.json(code ? { error, code } : { error },
    { status, headers: { "Cache-Control": "no-store" } });
}

function shareToken(request: NextRequest): string | null {
  const value = request.headers.get(SHARE_HEADER);
  return value && value.length <= 256 ? value : null;
}

/**
 * The view guest a request acts for, a refusal, or null when the request
 * names no share: the route then goes on with its ordinary session check.
 *
 * `projectId` is the project the route names. A route keyed by something
 * else (an issue id) passes null and checks afterwards that what it serves
 * belongs to `guest.projectId` and to the view.
 */
export async function viewShareGuestOfRequest(
  request: NextRequest,
  projectId: string | null
): Promise<ViewShareGuestResult | null> {
  const token = shareToken(request);
  if (!token) return null;

  const target = await getPublicShareTarget(token);
  if (!target) return { response: refusal(404, "Not found") };
  if (target.kind !== "view") return { response: refusal(404, "Not found"), otherTarget: true };
  const { share, view, project } = target;
  if (projectId !== null && project.id !== projectId) {
    return { response: refusal(404, "Not found") };
  }

  if (isMutatingMethod(request.method) && hasForeignOrigin(request)) {
    console.error("[view-share-actor] cross_origin_request_refused");
    return { response: refusal(403, "Forbidden") };
  }

  if (!shareUnlockedBy(share, (name) => request.cookies.get(name)?.value)) {
    // The password was never entered here, or the share changed since.
    return { response: refusal(401, "Unauthorized", SHARE_LOCKED_CODE) };
  }

  const id = `share:${share.id}`;
  return {
    guest: {
      kind: "view-guest",
      id,
      shareId: share.id,
      token: share.token,
      projectId: project.id,
      viewId: view.id,
      config: viewConfigOf(view),
      myUserId: view.user_id ?? share.created_by ?? null,
      generation: share.generation ?? 1,
      // Every reader of one link shares its id: count them per address.
      rateKey: `${id}:${getClientIp(request)}`,
    },
  };
}

/** The answer to a view guest who asks for something their link does not show. */
export function viewGuestNotFound(): NextResponse {
  return refusal(404, "Not found");
}
