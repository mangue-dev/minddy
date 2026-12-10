import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { displayName } from "@/lib/display-name";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { commentStore } from "@/lib/server/comment-store";
import { updateFeedbackPostFields } from "@/lib/server/feedback/posts";
import { getProjectFeedbackPost } from "@/lib/server/feedback/team-guard";

/**
 * Feedback operations that Numo and the MCP run the same way (MIN-1116).
 * The two surfaces keep their own result shapes (MIN-1114); the query, the
 * author labels and the write rules are shared.
 */

/**
 * The feedback board's setup for a reader. The board token is a capability
 * link that readers do not receive (MIN-693).
 */
export function feedbackBoardForViewer<T extends { token: unknown; public_url: unknown }>(
  board: T,
  canWrite: boolean,
): T | (Omit<T, "token" | "public_url"> & { token: null; public_url: null }) {
  return canWrite ? board : { ...board, token: null, public_url: null };
}

export interface FeedbackThreadComment {
  author: string;
  visibility: string;
  body: unknown;
  created_at: unknown;
}

/**
 * The whole comment thread of a feedback post, oldest first: team-only notes
 * and public replies alike, each author named (never a raw uuid). The agent is
 * on the team side, so a visitor of the board is named like the team view
 * names them.
 */
export async function readFeedbackThread(opts: {
  service: SupabaseClient;
  actorId: string;
  postId: string;
}): Promise<{ ok: true; comments: FeedbackThreadComment[] } | { ok: false }> {
  const { data: comments, error } = await commentStore(opts.service, "comments", opts.actorId)
    .select(
      "author_id, via_assistant, body, created_at, visibility, feedback_users!feedback_user_id (id, name, email, pseudonym)",
    )
    .eq("feedback_post_id", opts.postId)
    .order("created_at", { ascending: true });
  if (error) return { ok: false };
  const users = await fetchAuthUsersById(
    opts.service,
    (comments ?? [])
      .map((c) => c.author_id as string | null)
      .filter((v): v is string => !!v),
  );
  return {
    ok: true,
    comments: (comments ?? []).map((c) => {
      const visitor = c.feedback_users as unknown as {
        name: string | null;
        email: string | null;
        pseudonym: string;
      } | null;
      return {
        author: visitor
          ? visitor.name?.trim() || visitor.email?.trim() || visitor.pseudonym
          : c.via_assistant
            ? "Numo"
            : displayName(toNamed(c.author_id ? users.get(c.author_id as string) : null), "User"),
        visibility: (c.visibility as string) ?? "internal",
        body: c.body,
        created_at: c.created_at,
      };
    }),
  };
}

type FeedbackUpdateFailure = Extract<
  Awaited<ReturnType<typeof updateFeedbackPostFields>>,
  { ok: false }
>;

export type FeedbackDecisionOutcome =
  | {
      ok: true;
      post: { id: string; title: string; status: string; is_public: boolean; review_state: string };
    }
  | { ok: false; reason: "notFound" }
  /** The status of a post linked to an issue is copied from that issue. */
  | { ok: false; reason: "statusFollowsIssue" }
  | { ok: false; reason: "core"; failure: FeedbackUpdateFailure };

/**
 * Decides on one feedback post of a project: its public status, its
 * visibility and its review state. Only the fields in `input` change.
 */
export async function decideFeedbackPostForAgent(opts: {
  projectId: string;
  postId: string;
  actorId: string;
  /** `status`, `is_public` and/or `review_state`; absent fields do not change. */
  input: Record<string, unknown>;
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<FeedbackDecisionOutcome> {
  const post = await getProjectFeedbackPost(opts.projectId, opts.postId);
  if (!post) return { ok: false, reason: "notFound" };
  // Same lock as the team view (`statusLocked`): a linked post takes its
  // status from its issue on every transition, so a status set here would be
  // overwritten by the next one.
  if (opts.input.status !== undefined && post.issue_id) {
    return { ok: false, reason: "statusFollowsIssue" };
  }
  const result = await updateFeedbackPostFields({
    postId: post.id,
    actorId: opts.actorId,
    input: opts.input,
    viaAssistant: opts.viaAssistant,
    mcpKeyId: opts.mcpKeyId,
  });
  if (!result.ok) return { ok: false, reason: "core", failure: result };
  return {
    ok: true,
    post: {
      id: result.post.id,
      title: result.post.title,
      status: result.post.status,
      is_public: result.post.is_public,
      review_state: result.post.review_state,
    },
  };
}
