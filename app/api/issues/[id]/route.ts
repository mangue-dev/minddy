import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { measureAllStartupPhase, withRequestTiming, type AllStartupTiming } from "@/lib/server/all-startup-timing";
import { ISSUE_SELECT, mapIssueRow } from "@/lib/server/issue-mapper";
import { decodeIssue } from "@/lib/server/issue-store";
import { MAX_DESCRIPTION_LENGTH, updateIssueFields } from "@/lib/server/update-issue";
import { softDeleteItem } from "@/lib/server/trash";
import { takeRichDocumentInput } from "@/lib/server/rich-documents";
import { viewGuestNotFound, viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { getGuestIssue } from "@/lib/server/view-share-board";
import { decodeGithubIssueMetadata, legacyGithubIssueMetadataSchema } from
  "@/lib/server/git/issue-sync-content";

type RouteContext = { params: Promise<{ id: string }> };

// Headroom for the Smart Assign after() run (one AI call post-response).
export const maxDuration = 60;

/** GET /api/issues/[id] — a single issue (RLS: caller can access its project). */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060): the issue, when the view shows it.
  const shared = await viewShareGuestOfRequest(request, null);
  if (shared) {
    if ("response" in shared) return shared.response;
    const issue = await getGuestIssue(shared.guest, id);
    if (!issue) return viewGuestNotFound();
    return NextResponse.json({ ...issue, github_metadata: null }, { headers: { "Cache-Control": "no-store" } });
  }
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  // Both reads use the caller's RLS client and are keyed by the issue id only.
  const [{ data, error }, firstMetadata] = await Promise.all([
    auth.supabase
      .from("issues")
      .select(ISSUE_SELECT)
      .eq("id", id)
      .maybeSingle(),
    auth.supabase
      .from("github_issue_sync_metadata")
      .select(
        "issue_id, github_node_id, author_login, author_association, state_reason, locked, active_lock_reason, milestone, created_at_remote, updated_at_remote, closed_at_remote, closed_by_login, metadata, synced_at, content_ciphertext, content_encryption_version"
      )
      .eq("issue_id", id)
      .maybeSingle(),
  ]);

  if (error) {
    console.error("[api/issues/:id] get failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: t("issueNotFound") }, { status: 404 });
  const { data: githubMetadata, error: githubMetadataError } =
    legacyGithubIssueMetadataSchema(firstMetadata.error)
      ? await auth.supabase.from("github_issue_sync_metadata")
          .select("issue_id, github_node_id, author_login, author_association, state_reason, locked, active_lock_reason, milestone, created_at_remote, updated_at_remote, closed_at_remote, closed_by_login, metadata, synced_at")
          .eq("issue_id", id).maybeSingle()
      : firstMetadata;
  if (githubMetadataError) {
    console.error("[api/issues/:id] GitHub metadata get failed:", githubMetadataError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  const [issue, decodedMetadata] = await Promise.all([
    decodeIssue(data, auth.user.id),
    githubMetadata ? decodeGithubIssueMetadata(
      data.project_id as string, githubMetadata as unknown as {
        issue_id: string; metadata: Record<string, unknown>; milestone: unknown | null;
        content_ciphertext?: string | null; content_encryption_version?: number },
      auth.user.id) : null,
  ]);
  return NextResponse.json({ ...mapIssueRow(issue), github_metadata: decodedMetadata });
}

/** PATCH /api/issues/[id] — update fields (access enforced in updateIssueFields). */
export function PATCH(request: NextRequest, context: RouteContext) {
  return withRequestTiming(request, (timing) => patchIssue(request, context, timing));
}

async function patchIssue(request: NextRequest, { params }: RouteContext, timing: AllStartupTiming | undefined) {
  const { id } = await params;
  const auth = await measureAllStartupPhase(timing, "auth", () => getAuthedUser(request));
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }

  const input = { ...((body ?? {}) as Record<string, unknown>) };
  // The editor sends its document (MIN-728); the Markdown every other reader
  // uses is computed here from it, never taken from the client.
  const document = await takeRichDocumentInput(input, {
    document: "description_doc", markdown: "description", maxLength: MAX_DESCRIPTION_LENGTH,
  });
  if (!document.ok) {
    return NextResponse.json({ error: t(document.errorKey) }, { status: 400 });
  }

  const result = await measureAllStartupPhase(timing, "write", () => updateIssueFields({
    issueId: id,
    actorId: auth.user.id,
    input,
    descriptionDocument: document.content,
  }));
  if (!result.ok) {
    const message = result.rawMessage ?? t(result.errorKey ?? "databaseError");
    return NextResponse.json({ error: message }, { status: result.status });
  }
  return NextResponse.json(result.issue);
}

/**
 * DELETE /api/issues/[id] — move to trash (MIN-133).
 *
 * Nothing is destroyed: the line is marked and leaves readings by the policy
 * `issues_select`. Their comments, attachments, sub-posts and connections
 * remain in place — this is what allows it to be restored as it was. The real
 * `delete`, the one which cascades and deletes the objects from the storage, only arrives at the
 * purge (lib/server/trash.ts), manuelle ou au bout de 30 jours.
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const result = await softDeleteItem("issue", id, auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
