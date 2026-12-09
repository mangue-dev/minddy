import { commentStore } from "@/lib/server/comment-store";
import { isCommentId } from "@/lib/comment-id";
import { NextResponse, after, type NextRequest } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { measureAllStartupPhase, withRequestTiming, type AllStartupTiming } from "@/lib/server/all-startup-timing";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { addCommentToIssue } from "@/lib/server/add-comment";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeGithubCommentUrl, legacyGithubCommentUrlSchema } from
  "@/lib/server/git/comment-sync-url-content";
import {
  mentionsNumo,
  replyTargetsNumo,
  runCommentMention,
} from "@/lib/server/assistant/comment-agent";
import { aiBlockedForAppRequest } from "@/lib/server/ai-consent";
import { viewGuestNotFound, viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { guestSeesIssue } from "@/lib/server/view-share-board";

// @Numo replies run in after() once the response is sent — give them the same
// window as the assistant chat route so the agent loop isn't cut mid-flight.
export const runtime = "nodejs";
export const maxDuration = 300;

type RouteContext = { params: Promise<{ id: string }> };

// Mention-array bound (MIN-118) — never mention that many people.
const MAX_MENTIONS = 50;

/** GET /api/issues/[id]/comments — the issue's comment thread (RLS: project access). */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060). The team's comments stay inside
  // the project and a guest cannot comment yet, so the thread they read is
  // empty; an issue the view does not show has no thread at all.
  const shared = await viewShareGuestOfRequest(request, null);
  if (shared) {
    if ("response" in shared) return shared.response;
    if (!(await guestSeesIssue(shared.guest, id))) return viewGuestNotFound();
    return NextResponse.json([], { headers: { "Cache-Control": "no-store" } });
  }
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  // Both reads retain caller RLS; neither depends on the other's content.
  const [thread, issueScopeResult] = await Promise.all([
    commentStore(auth.supabase, "comments", auth.user.id)
      .select("*, attachments(*)")
      .eq("issue_id", id)
      .order("created_at", { ascending: true }),
    auth.supabase.from("issues").select("project_id").eq("id", id).maybeSingle(),
  ]);
  const { data, error } = thread;
  const { data: issueScope, error: issueScopeError } = issueScopeResult;

  if (error) {
    console.error("[api/comments] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  // MCP comments: resolve actress key (name + agent) — customer service,
  // the api_keys RLS policy is owner-only (see api-key-actors.ts).
  if (issueScopeError || !issueScope?.project_id) {
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  const commentIds = (data ?? []).map((comment) => comment.id as string);
  const [keyActors, firstGithub] = await Promise.all([
    resolveApiKeyActors((data ?? []).map((c) => c.api_key_id as string | null)),
    commentIds.length
      ? auth.supabase.from("github_issue_comment_syncs")
          .select("issue_id,remote_comment_id,comment_id,provider,pull_request_id,thread_key,author_login,author_association,html_url,html_url_encryption_version,created_at_remote,updated_at_remote,deleted_at_remote")
          .in("comment_id", commentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const { data: githubRows, error: githubError } = legacyGithubCommentUrlSchema(firstGithub.error)
    ? await auth.supabase.from("github_issue_comment_syncs")
        .select("issue_id,remote_comment_id,comment_id,provider,pull_request_id,thread_key,author_login,author_association,html_url,created_at_remote,updated_at_remote,deleted_at_remote")
        .in("comment_id", commentIds)
    : firstGithub;
  if (githubError) {
    console.error("[api/comments] GitHub metadata list failed:", githubError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  const decodedGithubRows = await Promise.all((githubRows ?? []).map((row) =>
    decodeGithubCommentUrl(issueScope.project_id, row, auth.user.id)));
  const githubByComment = new Map(
    decodedGithubRows.map((row) => [(row as Record<string, unknown>).comment_id as string, row]),
  );
  return NextResponse.json(
    (data ?? []).map((comment) => ({
      ...comment,
      api_key_name: keyActors.get(comment.api_key_id as string)?.name ?? null,
      api_key_agent: keyActors.get(comment.api_key_id as string)?.agent ?? null,
      ...(githubByComment.has(comment.id as string)
        ? {
            github: {
              provider: githubByComment.get(comment.id as string)?.provider === "gitlab"
                ? "gitlab" : "github",
              pull_request_id: githubByComment.get(comment.id as string)?.pull_request_id ?? null,
              remote_comment_id: githubByComment.get(comment.id as string)?.remote_comment_id ?? null,
              thread_key: githubByComment.get(comment.id as string)?.thread_key ?? null,
              author_login: githubByComment.get(comment.id as string)?.author_login ?? null,
              author_association:
                githubByComment.get(comment.id as string)?.author_association ?? null,
              url: githubByComment.get(comment.id as string)?.html_url ?? null,
              created_at: githubByComment.get(comment.id as string)?.created_at_remote ?? null,
              updated_at: githubByComment.get(comment.id as string)?.updated_at_remote ?? null,
              deleted_at: githubByComment.get(comment.id as string)?.deleted_at_remote ?? null,
            },
          }
        : {}),
    }))
  );
}

/** POST /api/issues/[id]/comments — add a comment (author = caller). */
export function POST(request: NextRequest, context: RouteContext) {
  return withRequestTiming(request, (timing) => createComment(request, context, timing));
}

async function createComment(request: NextRequest, { params }: RouteContext, timing: AllStartupTiming | undefined) {
  const { id } = await params;
  const auth = await measureAllStartupPhase(timing, "auth", () => getAuthedUser(request));
  if (!auth.ok) return auth.response;
  const rl = checkSessionRateLimit(auth.user.id, "issue-comment-create");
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
    mentioned_user_ids?: unknown;
    parent_id?: unknown;
    attachments?: unknown;
  };

  if (input.id !== undefined && !isCommentId(input.id)) {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }

  const result = await measureAllStartupPhase(timing, "write", () => addCommentToIssue({
    issueId: id,
    actorId: auth.user.id,
    commentId: input.id as string | undefined,
    body: typeof input.body === "string" ? input.body : "",
    parentId: typeof input.parent_id === "string" ? input.parent_id : null,
    mentionedUserIds: Array.isArray(input.mentioned_user_ids)
      ? input.mentioned_user_ids
          .filter((v): v is string => typeof v === "string")
          .slice(0, MAX_MENTIONS)
      : [],
    attachments: input.attachments,
  }));
  if (!result.ok) {
    const message = result.rawMessage ?? t(result.errorKey ?? "databaseError");
    return NextResponse.json({ error: message }, { status: result.status });
  }

  const responseComment = result.attachmentError
    ? { ...result.comment, attachment_error: t("databaseError") }
    : result.comment;
  if (result.replayed) return NextResponse.json(responseComment);

  // @Numo → fire-and-forget agent reply, after the response is sent. Triggers:
  // an explicit @numo mention, or (Linear-style continuation) a reply posted
  // right under a Numo comment — no re-mention needed. Human-only (Numo's own
  // comments go through the lib, not this route).
  const commentBody = typeof input.body === "string" ? input.body : "";
  const service = getServiceClient();
  const created = result.comment as {
    id: string;
    issue_id: string;
    parent_id: string | null;
  };
  const trigger = mentionsNumo(commentBody)
    ? "mention"
    : (await replyTargetsNumo(service, created))
      ? "reply"
      : null;
  // In the mobile app, Numo answers only once AI is allowed (MIN-907).
  if (trigger && !(await aiBlockedForAppRequest())) {
    const locale = await getLocale();
    const { user, supabase } = auth;
    after(() =>
      runCommentMention({
        supabase,
        service,
        issueId: id,
        actorId: user.id,
        triggerCommentId: created.id,
        locale,
        trigger,
      })
    );
  }

  return NextResponse.json(responseComment, { status: 201 });
}
