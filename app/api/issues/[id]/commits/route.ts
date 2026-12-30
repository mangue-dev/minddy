import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { isForgeApiError } from "@/lib/server/agent/forge";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  linkCommitToIssue,
  unlinkCommitFromIssue,
  type CommitLinkRefusal,
  type CommitUnlinkRefusal,
  type OwningPullRequest,
} from "@/lib/server/git/commit-link";
import { issueStore } from "@/lib/server/issue-store";
import { getProjectAccess } from "@/lib/server/project-access";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { capabilityUnavailableResponse, isCapabilityUnavailableError } from "@/lib/server/capabilities";

/**
 * Manual commit links of an issue (MIN-1069): POST links a commit the user
 * designates by SHA or URL, DELETE unlinks one. The rule lives in
 * `commit-link.ts`, shared with Numo and the MCP.
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

type Refusal = CommitLinkRefusal | CommitUnlinkRefusal;

/** Refusal → the message key shown on screen, and its HTTP status. */
const REFUSALS = {
  invalid_commit_ref: ["commitInvalidRef", 400],
  no_repository: ["commitNoRepository", 400],
  commit_outside_repo: ["commitOutsideRepo", 400],
  commit_not_found: ["commitNotFound", 404],
  commit_in_several_repositories: ["commitInSeveralRepositories", 409],
  commit_in_pull_request: ["commitInPullRequest", 409],
  commit_not_linked: ["commitNotLinked", 404],
  commit_ambiguous: ["commitAmbiguous", 409],
} as const satisfies Record<Refusal, readonly [string, number]>;

async function refusal(code: Refusal, pullRequest?: OwningPullRequest): Promise<NextResponse> {
  const t = await getTranslations("ApiErrors");
  const [key, status] = REFUSALS[code];
  return NextResponse.json({
    error: key === "commitInPullRequest"
      ? t(key, { number: pullRequest?.number ?? 0 })
      : t(key),
    code,
    ...(pullRequest ? { pullRequest } : {}),
  }, { status });
}

/** The issue and the caller's right to change it, or the response that refuses. */
async function writableIssue(
  request: NextRequest,
  id: string,
): Promise<{ userId: string; issue: { id: string; projectId: string } } | NextResponse> {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");
  const rl = checkSessionRateLimit(auth.user.id, "issue-commit-link");
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }
  // RLS: an issue the caller cannot see is a 404, wherever it lives.
  const { data } = await issueStore(auth.supabase).select("id, project_id")
    .eq("id", id).is("deleted_at", null).maybeSingle();
  const found = data as { id: string; project_id: string } | null;
  if (!found) return NextResponse.json({ error: t("issueNotFound") }, { status: 404 });
  const access = await getProjectAccess(auth.user.id, found.project_id);
  if (!access) return NextResponse.json({ error: t("issueNotFound") }, { status: 404 });
  if (!access.canWrite) {
    return NextResponse.json({ error: t("readOnlyProject") }, { status: 403 });
  }
  return { userId: auth.user.id, issue: { id: found.id, projectId: found.project_id } };
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? body as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

async function forgeFailure(cause: unknown): Promise<NextResponse> {
  // The repository's forge is no longer offered by this instance (MIN-863).
  if (isCapabilityUnavailableError(cause)) return capabilityUnavailableResponse(cause.capabilityStatus.id);
  const t = await getTranslations("ApiErrors");
  if (isForgeApiError(cause)) {
    return NextResponse.json({ error: t("gitRepoNotFound") }, { status: 502 });
  }
  console.error("[api/issues/:id/commits] failed");
  return NextResponse.json({ error: t("databaseError") }, { status: 500 });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const scope = await writableIssue(request, id);
  if (scope instanceof NextResponse) return scope;
  const body = await readBody(request);
  if (!body) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  try {
    const result = await linkCommitToIssue({
      issue: scope.issue,
      ref: body.commit,
      closes: body.closes === true,
      actorId: scope.userId,
    });
    if (!result.ok) return refusal(result.code, result.pullRequest);
    return NextResponse.json({
      ok: true, already: result.already, commit: result.commit, status: result.status,
    });
  } catch (cause) {
    return forgeFailure(cause);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const scope = await writableIssue(request, id);
  if (scope instanceof NextResponse) return scope;
  const body = await readBody(request);
  if (!body) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  try {
    const result = await unlinkCommitFromIssue({
      issue: scope.issue, ref: body.commit, actorId: scope.userId,
    });
    if (!result.ok) return refusal(result.code, result.pullRequest);
    return NextResponse.json({ ok: true, sha: result.sha });
  } catch (cause) {
    return forgeFailure(cause);
  }
}
