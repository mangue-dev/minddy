import { commentStore } from "@/lib/server/comment-store";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { guestForbidden, resolvePageActor, type PageActor } from "@/lib/server/page-actor";
import { getServiceClient } from "@/lib/supabase-service";

type RouteContext = {
  params: Promise<{ id: string; pageId: string; commentId: string }>;
};

/** Same limit as comment creation in lib/server/page-comments.ts. */
const MAX_COMMENT_LENGTH = 65_536;

/**
 * The comments the actor wrote, which are the only ones they edit or delete.
 * A member goes through their session and the row policy. A share guest has
 * no session: the service client, scoped to the guest the request
 * authenticated and to the page the actor resolution authorized.
 */
function ownComments(actor: PageActor) {
  return actor.kind === "member"
    ? { store: commentStore(actor.auth.supabase, "page_comments", actor.id),
        column: "author_id", value: actor.id }
    : { store: commentStore(getServiceClient(), "page_comments", actor.id),
        column: "guest_id", value: actor.guestId };
}

/**
 * PATCH — edit your own comment (MIN-282).
 *
 * The session client enforces author ownership and live-page membership through
 * RLS. An invisible comment updates no row and returns the same 404 as a missing
 * comment.
 */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id, pageId, commentId } = await params;
  const auth = await resolvePageActor(request, id, pageId);
  if (!auth.ok) return auth.response;
  // A guest without a named session wrote nothing to edit.
  if (auth.actor.kind === "guest" && !auth.actor.guestId) return guestForbidden();
  const own = ownComments(auth.actor);
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const text =
    typeof (body as { body?: unknown })?.body === "string"
      ? (body as { body: string }).body.trim().slice(0, MAX_COMMENT_LENGTH)
      : "";
  if (!text) {
    return NextResponse.json({ error: t("commentEmpty") }, { status: 400 });
  }

  const { data, error } = await own.store
    .update({ body: text })
    // Keep ownership and route scope explicit in addition to the policy. The
    // filters make the route's behavior readable and preserve a uniform 404.
    .eq("id", commentId)
    .eq("page_id", pageId)
    .eq(own.column, own.value)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("[api/pages/:id/comments/:cid] update failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: t("commentNotFound") }, { status: 404 });
  }
  return NextResponse.json(data);
}

/**
 * DELETE removes the caller's own comment, never a Numo reply. A root carries its replies through
 * the `parent_id` cascade. RLS and the explicit filters both enforce ownership,
 * page identity, and the live-page guard.
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id, pageId, commentId } = await params;
  const auth = await resolvePageActor(request, id, pageId);
  if (!auth.ok) return auth.response;
  // A guest without a named session wrote nothing to edit.
  if (auth.actor.kind === "guest" && !auth.actor.guestId) return guestForbidden();
  const own = ownComments(auth.actor);
  const t = await getTranslations("ApiErrors");

  const { data, error } = await own.store
    .delete()
    .eq("id", commentId)
    .eq("page_id", pageId)
    .eq(own.column, own.value)
    // A Numo reply is stored under whoever mentioned Numo, but it is not
    // theirs to delete (MIN-1106), as on issues and objectives.
    .eq("via_assistant", false)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[api/pages/:id/comments/:cid] delete failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: t("commentNotFound") }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
