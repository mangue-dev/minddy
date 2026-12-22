import { listIssuePullRequests } from "@/lib/server/agent/issue-pull-requests";
import { issueStore } from "@/lib/server/issue-store";
import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { listIssuePullRequestItems, pickIssuePullRequests } from "@/lib/server/agent/activity";
import { listPullRequestsForIssues } from "@/lib/server/agent/pull-requests";

/**
 * The pull requests of an issue, in every state, for the side panel:
 * `pullRequest` is the one its header chip shows (MIN-163; a live PR wins over
 * a newer terminal one), `pullRequests` the whole list with titles for the
 * issue's properties (MIN-1227).
 */

type RouteContext = { params: Promise<{ id: string }> };

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  // RLS: the caller must be able to see the issue. The link read uses the same
  // RLS client and runs beside it; its outcome is only used once the issue is.
  const prsRead = listIssuePullRequests(auth.supabase, { issueId: id });
  prsRead.catch(() => {});
  const { data: issue } = await issueStore(auth.supabase).select("id").eq("id", id).maybeSingle();
  if (!issue) return NextResponse.json({ error: "Issue not found" }, { status: 404 });

  const prs = await prsRead;
  // Titles are encrypted at rest, so they come from the decoded service read;
  // only the pull requests the caller's own read returned are listed.
  const titles = new Map<string, string | null>();
  if (prs.length > 0) {
    const decoded = (await listPullRequestsForIssues([id])).get(id) ?? [];
    for (const pr of decoded) titles.set(pr.id, pr.title);
  }
  return NextResponse.json({
    pullRequest: pickIssuePullRequests(prs)[id] ?? null,
    pullRequests: listIssuePullRequestItems(prs, titles),
  });
}
