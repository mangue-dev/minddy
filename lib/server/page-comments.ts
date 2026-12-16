import "server-only";
import { mentionedIds } from "@/lib/mention-link";
import { commentStore } from "@/lib/server/comment-store";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess } from "@/lib/server/project-access";
import { actorUserId, authorColumns, currentPageGuest } from "@/lib/server/page-guest";
import { pageReadAccess } from "@/lib/server/pages";
import { recordShareGuestActivity } from "@/lib/server/share-guests";
import {
  insertNotifications,
  projectMemberIds,
  type NotificationRow,
} from "@/lib/server/notifications";
import { notificationActorSource } from "@/lib/notification-actor";
import { captureCommentCreated } from "@/lib/server/product-analytics";
import { normalizeQuote } from "@/lib/page-comments";

/**
 * PAGE COMMENTS core (MIN-282) — the twin of add-comment.ts, for
 * the fourth surface.
 *
 * What he shares with the other three, word for word: the answers brought back
 * on the ROOT of the wire (depth ≤ 1), access controlled HERE because
 * the writing goes through the client service, and the notifications placed by the
 * common insertion point (lib/server/notifications.ts, where the notification filter lives
 * preferences of MIN-82).
 *
 * What it adds, and which only exists on one page: the ANCHOR (`block_id`) and
 * the frozen extract (`quote`).
 *
 * A thread can be RESOLVED (MIN-1002): the state lives on its root, any
 * member who can comment sets or clears it, and a resolved thread leaves the
 * page for its activity, where it can be reopened.
 *
 * What he does NOT have, on purpose: attachments. They hang from a
 * ticket, to an objective or to a return (`attachments_parent_ck`), and a
 * fifth branch for a doc thread was never requested — the document
 * itself already accepts images and files (MIN-280).
 */

export type PageCommentResult =
  | { ok: true; comment: Record<string, unknown>; replayed?: boolean }
  | {
      ok: false;
      status: number;
      /** i18n namespace key `ApiErrors`. */
      errorKey:
        | "commentEmpty"
        | "pageNotFound"
        | "commentNotFound"
        | "commentNotAllowed"
        | "databaseError";
    };

/** Same ceiling as the other three wires (MIN-118). */
const MAX_COMMENT_LENGTH = 65_536;

/** What a reading conveys: everything, the line is short and without secrets. */
const COLUMNS = "*";

/**
 * What the actor may do with the threads of a page: nothing, read them, or
 * write in them. A share guest (MIN-1065) writes with a link that grants
 * commenting and a named session, inside the shared branch only.
 */
async function threadAccess(
  actorId: string,
  projectId: string,
  pageId: string
): Promise<"none" | "read" | "write"> {
  const guest = currentPageGuest(actorId);
  if (guest) {
    if (!(await pageReadAccess(actorId, projectId, pageId))) return "none";
    return guest.canComment ? "write" : "read";
  }
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return "none";
  return access.canComment ? "write" : "read";
}

export async function addPageComment({
  pageId,
  actorId,
  commentId,
  body,
  blockId = null,
  quote = null,
  parentId = null,
  mentionedUserIds = [],
  viaAssistant = false,
  mcpKeyId = null,
}: {
  pageId: string;
  actorId: string;
  /** Optional UUID supplied by the interactive composer for safe retries. */
  commentId?: string;
  body: string;
  /** The anchor: the commented block. Null = a comment on the page. */
  blockId?: string | null;
  /** The extract selected at the time of the comment, frozen with it. */
  quote?: string | null;
  parentId?: string | null;
  mentionedUserIds?: string[];
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<PageCommentResult> {
  const text = body.trim().slice(0, MAX_COMMENT_LENGTH);
  if (!text) return { ok: false, status: 400, errorKey: "commentEmpty" };

  const service = getServiceClient();

  // The page resolves the project for access control and identifies the author
  // notified below. The database trigger repeats the live-page check while
  // locking the page, so trashing and commenting cannot cross between this read
  // and the insert.
  const { data: page } = await service
    .from("pages")
    .select("project_id, created_by")
    .is("deleted_at", null)
    .eq("id", pageId)
    .maybeSingle();
  if (!page) return { ok: false, status: 404, errorKey: "pageNotFound" };

  const projectId = page.project_id as string;
  const access = await threadAccess(actorId, projectId, pageId);
  if (access === "none") return { ok: false, status: 404, errorKey: "pageNotFound" };
  if (access !== "write") return { ok: false, status: 403, errorKey: "commentNotAllowed" };
  const guest = currentPageGuest(actorId);
  const author = authorColumns(actorId, "author_id", "guest_id");

  // Answers: the stored `parent_id` is ALWAYS the root of the thread, and this
  // root must belong to this page.
  let rootId: string | null = null;
  let rootBlockId: string | null = null;
  const threadAuthorIds: (string | null)[] = [];
  if (parentId) {
    const { data: parent } = await commentStore(service, "page_comments", actorId)
      .select("id, parent_id, page_id, author_id, block_id")
      .eq("id", parentId)
      .maybeSingle();
    if (!parent || parent.page_id !== pageId) {
      return { ok: false, status: 404, errorKey: "commentNotFound" };
    }
    rootId = (parent.parent_id as string | null) ?? (parent.id as string);
    threadAuthorIds.push(parent.author_id as string | null);
    rootBlockId = (parent.block_id as string | null) ?? null;
    if (parent.parent_id) {
      const { data: root } = await commentStore(service, "page_comments", actorId)
        .select("author_id, block_id")
        .eq("id", rootId)
        .maybeSingle();
      threadAuthorIds.push((root?.author_id as string | null) ?? null);
      rootBlockId = (root?.block_id as string | null) ?? null;
    }
  }

  // A RESPONSE has no anchor of its own: it inherits that of its thread. Without
  // this rule, respond from a dialer that knows the current selection
  // would anchor the answer on an OTHER block than the question.
  const anchor = rootId ? rootBlockId : (blockId || null);

  const { data, error } = await commentStore(service, "page_comments", actorId)
    .insert({
      ...(commentId ? { id: commentId } : {}),
      page_id: pageId,
      project_id: projectId,
      block_id: anchor,
      quote: rootId ? null : normalizeQuote(quote),
      body: text,
      ...author,
      parent_id: rootId,
      via_assistant: viaAssistant,
      via_mcp: !!mcpKeyId,
      api_key_id: mcpKeyId,
    })
    .select(COLUMNS)
    .single();

  if (error?.code === "23505" && commentId) {
    // The insert is the idempotency boundary: a collision never updates data,
    // recreates attachments, or repeats notification/assistant side effects.
    // Access has already been checked; additionally scope the replay to its
    // original author and parent entity before returning any content.
    const { data: existing } = await commentStore(service, "page_comments", actorId)
      .select("*")
      .eq("id", commentId)
      .eq("page_id", pageId)
      .eq(guest ? "guest_id" : "author_id", guest ? guest.guestId : actorId)
      .maybeSingle();
    if (existing) return { ok: true, comment: existing, replayed: true };
    return { ok: false, status: 409, errorKey: "databaseError" };
  }

  if (error) {
    if (error.code === "P0001" && error.message.includes("page_not_live")) {
      return { ok: false, status: 404, errorKey: "pageNotFound" };
    }
    console.error("[page-comments] create failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }

  // Notifications. Two guys, and they don't say the same thing:
  // - `page_mention`: I was cited. The type of MIN-278, the same one posed
  // a quote in the BODY of the page — same sentence, same destination,
  // and therefore the same preference toggle.
  // - `page_comment`: someone commented on a page that I wrote, or a thread to which
  // I participated. The counterpart of `comment` on a ticket.
  // Never both for the same person: a quote already says it all.
  // A guest's comment notifies like a member's, with the guest as its actor
  // instead of an account: they may mention the project's members, whose
  // names their link shows.
  if (guest) recordShareGuestActivity(guest, "comment", pageId);
  const valid = await projectMemberIds(service, projectId);
  const mentionSet = new Set(
    [...(guest ? [] : mentionedUserIds), ...mentionedIds(text, "member")].filter(
      (uid) => typeof uid === "string" && uid !== actorId && valid.has(uid)
    )
  );
  const commentSet = new Set<string>();
  for (const uid of [...threadAuthorIds, page.created_by] as (string | null)[]) {
    if (uid && uid !== actorId && valid.has(uid) && !mentionSet.has(uid)) {
      commentSet.add(uid);
    }
  }

  const actorSource = notificationActorSource({ viaAssistant, mcpKeyId });
  const target = { page_id: pageId, block_id: anchor };
  const guestActor = guest?.guestId ? { guest_id: guest.guestId } : {};
  const rows: NotificationRow[] = [
    ...[...mentionSet].map((uid) => ({
      user_id: uid,
      project_id: projectId,
      type: "page_mention" as const,
      issue_id: null,
      ...target,
      actor_id: actorUserId(actorId),
      ...guestActor,
      ...actorSource,
    })),
    ...[...commentSet].map((uid) => ({
      user_id: uid,
      project_id: projectId,
      type: "page_comment" as const,
      issue_id: null,
      ...target,
      actor_id: actorUserId(actorId),
      ...guestActor,
      ...actorSource,
    })),
  ];
  await insertNotifications(service, rows);
  // A share-link guest has no account to count against.
  if (!guest) {
    captureCommentCreated({
      actorId, viaAssistant, mcpKeyId,
      target: "page",
      projectId,
      isReply: parentId != null,
      mentionCount: mentionSet.size,
      attachmentCount: 0,
    });
  }

  return { ok: true, comment: data as Record<string, unknown> };
}

/**
 * Resolve a thread, or reopen it: the same write in both directions.
 *
 * The state is carried by the ROOT, whichever message of the thread the
 * request names. Anyone who can comment in the project can settle a thread,
 * not only its author, so the write goes through the service client once
 * access has been checked here.
 */
export async function resolvePageThread({
  pageId,
  commentId,
  actorId,
  resolved,
}: {
  pageId: string;
  commentId: string;
  actorId: string;
  resolved: boolean;
}): Promise<PageCommentResult> {
  const service = getServiceClient();
  const { data: page } = await service
    .from("pages")
    .select("project_id")
    .is("deleted_at", null)
    .eq("id", pageId)
    .maybeSingle();
  if (!page) return { ok: false, status: 404, errorKey: "pageNotFound" };

  const access = await threadAccess(actorId, page.project_id as string, pageId);
  if (access === "none") return { ok: false, status: 404, errorKey: "pageNotFound" };
  if (access !== "write") return { ok: false, status: 403, errorKey: "commentNotAllowed" };

  const { data: comment, error: readError } = await commentStore(service, "page_comments", actorId)
    .select("id, parent_id")
    .eq("id", commentId)
    .eq("page_id", pageId)
    .maybeSingle();
  if (readError) {
    console.error("[page-comments] resolve read failed:", readError.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!comment) return { ok: false, status: 404, errorKey: "commentNotFound" };

  const rootId = (comment.parent_id as string | null) ?? (comment.id as string);
  const { data, error } = await commentStore(service, "page_comments", actorId)
    .update({
      resolved_at: resolved ? new Date().toISOString() : null,
      // `resolved_by` names an account; a guest's resolution carries none.
      resolved_by: resolved ? actorUserId(actorId) : null,
    })
    .eq("id", rootId)
    .eq("page_id", pageId)
    .select(COLUMNS)
    .maybeSingle();
  if (error) {
    console.error("[page-comments] resolve failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!data) return { ok: false, status: 404, errorKey: "commentNotFound" };
  return { ok: true, comment: data as Record<string, unknown> };
}

/**
 * The OPEN threads of a page, in compact markdown — what an agent reads.
 * A resolved thread is a settled debate: noise for whoever comes to write.
 *
 * Rendered by `minddy_get_page`: an agent who rereads a spec must see the
 * ongoing objections, this is often where the real constraint lies.
 */
/** Who wrote a thread message: the account, and the agent it wrote through. */
export interface PageThreadAuthor {
  authorId: string | null;
  viaAssistant: boolean;
  apiKeyId: string | null;
}

export async function openPageThreadsForAgent(
  client: SupabaseClient,
  pageId: string,
  actorId: string | null = null,
): Promise<
  {
    thread_id: string;
    quote: string | null;
    block_id: string | null;
    messages: { author: PageThreadAuthor; body: string; at: string }[];
  }[]
> {
  const { data, error } = await commentStore(client, "page_comments", actorId)
    .select(
      "id, parent_id, block_id, quote, body, author_id, via_assistant, via_mcp, api_key_id, created_at, resolved_at"
    )
    .eq("page_id", pageId)
    .order("created_at", { ascending: true });

  if (error) throw new Error("Unable to read page comment threads");
  const rows = data ?? [];
  const roots = rows.filter((r) => !r.parent_id && !r.resolved_at);
  return roots.map((root) => ({
    // The root of the thread: it is SHE that we return to `parent_comment_id` to
    // answer in. Without this id, an agent could only respond to threads
    // that he himself had just opened — those of a human, precisely those
    // which must be answered, had no address.
    thread_id: root.id as string,
    quote: (root.quote as string | null) ?? null,
    block_id: (root.block_id as string | null) ?? null,
    messages: [root, ...rows.filter((r) => r.parent_id === root.id)].map((r) => ({
      author: {
        authorId: (r.author_id as string | null) ?? null,
        viaAssistant: Boolean(r.via_assistant),
        apiKeyId: r.via_mcp ? ((r.api_key_id as string | null) ?? null) : null,
      },
      body: r.body as string,
      at: r.created_at as string,
    })),
  }));
}
