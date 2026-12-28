import { commentStore } from "@/lib/server/comment-store";
import { withoutMentionLabels } from "@/lib/mention-link";
import { isCommentId } from "@/lib/comment-id";
import { NextResponse, after, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { resolvePageActor, shareGuestOfRequest } from "@/lib/server/page-actor";
import { nameRowAuthors } from "@/lib/server/share-guests";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { addPageComment } from "@/lib/server/page-comments";
import { getServiceClient } from "@/lib/supabase-service";
import {
  mentionsNumo,
  replyTargetsNumoPage,
  runPageCommentMention,
} from "@/lib/server/assistant/comment-agent";
import { aiBlockedForAppRequest } from "@/lib/server/ai-consent";

export const runtime = "nodejs";
export const maxDuration = 300;

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/** Notice board terminal (MIN-118) — the same as the other three wires. */
const MAX_MENTIONS = 50;

/**
 * GET /api/projects/[id]/pages/[pageId]/comments — the thread for a page (MIN-282).
 *
 * SESSION client: the custody is the RLS (`page_comments_select`), which is worth
 * member of the ET living page project. Threads on a trashed page disappear
 * so with her without this road having to think about it — they follow the page, not
 * the opposite.
 *
 * The ENTIRE thread, in one query: what shows where — a thread anchored next to
 * its block, a page thread or detached in the activity — is a decision
 * display (lib/page-comments.ts), not one more request.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id, pageId } = await params;
  const shared = await shareGuestOfRequest(request, id, pageId);
  if (shared && "response" in shared) return shared.response;
  if (shared) {
    // Threads are a working discussion: a link that only grants reading does
    // not show them. No session to read through, so the service client reads
    // the page the actor resolution just authorized.
    if (shared.guest.access === "read") return NextResponse.json([]);
    const { data, error } = await commentStore(getServiceClient(), "page_comments", shared.guest.id)
      .select("*")
      .eq("page_id", pageId)
      .eq("project_id", id)
      .order("created_at", { ascending: true });
    if (error) {
      console.error("[api/pages/:id/comments] guest list failed:", error.message);
      const t = await getTranslations("ApiErrors");
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
    const named = await nameRowAuthors(id, data ?? [], {
      accountColumn: "author_id", forGuest: true, actorId: shared.guest.id,
    });
    // A guest sees who wrote, not which key an agent wrote through, nor the
    // label an old mention stored: it may name a page outside the link.
    return NextResponse.json(named.map((comment) => ({
      ...withoutMentionLabels(comment), api_key_id: null, api_key_name: null, api_key_agent: null,
    })));
  }
  // The RLS read overlaps the live session check, which still gates the response.
  const listComments = (supabase: SupabaseClient, userId: string) =>
    commentStore(supabase, "page_comments", userId)
      .select("*")
      .eq("page_id", pageId)
      .order("created_at", { ascending: true });
  const auth = await getAuthedUserWithRlsReads(request, async ({ user, supabase }) => listComments(supabase, user.id));
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const { data, error } = await (auth.reads ?? listComments(auth.supabase, auth.user.id));

  if (error) {
    console.error("[api/pages/:id/comments] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  const keyActors = await resolveApiKeyActors(
    (data ?? []).map((c) => c.api_key_id as string | null)
  );
  const named = await nameRowAuthors(id, data ?? [], {
    accountColumn: "author_id", actorId: auth.user.id,
  });
  return NextResponse.json(
    named.map((comment) => ({
      ...comment,
      api_key_name: keyActors.get(comment.api_key_id as string)?.name ?? null,
      api_key_agent: keyActors.get(comment.api_key_id as string)?.agent ?? null,
    }))
  );
}

/** POST — comment on the page, or one of its blocks (author = caller). */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id, pageId } = await params;
  const auth = await resolvePageActor(request, id, pageId);
  if (!auth.ok) return auth.response;
  const actor = auth.actor;
  const rl = checkSessionRateLimit(actor.rateKey, "page-comment-create");
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const input = (body ?? {}) as {
    id?: unknown;
    body?: unknown;
    block_id?: unknown;
    quote?: unknown;
    parent_id?: unknown;
    mentioned_user_ids?: unknown;
  };

  if (input.id !== undefined && !isCommentId(input.id)) {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }

  const result = await addPageComment({
    pageId,
    actorId: actor.id,
    commentId: input.id as string | undefined,
    body: typeof input.body === "string" ? input.body : "",
    blockId: typeof input.block_id === "string" ? input.block_id : null,
    quote: typeof input.quote === "string" ? input.quote : null,
    parentId: typeof input.parent_id === "string" ? input.parent_id : null,
    mentionedUserIds: actor.kind === "member" && Array.isArray(input.mentioned_user_ids)
      ? input.mentioned_user_ids
          .filter((v): v is string => typeof v === "string")
          .slice(0, MAX_MENTIONS)
      : [],
  });
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }

  if (result.replayed) return NextResponse.json(result.comment);
  // Numo answers accounts: a guest's comment never starts a run (MIN-1065).
  if (actor.kind === "guest") {
    return NextResponse.json({ ...result.comment, guest_name: actor.name }, { status: 201 });
  }

  const commentBody = typeof input.body === "string" ? input.body : "";
  const created = result.comment as {
    id: string;
    page_id: string;
    parent_id: string | null;
  };
  const service = getServiceClient();
  const trigger = mentionsNumo(commentBody)
    ? "mention"
    : (await replyTargetsNumoPage(service, created))
      ? "reply"
      : null;
  // In the mobile app, Numo answers only once AI is allowed (MIN-907).
  if (trigger && !(await aiBlockedForAppRequest())) {
    const locale = await getLocale();
    const { user, supabase } = actor.auth;
    after(() =>
      runPageCommentMention({
        supabase,
        service,
        pageId,
        actorId: user.id,
        triggerCommentId: created.id,
        locale,
        trigger,
      })
    );
  }

  return NextResponse.json(result.comment, { status: 201 });
}
