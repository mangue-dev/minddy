import { NextResponse, type NextRequest } from "next/server";

import { MAX_PULL_REQUEST_LINKS, pullRequestLinkRef } from "@/lib/pull-request-link";
import { getAuthedUser } from "@/lib/server/api-auth";
import { findPullRequestByNumber, listVisibleRepos, repoSyncKey } from "@/lib/server/agent/pull-requests";

const MAX_URL_LENGTH = 2048;

/**
 * The pull requests minddy holds for a set of forge links, with the state of
 * each, in the order given:
 * `null` when the link is something else, or when the pull request is unknown
 * or outside the repositories the viewer's projects link. Reads the database
 * only; a body keeps repository names out of request logs.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as { urls?: unknown } | null;
  const urls = body?.urls;
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > MAX_PULL_REQUEST_LINKS ||
      !urls.every((url): url is string => typeof url === "string" && url.length <= MAX_URL_LENGTH)) {
    return NextResponse.json({ code: "invalid" }, { status: 400 });
  }

  const refs = urls.map(pullRequestLinkRef);
  if (refs.every((ref) => ref === null)) return NextResponse.json({ prIds: refs, states: refs });
  const visible = new Map(
    (await listVisibleRepos(auth.supabase)).map((repo) =>
      [repoSyncKey(repo.provider, repo.repoFullName).toLowerCase(), repo] as const),
  );
  const found = await Promise.all(refs.map(async (ref) => {
    const repo = ref && visible.get(repoSyncKey(ref.provider, ref.repoFullName).toLowerCase());
    if (!ref || !repo) return null;
    // The stored spelling of the name: a link may use another case.
    const pr = await findPullRequestByNumber({
      provider: repo.provider, repoFullName: repo.repoFullName, number: ref.number,
    });
    return pr;
  }));
  return NextResponse.json({
    prIds: found.map((pr) => pr?.id ?? null),
    states: found.map((pr) => pr?.state ?? null),
  });
}
