import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The direct PR-management gestures of Numo (MIN-550): merge, rename /
 * re-describe, comment, edit a comment Numo posted itself.
 *
 * The forge is replaced wholesale — what we pin here is the GUARDRAIL work:
 * the merge pre-checks (draft and conflicts), forge-owned policy enforcement,
 * the ownership gate of the comment edit (bot identity on GitHub, Numo
 * signature elsewhere), the signature of Numo's comments, and the after-merge
 * bookkeeping (row + runs + issue status through the shared sync core).
 */

const ISSUE_OK = "11111111-1111-4111-8111-111111111111";
const ISSUE_FOREIGN = "22222222-2222-4222-8222-222222222222";
const PR_ROW_ID = "33333333-3333-4333-8333-333333333333";

const ctx = {
  projectId: "proj-1",
  userId: "user-1",
  model: "test-model",
  locale: "en",
  supabase: {} as never,
};

const { findPullRequest, listPullRequestsForIssues, reposForProject, upsertPullRequest, pullRequestIssueIds } =
  vi.hoisted(() => ({
    findPullRequest: vi.fn(),
    listPullRequestsForIssues: vi.fn(),
    reposForProject: vi.fn(),
    upsertPullRequest: vi.fn(),
    pullRequestIssueIds: vi.fn(),
  }));
const { resolveLinkedRepository } = vi.hoisted(() => ({
  resolveLinkedRepository: vi.fn(),
}));
const { forgeFor } = vi.hoisted(() => ({ forgeFor: vi.fn() }));
const { resolveProjectPullRequest } = vi.hoisted(() => ({
  resolveProjectPullRequest: vi.fn(),
}));
const { syncIssueStatusFromPr } = vi.hoisted(() => ({
  syncIssueStatusFromPr: vi.fn(),
}));
const { broadcastPrChanged } = vi.hoisted(() => ({ broadcastPrChanged: vi.fn() }));
const { signReviewBody } = vi.hoisted(() => ({
  signReviewBody: (body: string, model: string) =>
    `${body}\n\n---\n🤖 Reviewed by Numo (minddy) · ${model}`,
}));
const { getGithubAppSlug } = vi.hoisted(() => ({
  getGithubAppSlug: () => "minddy-app",
}));
const { assertIssueInProject } = vi.hoisted(() => ({
  assertIssueInProject: vi.fn(async (_db: unknown, issueId: string) =>
    issueId === ISSUE_FOREIGN
      ? { ok: false, error: "Issue not found in this project." }
      : { ok: true },
  ),
}));

vi.mock("@/lib/server/agent/pull-requests", async (original) => ({
  ...await original<typeof import("@/lib/server/agent/pull-requests")>(),
  findPullRequest,
  listPullRequestsForIssues,
  reposForProject,
  rowProvider: (row: { provider: string }) => row.provider,
  upsertPullRequest,
  pullRequestIssueIds,
}));
vi.mock("@/lib/server/agent/repo-access", () => ({ resolveLinkedRepository }));
vi.mock("@/lib/server/agent/pr-link", () => ({ resolveProjectPullRequest }));
vi.mock("@/lib/server/agent/forge", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/agent/forge")>();
  return { ...actual, forgeFor };
});
vi.mock("@/lib/server/agent/issue-status-sync", () => ({ syncIssueStatusFromPr }));
vi.mock("@/lib/server/agent/pr-live", () => ({ broadcastPrChanged }));
vi.mock("@/lib/server/agent/review-signature", () => ({ signReviewBody }));
vi.mock("@/lib/server/git/github-app", () => ({ getGithubAppSlug }));
vi.mock("@/lib/server/issue-reads", () => ({ assertIssueInProject }));

const { executePullRequestWriteTool } = await import("./pull-request-writes");
const { withPrOperation } = await import("@/lib/server/agent/pr-operation-lock");

const TARGET = {
  provider: "github" as const,
  repoFullName: "acme/app",
  defaultBranch: "main",
  token: "tok",
  linkId: "link-1",
  connectionId: "conn-1",
  externalRepoId: "ext-1",
};

const ROW = {
  id: PR_ROW_ID,
  provider: "github",
  repo_full_name: "acme/app",
  number: 42,
  url: "https://github.com/acme/app/pull/42",
  title: "Old title",
  state: "open" as const,
  author_login: null,
  author_avatar_url: null,
  head_branch: "feature",
  base_branch: "main",
  head_sha: "sha",
  issue_id: ISSUE_OK,
  opened_at: null,
  merged_at: null,
  updated_at: "2026-09-01T00:00:00.000Z",
  synced_at: "2026-09-01T00:00:00.000Z",
};

const forge = {
  provider: "github" as const,
  mergeMethods: ["merge", "squash", "rebase"] as const,
};

function forgeWith(overrides: Partial<Record<string, unknown>>) {
  return { ...forge, ...overrides };
}

beforeEach(() => {
  vi.clearAllMocks();
  findPullRequest.mockResolvedValue(ROW);
  listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [ROW]]]));
  reposForProject.mockResolvedValue([{ provider: "github", repoFullName: "acme/app" }]);
  resolveLinkedRepository.mockResolvedValue(TARGET);
  upsertPullRequest.mockResolvedValue(ROW);
  pullRequestIssueIds.mockResolvedValue([ISSUE_OK]);
  syncIssueStatusFromPr.mockResolvedValue(undefined);
  broadcastPrChanged.mockReturnValue(undefined);
  forgeFor.mockReturnValue(forge);
  resolveProjectPullRequest.mockResolvedValue({ pr: ROW });
});

// ── merge_pull_request ──────────────────────────────────────────────────────

describe("merge_pull_request", () => {
  const pr = (overrides: Record<string, unknown> = {}) => ({
    number: 42,
    url: ROW.url,
    state: "open",
    draft: false,
    merged: false,
    headSha: "sha",
    mergeable: true,
    mergeableState: "clean",
    ...overrides,
  });
  const run = (args: Record<string, unknown> = {}) =>
    executePullRequestWriteTool(ctx, "merge_pull_request", {
      issue_id: ISSUE_OK,
      ...args,
    });

  it("merges a clean pull request and settles the linked issue to done", async () => {
    forgeFor.mockReturnValue(
      forgeWith({
        getPullRequest: vi.fn().mockResolvedValue(pr()),
        mergePullRequest: vi.fn().mockResolvedValue(undefined),
      }),
    );

    const { result, success } = await run({ merge_method: "squash" });

    expect(success).toBe(true);
    expect(result).toMatchObject({
      number: 42,
      state: "merged",
      method: "squash",
      issue_status: "done",
    });
    expect(upsertPullRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "github",
        repoFullName: "acme/app",
        number: 42,
        state: "merged",
        issueId: ISSUE_OK,
      }),
    );
    expect(syncIssueStatusFromPr).toHaveBeenCalledWith(
      expect.objectContaining({
        issueId: ISSUE_OK,
        prState: "merged",
        forgeSync: "github",
      }),
    );
  });

  it("waits out a merge already running from the PR page instead of merging twice", async () => {
    const mergePullRequest = vi.fn().mockResolvedValue(undefined);
    forgeFor.mockReturnValue(forgeWith({
      getPullRequest: vi.fn().mockResolvedValue(pr()),
      mergePullRequest,
    }));
    let release!: () => void;
    const pageMerge = withPrOperation(
      { provider: "github", repoFullName: "acme/app", number: 42 },
      "merge",
      () => new Promise<void>((resolve) => { release = resolve; }),
    );

    const { result, success } = await run();

    expect(success).toBe(false);
    expect(result).toMatchObject({ error: expect.stringContaining("already being merged") });
    expect(mergePullRequest).not.toHaveBeenCalled();
    expect(upsertPullRequest).not.toHaveBeenCalled();
    release();
    await pageMerge;
  });

  it.each(["github", "gitlab"])("settles every current issue association after a %s merge", async (provider) => {
    const ids = ["issue-b", "issue-c", "issue-d"];
    pullRequestIssueIds.mockResolvedValue(ids);
    reposForProject.mockResolvedValue([{ provider, repoFullName: TARGET.repoFullName }]);
    resolveLinkedRepository.mockResolvedValue({ ...TARGET, provider });
    findPullRequest.mockResolvedValue({ ...ROW, provider });
    listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [{ ...ROW, provider }]]]));
    forgeFor.mockReturnValue(forgeWith({
      getPullRequest: vi.fn().mockResolvedValue(pr()),
      mergePullRequest: vi.fn().mockResolvedValue(undefined),
    }));
    expect((await run()).result).toMatchObject({ state: "merged", issue_status: "done" });
    expect(pullRequestIssueIds).toHaveBeenCalledWith(PR_ROW_ID);
    expect(syncIssueStatusFromPr.mock.calls.map(([input]) => input.issueId)).toEqual(ids);
    expect(syncIssueStatusFromPr).toHaveBeenCalledWith({
      issueId: "issue-d", actorId: ctx.userId, prState: "merged", openedAt: null,
      forgeSync: provider,
    });
  });

  it("keeps a merged PR without current associations from updating its former primary issue", async () => {
    pullRequestIssueIds.mockResolvedValue([]);
    forgeFor.mockReturnValue(forgeWith({
      getPullRequest: vi.fn().mockResolvedValue(pr()),
      mergePullRequest: vi.fn().mockResolvedValue(undefined),
    }));
    const { result } = await run();
    expect(result).toMatchObject({ state: "merged" });
    expect(result).not.toHaveProperty("issue_status");
    expect(syncIssueStatusFromPr).not.toHaveBeenCalled();
  });

  it("refuses a draft, a closed pull request and a conflicting one before calling the forge", async () => {
    for (const [state, fragment] of [
      [pr({ draft: true }), "draft"],
      [pr({ state: "closed" }), "closed"],
      [pr({ mergeable: false, mergeableState: "dirty" }), "conflicts"],
    ] as const) {
      forgeFor.mockReturnValueOnce(
        forgeWith({ getPullRequest: vi.fn().mockResolvedValue(state) }),
      );
      const { result, success } = await run();
      expect(success).toBe(false);
      expect((result as { error: string }).error).toContain(fragment);
    }
    expect(upsertPullRequest).not.toHaveBeenCalled();
  });

  it("lets the forge enforce required checks without inspecting the aggregate CI state", async () => {
    for (const state of ["failure", "pending"] as const) {
      const listChecks = vi.fn().mockResolvedValue({ state });
      const mergePullRequest = vi.fn().mockResolvedValue(undefined);
      forgeFor.mockReturnValueOnce(
        forgeWith({
          getPullRequest: vi.fn().mockResolvedValue(
            pr({ mergeable: true, mergeableState: "unstable" }),
          ),
          listChecks,
          mergePullRequest,
        }),
      );

      const { success } = await run();

      expect(success).toBe(true);
      expect(listChecks).not.toHaveBeenCalled();
      expect(mergePullRequest).toHaveBeenCalledOnce();
    }
  });

  it("reports a pull request that is already merged without touching the forge", async () => {
    const mergePullRequest = vi.fn();
    forgeFor.mockReturnValue(
      forgeWith({
        getPullRequest: vi.fn().mockResolvedValue(pr({ merged: true })),
        mergePullRequest,
      }),
    );
    const { result, success } = await run();
    expect(success).toBe(true);
    expect(result).toMatchObject({ state: "merged", note: expect.any(String) });
    expect(mergePullRequest).not.toHaveBeenCalled();
  });

  it("refuses a merge method the forge does not offer", async () => {
    const { result, success } = await run({ merge_method: "rebase_merge" });
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain("merge_method");
  });
});

// ── update_pull_request ─────────────────────────────────────────────────────

describe("update_pull_request", () => {
  it("renames the pull request and keeps the row title in sync", async () => {
    const updatePullRequestTitle = vi
      .fn()
      .mockResolvedValue({ ...ROW, title: "New title" });
    forgeFor.mockReturnValue(
      forgeWith({ updatePullRequestTitle, updatePullRequestBody: vi.fn() }),
    );

    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "update_pull_request",
      { issue_id: ISSUE_OK, title: "New title" },
    );

    expect(success).toBe(true);
    expect(result).toMatchObject({ number: 42, title: "New title" });
    expect(updatePullRequestTitle).toHaveBeenCalledWith(
      expect.objectContaining({ number: 42, title: "New title" }),
    );
    expect(upsertPullRequest).toHaveBeenCalledWith(
      expect.objectContaining({ title: "New title", state: "open" }),
    );
  });

  it("rewrites the description without touching the title", async () => {
    const getPullRequest = vi.fn().mockResolvedValue(ROW);
    const updatePullRequestBody = vi.fn().mockResolvedValue(ROW);
    forgeFor.mockReturnValue(
      forgeWith({ getPullRequest, updatePullRequestBody, updatePullTitle: undefined }),
    );

    const { success } = await executePullRequestWriteTool(ctx, "update_pull_request", {
      issue_id: ISSUE_OK,
      body: "New description",
    });

    expect(success).toBe(true);
    expect(getPullRequest).toHaveBeenCalled();
    expect(updatePullRequestBody).toHaveBeenCalled();
    expect(upsertPullRequest).not.toHaveBeenCalled();
  });

  it("refuses a call without title nor body", async () => {
    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "update_pull_request",
      { issue_id: ISSUE_OK },
    );
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain("title and/or a body");
  });
});

// ── post_pull_request_comment ────────────────────────────────────────────────────

describe("post_pull_request_comment", () => {
  it("posts the comment signed as Numo", async () => {
    const createPullRequestComment = vi
      .fn()
      .mockResolvedValue({ id: 7, html_url: "https://github.com/acme/app/pull/42#issuecomment-7" });
    forgeFor.mockReturnValue(forgeWith({ createPullRequestComment }));

    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "post_pull_request_comment",
      { issue_id: ISSUE_OK, body: "Looks good." },
    );

    expect(success).toBe(true);
    expect(result).toMatchObject({ id: 7 });
    const body = createPullRequestComment.mock.calls[0][0].body as string;
    expect(body).toContain("Looks good.");
    expect(body).toMatch(/🤖 Reviewed by Numo \(minddy\) · test-model/);
  });

  it("refuses an empty body", async () => {
    const { success } = await executePullRequestWriteTool(ctx, "post_pull_request_comment", {
      issue_id: ISSUE_OK,
      body: "   ",
    });
    expect(success).toBe(false);
  });
});

// ── edit_own_pull_request_comment ───────────────────────────────────────────

describe("edit_own_pull_request_comment", () => {
  const run = (comments: unknown[], args: Record<string, unknown>) => {
    forgeFor.mockReturnValue(
      forgeWith({
        listPullRequestComments: vi.fn().mockResolvedValue(comments),
        updatePullRequestComment: vi
          .fn()
          .mockResolvedValue({ id: 7, html_url: "https://u" }),
      }),
    );
    return executePullRequestWriteTool(ctx, "edit_own_pull_request_comment", {
      issue_id: ISSUE_OK,
      ...args,
    });
  };

  it("rewrites a comment Numo authored under its bot identity", async () => {
    const { result, success } = await run(
      [{ id: 7, body: "old", user: { login: "minddy-app[bot]", avatar_url: null }, created_at: "" }],
      { comment_id: 7, body: "new" },
    );
    expect(success).toBe(true);
    expect(result).toMatchObject({ id: 7 });
  });

  it("accepts a GitLab comment recognized by the Numo signature", async () => {
    reposForProject.mockResolvedValue([{ provider: "gitlab", repoFullName: TARGET.repoFullName }]);
    resolveLinkedRepository.mockResolvedValue({ ...TARGET, provider: "gitlab" });
    listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [{ ...ROW, provider: "gitlab" }]]]));
    const { success } = await run(
      [
        {
          id: 7,
          body: "old\n\n---\n🤖 Reviewed by Numo (minddy) · test-model",
          user: { login: "someone", avatar_url: null },
          created_at: "",
        },
      ],
      { comment_id: 7, body: "new" },
    );
    expect(success).toBe(true);
  });

  it("refuses a human comment", async () => {
    const { result, success } = await run(
      [{ id: 7, body: "old", user: { login: "human", avatar_url: null }, created_at: "" }],
      { comment_id: 7, body: "new" },
    );
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain("not posted by you");
  });

  it("refuses an unknown comment id", async () => {
    const { success } = await run([], { comment_id: 7, body: "new" });
    expect(success).toBe(false);
  });

  it("refuses a call without comment_id", async () => {
    const { success } = await run([], { body: "new" });
    expect(success).toBe(false);
  });
});

// ── resolve_pull_request_threads ────────────────────────────────────────────

describe("resolve_pull_request_threads", () => {
  const thread = (rootCommentId: number, threadId: string, resolved: boolean) => ({
    rootCommentId,
    threadId,
    resolved,
    resolvedBy: null,
  });
  const run = (
    threads: unknown[],
    args: Record<string, unknown>,
    overrides: Partial<Record<string, unknown>> = {},
  ) => {
    const listReviewThreads = vi.fn().mockResolvedValue(threads);
    const setReviewThreadResolved = vi.fn().mockResolvedValue(undefined);
    forgeFor.mockReturnValue(
      forgeWith({ listReviewThreads, setReviewThreadResolved, ...overrides }),
    );
    return executePullRequestWriteTool(ctx, "resolve_pull_request_threads", {
      issue_id: ISSUE_OK,
      ...args,
    });
  };

  it("resolves conversations by root comment id, under the installation token", async () => {
    const { result, success } = await run(
      [thread(11, "PRRT_1", false), thread(22, "PRRT_2", false)],
      { comment_ids: [11, 22] },
    );

    expect(success).toBe(true);
    expect(result).toMatchObject({
      resolved: true,
      changed: [11, 22],
      unchanged: [],
      unknown: [],
    });
    expect(forgeFor().setReviewThreadResolved).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "tok",
        repoFullName: "acme/app",
        number: 42,
        threadId: "PRRT_1",
        resolved: true,
      }),
    );
    // The PR page follows the change like a human resolution.
    expect(broadcastPrChanged).toHaveBeenCalledWith(PR_ROW_ID, ["reviewComments"]);
  });

  it("reopens with resolved: false", async () => {
    const { result } = await run([thread(22, "PRRT_2", true)], {
      comment_ids: [22],
      resolved: false,
    });
    expect(result).toMatchObject({ resolved: false, changed: [22] });
    expect(forgeFor().setReviewThreadResolved).toHaveBeenCalledWith(
      expect.objectContaining({ threadId: "PRRT_2", resolved: false }),
    );
  });

  it("reports conversations already in the target state without touching the forge", async () => {
    const { result, success } = await run(
      [thread(11, "PRRT_1", true)],
      { comment_ids: [11] },
    );
    expect(success).toBe(true);
    expect(result).toMatchObject({ changed: [], unchanged: [11] });
    expect(forgeFor().setReviewThreadResolved).not.toHaveBeenCalled();
    expect(broadcastPrChanged).not.toHaveBeenCalled();
  });

  it("reports unknown ids and fails only when nothing definite happened", async () => {
    const onlyUnknown = await run([], { comment_ids: [99] });
    expect(onlyUnknown.success).toBe(false);
    expect(onlyUnknown.result).toMatchObject({ unknown: [99] });

    const mixed = await run([thread(11, "PRRT_1", false)], {
      comment_ids: [11, 99],
    });
    expect(mixed.success).toBe(true);
    expect(mixed.result).toMatchObject({ changed: [11], unknown: [99] });
  });

  it("lands the rest of the batch when one conversation is refused by the forge", async () => {
    const { GithubApiError } = await import("@/lib/server/agent/pr");
    const setReviewThreadResolved = vi
      .fn()
      .mockRejectedValueOnce(new GithubApiError("thread moved", 422))
      .mockResolvedValueOnce(undefined);
    const { result, success } = await run(
      [thread(11, "PRRT_1", false), thread(22, "PRRT_2", false)],
      { comment_ids: [11, 22] },
      { setReviewThreadResolved },
    );
    expect(success).toBe(true);
    expect(result).toMatchObject({
      changed: [22],
      failed: [{ id: 11, error: expect.stringContaining("422") }],
    });
  });

  it("refuses with a readable error when the conversations are unreadable", async () => {
    const { GithubApiError } = await import("@/lib/server/agent/pr");
    const { result, success } = await run([], { comment_ids: [11] }, {
      listReviewThreads: vi
        .fn()
        .mockRejectedValue(new GithubApiError("forbidden", 403)),
    });
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain("403");
    expect(forgeFor().setReviewThreadResolved).not.toHaveBeenCalled();
  });

  it("refuses a call without root comment ids", async () => {
    const { success } = await run([], {});
    expect(success).toBe(false);
  });

  it("deduplicates the batch: a repeated root id fires a single forge call", async () => {
    const { result, success } = await run(
      [thread(11, "PRRT_1", false)],
      { comment_ids: [11, 11, 11] },
    );
    expect(success).toBe(true);
    expect(result).toMatchObject({ changed: [11] });
    expect(forgeFor().setReviewThreadResolved).toHaveBeenCalledTimes(1);
  });

  it("caps the batch at fifty conversations", async () => {
    const refused = await run([], {
      comment_ids: Array.from({ length: 51 }, (_, i) => i + 1),
    });
    expect(refused.success).toBe(false);
    expect((refused.result as { error: string }).error).toContain("At most");
  });
});

// ── Resolution shared with read_pull_request ────────────────────────────────

describe("resolution", () => {
  it("refuses both targets — or none — at once", async () => {
    for (const args of [
      { issue_id: ISSUE_OK, pull_request_id: PR_ROW_ID },
      { issue_id: ISSUE_OK, pull_request: "#42" },
      {},
    ]) {
      const { result, success } = await executePullRequestWriteTool(
        ctx,
        "merge_pull_request",
        args,
      );
      expect(success).toBe(false);
      expect((result as { error: string }).error).toContain(
        "exactly one of issue_id, pull_request_id or pull_request",
      );
    }
  });

  it("refuses a pull request outside the project's repository", async () => {
    findPullRequest.mockResolvedValue({ ...ROW, repo_full_name: "other/repo" });
    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "merge_pull_request",
      { pull_request_id: PR_ROW_ID },
    );
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain(
      "not available in this project",
    );
  });

  it("refuses an issue of another project before any forge call", async () => {
    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "merge_pull_request",
      { issue_id: ISSUE_FOREIGN },
    );
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain(
      "not found in this project",
    );
  });

  // MIN-1004: on the board, the user names a PR attached to no issue by its
  // number; nothing in context carries its minddy id.
  it("merges a pull request attached to no issue, designated by its number", async () => {
    const unlinked = { ...ROW, issue_id: null };
    resolveProjectPullRequest.mockResolvedValue({ pr: unlinked });
    pullRequestIssueIds.mockResolvedValue([]);
    const mergePullRequest = vi.fn().mockResolvedValue(undefined);
    forgeFor.mockReturnValue(forgeWith({
      getPullRequest: vi.fn().mockResolvedValue({
        number: 42, url: ROW.url, state: "open", draft: false, merged: false,
        headSha: "sha", mergeable: true, mergeableState: "clean",
      }),
      mergePullRequest,
    }));

    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "merge_pull_request",
      { pull_request: "#42" },
    );

    expect(success).toBe(true);
    expect(result).toMatchObject({ number: 42, state: "merged" });
    expect(resolveProjectPullRequest).toHaveBeenCalledWith({
      projectId: "proj-1",
      ref: "#42",
      userId: "user-1",
    });
    expect(mergePullRequest).toHaveBeenCalledWith(
      expect.objectContaining({ repoFullName: "acme/app", number: 42 }),
    );
    expect(listPullRequestsForIssues).not.toHaveBeenCalled();
  });

  it("ignores the pull requests of a repository the project no longer links", async () => {
    const mergePullRequest = vi.fn().mockResolvedValue(undefined);
    forgeFor.mockReturnValue(forgeWith({
      getPullRequest: vi.fn().mockResolvedValue({
        number: 42, url: ROW.url, state: "open", draft: false, merged: false,
        headSha: "sha", mergeable: true, mergeableState: "clean",
      }),
      mergePullRequest,
    }));
    listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [
      { ...ROW, id: "pr-row-old", number: 7, repo_full_name: "acme/former" },
      ROW,
    ]]]));
    const { success } = await executePullRequestWriteTool(ctx, "merge_pull_request", { issue_id: ISSUE_OK });
    expect(success).toBe(true);
    expect(mergePullRequest).toHaveBeenCalledWith(
      expect.objectContaining({ repoFullName: "acme/app", number: ROW.number }),
    );
  });

  it("refuses an issue with several live pull requests instead of guessing (MIN-1227)", async () => {
    listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [
      ROW,
      { ...ROW, id: "pr-row-2", number: 43, state: "draft", title: "Second step" },
      { ...ROW, id: "pr-row-3", number: 40, state: "merged", title: "First step" },
    ]]]));
    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "merge_pull_request",
      { issue_id: ISSUE_OK },
    );
    expect(success).toBe(false);
    const { error } = result as { error: string };
    expect(error).toContain("#42 (open) Old title");
    expect(error).toContain("#43 (draft) Second step");
    expect(error).not.toContain("#40");
    expect(forgeFor).not.toHaveBeenCalled();
  });

  it("acts in the repository the pull request is in, among several (MIN-1337)", async () => {
    const mobile = { provider: "gitlab" as const, repoFullName: "acme/mobile" };
    reposForProject.mockResolvedValue([{ provider: "github", repoFullName: "acme/app" }, mobile]);
    findPullRequest.mockResolvedValue({ ...ROW, provider: "gitlab", repo_full_name: "acme/mobile" });
    resolveLinkedRepository.mockResolvedValue({ ...TARGET, ...mobile });
    const createPullRequestComment = vi.fn().mockResolvedValue({ id: 1, url: "https://gitlab.com/c/1" });
    forgeFor.mockReturnValue(forgeWith({ createPullRequestComment }));
    await executePullRequestWriteTool(ctx, "post_pull_request_comment", { pull_request_id: PR_ROW_ID, body: "Hello" });
    expect(resolveLinkedRepository).toHaveBeenCalledWith("proj-1", mobile);
    expect(createPullRequestComment).toHaveBeenCalledWith(expect.objectContaining({ repoFullName: "acme/mobile", number: 42 }));

    // Two live pull requests can share a number: only their URLs name them.
    listPullRequestsForIssues.mockResolvedValue(new Map([[ISSUE_OK, [
      ROW, { ...ROW, id: "mr-42", provider: "gitlab", repo_full_name: "acme/mobile", url: "https://gitlab.com/acme/mobile/-/merge_requests/42" },
    ]]]));
    const { result } = await executePullRequestWriteTool(ctx, "merge_pull_request", { issue_id: ISSUE_OK });
    const { error } = result as { error: string };
    expect(error).toContain("https://github.com/acme/app/pull/42 (open)");
    expect(error).toContain("https://gitlab.com/acme/mobile/-/merge_requests/42 (open)");
    expect(error).toContain("set to the URL");
  });

  it("points to list_pull_requests when no pull request carries that number", async () => {
    resolveProjectPullRequest.mockResolvedValue({ error: "not_found" });
    const { result, success } = await executePullRequestWriteTool(
      ctx,
      "merge_pull_request",
      { pull_request: 404 },
    );
    expect(success).toBe(false);
    expect((result as { error: string }).error).toContain("list_pull_requests");
    expect(forgeFor).not.toHaveBeenCalled();
  });
});
