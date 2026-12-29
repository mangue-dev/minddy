import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

/**
 * The two forge webhook receivers at the gate (MIN-333).
 *
 * `webhook-tenant-isolation.test.ts` holds the mechanics of the secret and the
 * routing; this file holds what the ROUTE does with them: the response code
 * and, above all, what is processed or not. That is the half that counts
 * against an attacker, since a 401 written after the work was done protects
 * nothing.
 *
 * Three promises, the same on both sides:
 * · no material to verify → 503, nothing processed (the forge re-delivers);
 * · a token from another tenant → 401, nothing processed;
 * · a delivery already seen → acknowledged without being replayed.
 */

process.env.GIT_TOKEN_ENCRYPTION_SECRET = "test-secret-for-forge-envelopes-32ch";

interface Row extends Record<string, unknown> {}

let linkRows: Row[] = [];
/** Delivery identifiers already registered. */
let deliveries: string[] = [];

function linksTable() {
  const filters: ((row: Row) => boolean)[] = [];
  const query: Record<string, unknown> = {};
  const matching = () => linkRows.filter((row) => filters.every((f) => f(row)));
  let patch: Record<string, unknown> | null = null;
  query.select = () => query;
  query.eq = (column: string, value: unknown) => {
    filters.push((row) => row[column] === value);
    return query;
  };
  query.is = () => query;
  query.in = () => query;
  query.limit = () => query;
  query.update = (values: Record<string, unknown>) => {
    patch = values;
    return query;
  };
  query.maybeSingle = async () => ({ data: matching()[0] ?? null, error: null });
  query.then = (onFulfilled: (value: unknown) => unknown) => {
    const rows = matching();
    if (patch) for (const row of rows) Object.assign(row, patch);
    return Promise.resolve({ data: rows, error: null }).then(onFulfilled);
  };
  return query;
}

/** The anti-replay table: the primary key rejects a repeat (23505). */
function deliveriesTable() {
  return {
    insert: async (row: { provider: string; delivery_id: string }) => {
      const key = `${row.provider}:${row.delivery_id}`;
      if (deliveries.includes(key)) {
        return { error: { code: "23505", message: "duplicate key" } };
      }
      deliveries.push(key);
      return { error: null };
    },
    delete: () => {
      const filters: Record<string, unknown> = {};
      const query: Record<string, unknown> = {
        eq: (column: string, value: unknown) => {
          filters[column] = value;
          if (filters.provider !== undefined && filters.delivery_id !== undefined) {
            deliveries = deliveries.filter((key) => key !== `${filters.provider}:${filters.delivery_id}`);
            return Promise.resolve({ error: null });
          }
          return query;
        },
      };
      return query;
    },
  };
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) =>
      name === "forge_webhook_deliveries" ? deliveriesTable() : linksTable(),
  }),
}));

/** The receiver's real work, reduced to a probe: was it done? */
const syncRemoteIssueEvent = vi.fn(async () => {});
const syncGithubIssueComment = vi.fn(async () => {});
const syncGithubIssueDependency = vi.fn(async () => {});
vi.mock("@/lib/server/git/issue-sync", () => ({
  syncRemoteIssueEvent: (...a: unknown[]) => syncRemoteIssueEvent(...(a as [])),
  syncGithubIssueComment: (...a: unknown[]) => syncGithubIssueComment(...(a as [])),
  syncGithubIssueDependency: (...a: unknown[]) => syncGithubIssueDependency(...(a as [])),
}));

const rotateGitlabWebhookSecret = vi.fn(async () => {});
vi.mock("@/lib/server/git/gitlab-app", () => ({
  rotateGitlabWebhookSecret: (...a: unknown[]) =>
    rotateGitlabWebhookSecret(...(a as [])),
}));

const verifyHmacSignature = vi.fn(() => true);
vi.mock("@/lib/server/forge-relay/hmac", () => ({
  verifyHmacSha256Signature: (...a: unknown[]) => verifyHmacSignature(...(a as [])),
}));

vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (fn: () => Promise<unknown>) => {
    void fn();
  },
}));

vi.mock("@/lib/server/agent/runs", () => ({
  syncPrState: async () => [],
  findRunsForPr: async () => [],
}));
vi.mock("@/lib/server/agent/issue-status-sync", () => ({
  syncIssueStatusFromPr: async () => {},
}));
const recordForgePrGesture = vi.fn(async () => {});
const applyForgePrToIssue = vi.fn(async (_opts: Record<string, unknown>) => {});
vi.mock("@/lib/server/agent/pr-activity", () => ({
  applyForgePrToIssue: (opts: Record<string, unknown>) => applyForgePrToIssue(opts),
  isPrActionEcho: async () => false,
  recordForgePrActionEvents: async () => {},
  recordForgePrGesture,
  notifyForgePrAction: async () => {},
}));
const notifyPullRequestOwners = vi.fn(async (..._args: unknown[]) => {});
const notifyPullRequestChecksFailed = vi.fn(async (..._args: unknown[]) => {});
vi.mock("@/lib/server/agent/pr-notify", () => ({
  notifyPullRequestOpened: async () => {},
  notifyPullRequestReviewRequested: async () => {},
  notifyPullRequestOwners,
  notifyPullRequestChecksFailed,
}));
const findPullRequestByNumber = vi.fn(async (): Promise<Record<string, unknown> | null> => null);
const upsertPullRequestWithOutcome = vi.fn(
  async (): Promise<{ row: Record<string, unknown> | null; applied: boolean }> => ({ row: null, applied: false }),
);
const recordPrCommentEditQuiet = vi.fn(async () => {});
vi.mock("@/lib/server/agent/pr-comment-edits", () => ({ recordPrCommentEditQuiet }));
const findPullRequestsByHeadSha = vi.fn(async (): Promise<Record<string, unknown>[]> => []);
vi.mock("@/lib/server/agent/pull-requests", () => ({
  findPullRequestByNumber: (...a: unknown[]) => findPullRequestByNumber(...(a as [])),
  findPullRequestsByHeadSha: (...a: unknown[]) => findPullRequestsByHeadSha(...(a as [])),
  resolveIssueForPr: async () => null,
  upsertPullRequest: async () => null,
  upsertPullRequestWithOutcome,
}));
const syncPrCommentToIssues = vi.fn(async () => {});
const backfillPendingPrComments = vi.fn(async () => {});
vi.mock("@/lib/server/code-sessions/repository", () => ({ followPullRequests: async () => {} }));
// Auto-fix of a code conversation's pull request (MIN-1252): what the receivers hand it.
const enablePendingAutoMerge = vi.fn(async (_pullRequests: unknown[]) => {});
vi.mock("@/lib/server/code-sessions/pull-request-defaults", () => ({
  enablePendingAutoMerge: (pullRequests: unknown[]) => enablePendingAutoMerge(pullRequests),
}));
const checkCodeAutoFix = vi.fn(async (_pullRequests: unknown[]) => {});
vi.mock("@/lib/server/code-sessions/auto-fix", () => ({
  checkCodeAutoFix: (pullRequests: unknown[]) => checkCodeAutoFix(pullRequests),
}));
vi.mock("@/lib/server/agent/pr-comment-sync", () => ({
  syncPrCommentToIssues: (...a: unknown[]) => syncPrCommentToIssues(...(a as [])),
  backfillPendingPrComments: (...a: unknown[]) => backfillPendingPrComments(...(a as [])),
}));
const handleForgeNumoMention = vi.fn(async () => {});
vi.mock("@/lib/server/agent/pr-mention", () => ({
  handleForgeNumoMention: (...a: unknown[]) => handleForgeNumoMention(...(a as [])),
}));
// Background Numo's forge signals (MIN-926): the journal write is the probe.
const journalPullRequestSignal = vi.fn(async (_input: Record<string, unknown>) => 1);
vi.mock("@/lib/server/numo/forge-signals", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/numo/forge-signals")>(),
  journalPullRequestSignal: (input: Record<string, unknown>) => journalPullRequestSignal(input),
}));
const scanPullRequestSecurity = vi.fn(async (_pullRequest: unknown) => {});
vi.mock("@/lib/server/agent/pr-security-scan", () => ({
  scanPullRequestSecurity: (pullRequest: unknown) => scanPullRequestSecurity(pullRequest),
}));
vi.mock("@/lib/server/agent/pr-live", () => ({
  broadcastPrChanged: () => {},
  broadcastPrChangedByNumber: async () => {},
}));

// Managed forge relay (docs/managed-forge-relay-plan.md): off by default in
// this file (self-hosted behavior); the fan-out suite flips it on.
let managedForge = false;
const enqueueRelayDeliveryForPayload = vi.fn(async (): Promise<string | null> => null);
vi.mock("@/lib/managed-services", () => ({
  isManagedForgeEnabled: () => managedForge,
}));
vi.mock("@/lib/server/forge-relay/fanout", () => ({
  enqueueRelayDeliveryForPayload: (...args: unknown[]) =>
    enqueueRelayDeliveryForPayload(...(args as [])),
}));

const { ensureRepoWebhookSecret } = await import(
  "@/lib/server/git/webhook-secret"
);
const { POST: gitlabPOST } = await import("@/app/api/webhooks/gitlab/route");
const { POST: githubPOST } = await import("@/app/api/webhooks/github/route");

const GITLAB_ISSUE = {
  object_kind: "issue",
  project: { id: 1001, path_with_namespace: "acme/app" },
  object_attributes: { iid: 7, title: "Une issue", action: "open", state: "opened" },
};

const GITHUB_ISSUE = {
  action: "opened",
  issue: { number: 7, title: "Une issue", state: "open" },
  repository: { id: 9001, full_name: "acme/app" },
};

function gitlabRequest(
  token: string | null,
  opts: { deliveryId?: string; body?: unknown } = {},
) {
  const headers = new Headers({ "content-type": "application/json" });
  if (token !== null) headers.set("x-gitlab-token", token);
  headers.set("x-gitlab-event-uuid", opts.deliveryId ?? crypto.randomUUID());
  return new Request("https://minddy.app/api/webhooks/gitlab", {
    method: "POST",
    headers,
    body: JSON.stringify(opts.body ?? GITLAB_ISSUE),
  }) as unknown as Parameters<typeof gitlabPOST>[0];
}

function githubRequest(
  opts: { deliveryId?: string; event?: string; body?: unknown } = {},
) {
  return new Request("https://minddy.app/api/webhooks/github", {
    method: "POST",
    headers: new Headers({
      "content-type": "application/json",
      "x-github-event": opts.event ?? "issues",
      "x-hub-signature-256": "sha256=whatever",
      "x-github-delivery": opts.deliveryId ?? crypto.randomUUID(),
    }),
    body: JSON.stringify(opts.body ?? GITHUB_ISSUE),
  }) as unknown as Parameters<typeof githubPOST>[0];
}

function link(overrides: Row = {}): Row {
  return {
    id: "link-1",
    project_id: "project-1",
    provider: "gitlab",
    connection_id: "conn-1",
    external_repo_id: "1001",
    repo_full_name: "acme/app",
    issue_sync_enabled: true,
    webhook_secret_encrypted: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  findPullRequestByNumber.mockResolvedValue(null);
  findPullRequestsByHeadSha.mockResolvedValue([]);
  verifyHmacSignature.mockReturnValue(true);
  managedForge = false;
  enqueueRelayDeliveryForPayload.mockResolvedValue(null);
  linkRows = [
    link(),
    link({
      id: "link-github",
      project_id: "project-github",
      provider: "github",
      connection_id: "conn-github",
      external_repo_id: "9001",
    }),
  ];
  deliveries = [];
  process.env.GIT_TOKEN_ENCRYPTION_SECRET = "test-secret-for-forge-envelopes-32ch";
  delete process.env.GITLAB_WEBHOOK_SECRET;
  process.env.GITHUB_WEBHOOK_SECRET = "github-app-secret";
  delete process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET;
});

describe("POST /api/webhooks/gitlab", () => {
  it("no material to verify → 503, nothing processed", async () => {
    delete process.env.GIT_TOKEN_ENCRYPTION_SECRET;
    const response = await gitlabPOST(gitlabRequest("n'importe quoi"));
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("does not use the legacy token without encryption for immediate rotation", async () => {
    delete process.env.GIT_TOKEN_ENCRYPTION_SECRET;
    process.env.GITLAB_WEBHOOK_SECRET = "legacy-global-secret";

    const response = await gitlabPOST(gitlabRequest("legacy-global-secret"));
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
    expect(rotateGitlabWebhookSecret).not.toHaveBeenCalled();
  });

  it("a token from another repository returns 401 without processing", async () => {
    linkRows = [
      link({ id: "link-a", project_id: "project-a", external_repo_id: "1001" }),
      link({ id: "link-b", project_id: "project-b", external_repo_id: "2002" }),
    ];
    await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const other = await ensureRepoWebhookSecret({
      provider: "gitlab",
      externalRepoId: "2002",
    });

    // The maintainer of repository 2002 reads his token at home and signs for 1001.
    const response = await gitlabPOST(gitlabRequest(other));
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("repository token → 200, and the issue is synchronized", async () => {
    const secret = await ensureRepoWebhookSecret({
      provider: "gitlab",
      externalRepoId: "1001",
    });
    const response = await gitlabPOST(gitlabRequest(secret));
    expect(response.status).toBe(200);
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
    expect(rotateGitlabWebhookSecret).not.toHaveBeenCalled();
  });

  it("rejects a repository name that is not bound to the authenticated id", async () => {
    const secret = await ensureRepoWebhookSecret({
      provider: "gitlab",
      externalRepoId: "1001",
    });
    const response = await gitlabPOST(
      gitlabRequest(secret, {
        body: {
          ...GITLAB_ISSUE,
          project: { id: 1001, path_with_namespace: "victim/private" },
        },
      }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "invalid repository" });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
    expect(linkRows[0].repo_full_name).toBe("acme/app");
  });

  it("mirrors a merge request note to the linked tickets, threaded by its discussion", async () => {
    const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const response = await gitlabPOST(gitlabRequest(secret, {
      body: {
        object_kind: "note",
        user: { id: 3, username: "jdoe" },
        project: { id: 1001, path_with_namespace: "acme/app" },
        merge_request: { iid: 7 },
        object_attributes: {
          id: 55, noteable_type: "MergeRequest", type: "DiffNote", note: "Can this be null?",
          discussion_id: "d1", position: { new_path: "app/model.rb", new_line: 12 },
          created_at: "2026-10-10 09:00:00 UTC", updated_at: "2026-10-10 09:00:00 UTC",
        },
      },
    }));
    expect(response.status).toBe(200);
    expect(syncPrCommentToIssues).toHaveBeenCalledWith({
      provider: "gitlab",
      repoFullName: "acme/app",
      prNumber: 7,
      mirror: expect.objectContaining({
        remoteCommentId: "gitlab_diff_note:55",
        threadKey: "gitlab_discussion:d1",
        codeHeader: "`app/model.rb:12`",
        createdAt: "2026-10-10T09:00:00.000Z",
      }),
    });
  });

  it("records an MR push without re-applying the stored state to the tickets", async () => {
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: null, applied: true });
    findPullRequestByNumber.mockResolvedValue({ id: "pr-1", state: "open" });
    const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const response = await gitlabPOST(gitlabRequest(secret, {
      body: {
        object_kind: "merge_request",
        user: { id: 3, username: "jdoe" },
        project: { id: 1001, path_with_namespace: "acme/app" },
        object_attributes: { iid: 7, action: "update", state: "opened", oldrev: "abc123" },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(applyForgePrToIssue).toHaveBeenCalledWith(
      expect.objectContaining({ prNumber: 7, prState: null, actionType: "pr_committed" }),
    ));
  });

  it("a missing token returns 401", async () => {
    await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const response = await gitlabPOST(gitlabRequest(null));
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("a hook still using the global secret: processed, THEN rotated", async () => {
    process.env.GITLAB_WEBHOOK_SECRET = "legacy-global-secret";
    const response = await gitlabPOST(gitlabRequest("legacy-global-secret"));
    expect(response.status).toBe(200);
    // Process the migration delivery, then retire the legacy token for this
    // repository by provisioning its dedicated secret.
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
    expect(rotateGitlabWebhookSecret).toHaveBeenCalledWith({
      externalRepoId: "1001",
      connectionId: "conn-1",
    });
  });

  it("rejects the global secret after a repository-specific secret is stored", async () => {
    process.env.GITLAB_WEBHOOK_SECRET = "legacy-global-secret";
    await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });

    const response = await gitlabPOST(gitlabRequest("legacy-global-secret"));
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
    expect(rotateGitlabWebhookSecret).not.toHaveBeenCalled();
  });

  it("a delivery already seen is not replayed", async () => {
    const secret = await ensureRepoWebhookSecret({
      provider: "gitlab",
      externalRepoId: "1001",
    });
    const deliveryId = "livraison-1";
    await gitlabPOST(gitlabRequest(secret, { deliveryId }));
    const replay = await gitlabPOST(gitlabRequest(secret, { deliveryId }));
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ ok: true, duplicate: true });
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("a payload without an identifiable repository → 400", async () => {
    const response = await gitlabPOST(
      gitlabRequest("peu importe", { body: { object_kind: "issue" } }),
    );
    expect(response.status).toBe(400);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});

describe("POST /api/webhooks/github", () => {
  it("missing secret → 503, nothing processed", async () => {
    delete process.env.GITHUB_WEBHOOK_SECRET;
    const response = await githubPOST(githubRequest());
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("invalid signature → 401, nothing processed", async () => {
    verifyHmacSignature.mockReturnValue(false);
    const response = await githubPOST(githubRequest());
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("ignores a reused repository name whose stable GitHub id is not linked", async () => {
    const response = await githubPOST(
      githubRequest({
        body: {
          ...GITHUB_ISSUE,
          repository: { id: 9002, full_name: "acme/app" },
        },
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, ignored: true });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("a delivery already seen is not replayed", async () => {
    const deliveryId = "livraison-gh-1";
    await githubPOST(githubRequest({ deliveryId }));
    const replay = await githubPOST(githubRequest({ deliveryId }));
    expect(await replay.json()).toEqual({ ok: true, duplicate: true });
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("keeps a rejected stale PR body edit at its forge timestamp", async () => {
    const response = await githubPOST(githubRequest({
      event: "pull_request",
      body: {
        action: "edited", number: 7,
        repository: { id: 9001, full_name: "acme/app" },
        pull_request: { number: 7, body: "Second version", updated_at: "2026-10-04T11:00:00Z" },
        changes: { body: { from: "Original" } },
        sender: { login: "octocat" },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(recordPrCommentEditQuiet).toHaveBeenCalledWith({
      provider: "github", repoFullName: "acme/app", prNumber: 7, commentId: 0,
      body: "Original", editedBy: "octocat", occurredAt: "2026-10-04T11:00:00Z",
    }));
    expect(upsertPullRequestWithOutcome).toHaveBeenCalledOnce();
    expect(recordForgePrGesture).not.toHaveBeenCalled();
  });

  it("signals a second review request whose snapshot ties with the stored PR", async () => {
    // GitHub dates deliveries to the second: two reviewers asked at once send
    // two deliveries with the same updated_at, and the second is not applied.
    findPullRequestByNumber.mockResolvedValue({ id: "pr-7", number: 7 });
    upsertPullRequestWithOutcome.mockResolvedValueOnce({
      row: { id: "pr-7", number: 7, updated_at: "2026-10-04T11:00:00+00:00" }, applied: false,
    });
    const response = await githubPOST(githubRequest({
      event: "pull_request",
      body: {
        action: "review_requested", number: 7,
        repository: { id: 9001, full_name: "acme/app" },
        pull_request: { number: 7, updated_at: "2026-10-04T11:00:00Z" },
        requested_reviewer: { login: "reviewer-two" },
        sender: { login: "octocat", type: "User" },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(
      expect.objectContaining({ type: "pr_review_requested", reviewerLogins: ["reviewer-two"] }),
    ));
    expect(recordForgePrGesture).not.toHaveBeenCalled();
  });

  it("records a synchronize push without re-applying the stored state to the tickets", async () => {
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: null, applied: true });
    findPullRequestByNumber.mockResolvedValue({ id: "pr-1", state: "open" });
    const response = await githubPOST(githubRequest({
      event: "pull_request",
      body: {
        action: "synchronize", number: 7,
        repository: { id: 9001, full_name: "acme/app" },
        pull_request: { number: 7, state: "open", updated_at: "2026-10-04T11:00:00Z" },
        sender: { login: "octocat" },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(applyForgePrToIssue).toHaveBeenCalledWith(
      expect.objectContaining({ prNumber: 7, prState: null, actionType: "pr_committed" }),
    ));
  });

  it("has an open pull request's code scanned when it opens, is ready or gets new commits, and at no other event", async () => {
    scanPullRequestSecurity.mockClear();
    const receive = async (action: string, stored: string, over: Record<string, unknown> = {}) => {
      upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: { id: "pr-1", state: stored }, applied: true });
      findPullRequestByNumber.mockResolvedValue({ id: "pr-1", state: stored });
      await githubPOST(githubRequest({ event: "pull_request", body: {
        action, number: 7, repository: { id: 9001, full_name: "acme/app" }, sender: { login: "octocat" },
        pull_request: { number: 7, state: "open", updated_at: "2026-10-04T11:00:00Z", ...over },
      } }));
    };
    for (const action of ["opened", "reopened", "ready_for_review", "synchronize"]) await receive(action, "open");
    await vi.waitFor(() => expect(scanPullRequestSecurity).toHaveBeenCalledTimes(4));

    // Marked ready from minddy: the row has the state before the forge's delivery, which it then refuses.
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: { id: "pr-1", state: "open" }, applied: false });
    await githubPOST(githubRequest({ event: "pull_request", body: {
      action: "ready_for_review", number: 7, repository: { id: 9001, full_name: "acme/app" }, sender: { login: "octocat" },
      pull_request: { number: 7, state: "open", updated_at: "2026-10-04T10:00:00Z" },
    } }));
    await vi.waitFor(() => expect(scanPullRequestSecurity).toHaveBeenCalledTimes(5));

    await receive("opened", "draft", { draft: true });
    await receive("synchronize", "draft", { draft: true });
    await receive("labeled", "open");
    await receive("closed", "closed", { state: "closed" });
    expect(scanPullRequestSecurity).toHaveBeenCalledTimes(5);
  });

  it("still syncs the tickets when the event changes the PR state", async () => {
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: null, applied: true });
    findPullRequestByNumber.mockResolvedValue({ id: "pr-1", state: "merged" });
    const response = await githubPOST(githubRequest({
      event: "pull_request",
      body: {
        action: "closed", number: 7,
        repository: { id: 9001, full_name: "acme/app" },
        pull_request: { number: 7, state: "closed", merged: true, updated_at: "2026-10-04T11:00:00Z" },
        sender: { login: "octocat" },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(applyForgePrToIssue).toHaveBeenCalledWith(
      expect.objectContaining({ prNumber: 7, prState: "merged", actionType: "pr_accepted" }),
    ));
  });

  it("dates a PR comment edit by its updated time instead of its creation or delivery time", async () => {
    const response = await githubPOST(githubRequest({
      event: "issue_comment",
      body: {
        action: "edited", repository: { id: 9001, full_name: "acme/app" },
        issue: { number: 7, pull_request: {} },
        comment: { id: 22, body: "Revised", user: { login: "octocat" },
          created_at: "2026-10-03T11:00:00Z", updated_at: "2026-10-04T11:00:00Z" },
        changes: { body: { from: "Original" } },
      },
    }));
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(recordPrCommentEditQuiet).toHaveBeenCalledWith({
      provider: "github", repoFullName: "acme/app", prNumber: 7, commentId: 22,
      body: "Original", editedBy: "octocat", occurredAt: "2026-10-04T11:00:00Z",
    }));
    expect(recordForgePrGesture).not.toHaveBeenCalled();
    expect(handleForgeNumoMention).not.toHaveBeenCalled();
  });

  it("synchronizes a regular issue comment without treating it as a PR comment", async () => {
    const response = await githubPOST(
      githubRequest({
        event: "issue_comment",
        body: {
          action: "created",
          repository: { id: 9001, full_name: "acme/app" },
          issue: { number: 7 },
          comment: {
            id: 22,
            body: "I can reproduce this.",
            user: { login: "octocat" },
            created_at: "2026-08-19T12:00:00Z",
          },
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(syncGithubIssueComment).toHaveBeenCalledWith(
      expect.objectContaining({ remoteCommentId: "22", number: 7 }),
    );
  });

  it("mirrors a human PR conversation comment to the linked tickets", async () => {
    const response = await githubPOST(githubRequest({
      event: "issue_comment",
      body: {
        action: "edited", repository: { id: 9001, full_name: "acme/app" },
        issue: { number: 7, pull_request: {} },
        comment: { id: 22, body: "Revised", user: { login: "octocat", type: "User" },
          created_at: "2026-10-03T11:00:00Z", updated_at: "2026-10-04T11:00:00Z" },
      },
    }));
    expect(response.status).toBe(200);
    expect(syncPrCommentToIssues).toHaveBeenCalledWith({
      provider: "github",
      repoFullName: "acme/app",
      prNumber: 7,
      mirror: expect.objectContaining({ remoteCommentId: "22", action: "edited", body: "Revised" }),
    });
  });

  it("leaves a bot's PR conversation comment off the tickets", async () => {
    await githubPOST(githubRequest({
      event: "issue_comment",
      body: {
        action: "created", repository: { id: 9001, full_name: "acme/app" },
        issue: { number: 7, pull_request: {} },
        comment: { id: 23, body: "Deployed to preview", user: { login: "vercel[bot]", type: "Bot" } },
      },
    }));
    expect(syncPrCommentToIssues).toHaveBeenCalledWith(
      expect.objectContaining({ mirror: null }),
    );
  });

  it("mirrors a bot's code comment with its excerpt, and its deletion", async () => {
    const comment = {
      id: 900, body: "Possible null dereference.", user: { login: "review-bot[bot]", type: "Bot" },
      path: "lib/probe.ts", line: 2, side: "RIGHT", diff_hunk: "@@ -1,1 +1,2 @@\n a\n+b",
    };
    for (const action of ["created", "deleted"]) {
      await githubPOST(githubRequest({
        event: "pull_request_review_comment",
        body: { action, comment, pull_request: { number: 7 }, repository: { full_name: "acme/app" } },
      }));
    }
    expect(syncPrCommentToIssues).toHaveBeenNthCalledWith(1, {
      provider: "github",
      repoFullName: "acme/app",
      prNumber: 7,
      mirror: expect.objectContaining({
        remoteCommentId: "review_comment:900",
        action: "created",
        body: "Possible null dereference.",
        codeHeader: expect.stringMatching(/^`lib\/probe\.ts:2`\n\n```diff\n@@/),
      }),
    });
    expect(syncPrCommentToIssues).toHaveBeenNthCalledWith(2, expect.objectContaining({
      mirror: expect.objectContaining({ remoteCommentId: "review_comment:900", action: "deleted" }),
    }));
  });

  it("mirrors the message of a submitted review, but not a dismissal", async () => {
    const review = { id: 77, state: "commented", body: "See inline.", user: { login: "octocat", type: "User" },
      submitted_at: "2026-10-04T12:00:00Z" };
    for (const action of ["submitted", "dismissed"]) {
      await githubPOST(githubRequest({
        event: "pull_request_review",
        body: { action, review, pull_request: { number: 7 }, repository: { full_name: "acme/app" } },
      }));
    }
    expect(syncPrCommentToIssues).toHaveBeenCalledOnce();
    expect(syncPrCommentToIssues).toHaveBeenCalledWith(expect.objectContaining({
      mirror: expect.objectContaining({ remoteCommentId: "review:77", action: "created", body: "See inline." }),
    }));
  });

  it("tells the people a pull request belongs to about a verdict, a bot's included, not about a remark", async () => {
    const row = { id: "pr-1", number: 7 };
    findPullRequestByNumber.mockResolvedValue(row);
    notifyPullRequestOwners.mockClear();
    const review = (state: string, type = "User") => githubPOST(githubRequest({
      event: "pull_request_review",
      body: { action: "submitted", review: { id: 78, state, body: "Text", user: { id: 41, login: "octocat", type } },
        pull_request: { number: 7 }, repository: { full_name: "acme/app" } },
    }));
    await review("commented");
    expect(notifyPullRequestOwners).not.toHaveBeenCalled();
    await review("approved");
    await review("changes_requested", "Bot");
    const reviewer = { accountId: "41", login: "octocat" };
    expect(notifyPullRequestOwners.mock.calls).toEqual([
      [row, "pr_approved", reviewer], [row, "pr_changes_requested", reviewer],
    ]);
  });

  it("synchronizes a GitHub blocking dependency", async () => {
    const response = await githubPOST(
      githubRequest({
        event: "issue_dependencies",
        body: {
          action: "blocked_by_added",
          repository: { id: 9001 },
          blocked_issue: { number: 8 },
          blocking_issue: { number: 7 },
          blocking_issue_repo: { id: 9001 },
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(syncGithubIssueDependency).toHaveBeenCalledWith(
      expect.objectContaining({ blockingNumber: 7, blockedNumber: 8 }),
    );
  });
});

// Cloud cannot present a GitLab repository's own secret: it signs relayed
// deliveries with the instance's relay secret (MIN-1106).
describe("POST /api/webhooks/gitlab — relayed deliveries", () => {
  function relayedGitlabRequest(body: unknown = GITLAB_ISSUE) {
    return new Request("https://minddy.app/api/webhooks/gitlab", {
      method: "POST",
      headers: new Headers({
        "content-type": "application/json",
        "x-gitlab-event-uuid": crypto.randomUUID(),
        "x-minddy-relay": "1",
        "x-minddy-relay-signature": "sha256=relayed",
      }),
      body: JSON.stringify(body),
    }) as unknown as Parameters<typeof gitlabPOST>[0];
  }

  it("verifies the relay signature with the relay secret and processes the event", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    const response = await gitlabPOST(relayedGitlabRequest());
    expect(response.status).toBe(200);
    expect(verifyHmacSignature).toHaveBeenCalledWith(expect.any(String), "sha256=relayed", "relay-webhook-secret");
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("refuses a wrong relay signature", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    verifyHmacSignature.mockReturnValue(false);
    const response = await gitlabPOST(relayedGitlabRequest());
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("still refuses a repository this instance does not link", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    linkRows = [];
    const response = await gitlabPOST(relayedGitlabRequest());
    expect(response.status).toBe(401);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("fails closed without a relay secret", async () => {
    const response = await gitlabPOST(relayedGitlabRequest());
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });
});

describe("POST /api/webhooks/github — relayed deliveries", () => {
  function relayedRequest(opts: { deliveryId?: string } = {}) {
    return new Request("https://minddy.app/api/webhooks/github", {
      method: "POST",
      headers: new Headers({
        "content-type": "application/json",
        "x-github-event": "issue_comment",
        "x-hub-signature-256": "sha256=whatever",
        "x-github-delivery": opts.deliveryId ?? crypto.randomUUID(),
        "x-minddy-relay": "1",
      }),
      body: JSON.stringify(GITHUB_ISSUE),
    }) as unknown as Parameters<typeof githubPOST>[0];
  }

  it("verifies a relayed delivery against the RELAY secret, never the local app one", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    await githubPOST(relayedRequest());
    expect(verifyHmacSignature).toHaveBeenCalledWith(
      expect.any(String),
      "sha256=whatever",
      "relay-webhook-secret",
    );
  });

  it("keeps verifying DIRECT deliveries against GITHUB_WEBHOOK_SECRET", async () => {
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    await githubPOST(githubRequest());
    expect(verifyHmacSignature).toHaveBeenCalledWith(
      expect.any(String),
      "sha256=whatever",
      "github-app-secret",
    );
  });

  it("fails closed for a relayed delivery when only the local app secret exists", async () => {
    // The editions rule: relay mode reads ONLY relay variables.
    const response = await githubPOST(relayedRequest());
    expect(response.status).toBe(503);
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("fans out to the claiming instance on Cloud and skips local processing", async () => {
    managedForge = true;
    enqueueRelayDeliveryForPayload.mockResolvedValue("instance-1");
    const response = await githubPOST(githubRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, relayed: true });
    expect(enqueueRelayDeliveryForPayload).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "github" }),
    );
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
  });

  it("answers 503 WITHOUT marking the dedup when the fan-out enqueue fails", async () => {
    // The failure window: a 200 here (or a dedup mark before the enqueue)
    // would make GitHub's re-delivery land as a "replay" — event lost.
    managedForge = true;
    enqueueRelayDeliveryForPayload.mockRejectedValue(
      new Error("relay delivery enqueue failed: connection failure"),
    );
    const response = await githubPOST(githubRequest({ deliveryId: "livraison-gh-err" }));
    expect(response.status).toBe(503);
    expect(deliveries).toHaveLength(0);

    // The forge re-delivers once the queue is back: processed fresh.
    enqueueRelayDeliveryForPayload.mockResolvedValue(null);
    const retry = await githubPOST(githubRequest({ deliveryId: "livraison-gh-err" }));
    expect(retry.status).toBe(200);
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("processes unclaimed installations locally even with the managed forge on", async () => {
    managedForge = true;
    enqueueRelayDeliveryForPayload.mockResolvedValue(null);
    const response = await githubPOST(githubRequest());
    expect(response.status).toBe(200);
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(1);
  });

  it("ignores a reused repository name while any link has a different stable id", async () => {
    linkRows.push({
      id: "stale-link",
      provider: "github",
      external_repo_id: "8000",
      repo_full_name: "acme/app",
    });

    const response = await githubPOST(githubRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, ignored: true });
    expect(syncRemoteIssueEvent).not.toHaveBeenCalled();
    expect(deliveries).toHaveLength(0);
  });

  it("triggers the @numo review from a verified relayed mention (end-to-end chain)", async () => {
    // The full Phase-4 promise: a relayed `@numo` mention reaches the instance
    // receiver and triggers the agent exactly like a direct delivery.
    process.env.MINDDY_FORGE_RELAY_WEBHOOK_SECRET = "relay-webhook-secret";
    findPullRequestByNumber.mockResolvedValue({
      id: "pr-1",
      issue_id: "issue-1",
      number: 7,
      repo_full_name: "acme/app",
    });

    const response = await githubPOST(
      new Request("https://minddy.app/api/webhooks/github", {
        method: "POST",
        headers: new Headers({
          "content-type": "application/json",
          "x-github-event": "issue_comment",
          "x-hub-signature-256": "sha256=whatever",
          "x-github-delivery": crypto.randomUUID(),
          "x-minddy-relay": "1",
        }),
        body: JSON.stringify({
          action: "created",
          repository: { id: 9001, full_name: "acme/app" },
          issue: { number: 7, pull_request: { url: "https://github.com/acme/app/pull/7" } },
          comment: {
            id: 22,
            body: "@numo what happened here?",
            user: { login: "octocat" },
            created_at: "2026-08-19T12:00:00Z",
          },
        }),
      }) as unknown as Parameters<typeof githubPOST>[0],
    );

    expect(response.status).toBe(200);
    expect(handleForgeNumoMention).toHaveBeenCalledTimes(1);
  });
});

describe("forge signals for background Numo (MIN-926)", () => {
  const repository = { id: 9001, full_name: "acme/app" };
  const pr = { id: "pr-1", state: "open", head_sha: "head-2", author_login: "octocat" };

  it("journals a review a person requested on GitHub, not one the App bot requested", async () => {
    findPullRequestByNumber.mockResolvedValue(pr);
    upsertPullRequestWithOutcome.mockResolvedValue({ row: pr, applied: true });
    onTestFinished(() => { upsertPullRequestWithOutcome.mockResolvedValue({ row: null, applied: false }); });
    const body = (sender: Record<string, unknown>) => ({
      action: "review_requested", number: 7, repository,
      pull_request: { number: 7, state: "open" },
      requested_reviewer: { login: "reviewer" }, sender,
    });
    await githubPOST(githubRequest({ event: "pull_request", body: body({ login: "octocat" }) }));
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(expect.objectContaining({
      provider: "github", type: "pr_review_requested", reviewerLogins: ["reviewer"],
      pullRequest: expect.objectContaining({ id: "pr-1" }),
    })));
    journalPullRequestSignal.mockClear();
    await githubPOST(githubRequest({ event: "pull_request", body: body({ login: "minddy[bot]", type: "Bot" }) }));
    expect(journalPullRequestSignal).not.toHaveBeenCalled();
  });

  it("does not journal a GitHub review request from a stale or replayed delivery", async () => {
    findPullRequestByNumber.mockResolvedValue(pr);
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: pr, applied: false });
    await githubPOST(githubRequest({ event: "pull_request", body: {
      action: "review_requested", number: 7, repository,
      pull_request: { number: 7, state: "open" },
      requested_reviewer: { login: "reviewer" }, sender: { login: "octocat" },
    } }));
    expect(journalPullRequestSignal).not.toHaveBeenCalled();
  });

  it("journals and announces a failed check suite on the PR's current head only", async () => {
    findPullRequestByNumber.mockResolvedValue(pr);
    notifyPullRequestChecksFailed.mockClear();
    const suite = (conclusion: string, headSha: string) => githubRequest({
      event: "check_suite",
      body: { action: "completed", repository, check_suite: { head_sha: headSha, conclusion, pull_requests: [{ number: 7 }] } },
    });
    await githubPOST(suite("success", "head-2"));
    await githubPOST(suite("failure", "head-1"));
    expect(journalPullRequestSignal).not.toHaveBeenCalled();
    await githubPOST(suite("failure", "head-2"));
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(expect.objectContaining({
      type: "pr_checks_failed", headSha: "head-2", pullRequest: expect.objectContaining({ id: "pr-1" }),
    })));
    await vi.waitFor(() => expect(notifyPullRequestChecksFailed).toHaveBeenCalledExactlyOnceWith(pr));
  });

  it("finds the PR of a failed commit status by its SHA", async () => {
    findPullRequestsByHeadSha.mockResolvedValue([pr]);
    await githubPOST(githubRequest({ event: "status", body: { sha: "head-2", state: "pending", repository } }));
    expect(journalPullRequestSignal).not.toHaveBeenCalled();
    await githubPOST(githubRequest({ event: "status", body: { sha: "head-2", state: "error", repository } }));
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(expect.objectContaining({
      type: "pr_checks_failed", headSha: "head-2",
    })));
  });

  it("has the CI of a pull request looked at each time one of its checks ends, red or green", async () => {
    checkCodeAutoFix.mockClear();
    findPullRequestByNumber.mockResolvedValue(pr);
    findPullRequestsByHeadSha.mockResolvedValue([pr]);
    const suite = (action: string) => githubRequest({ event: "check_suite", body: { action, repository,
      check_suite: { head_sha: "head-2", conclusion: "success", pull_requests: [{ number: 7 }] } } });
    await githubPOST(suite("requested"));
    await githubPOST(githubRequest({ event: "status", body: { sha: "head-2", state: "pending", repository } }));
    expect(checkCodeAutoFix).not.toHaveBeenCalled();

    await githubPOST(suite("completed"));
    await vi.waitFor(() => expect(checkCodeAutoFix).toHaveBeenCalledTimes(1));
    await githubPOST(githubRequest({ event: "status", body: { sha: "head-2", state: "failure", repository } }));
    await vi.waitFor(() => expect(checkCodeAutoFix).toHaveBeenCalledTimes(2));

    const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const project = { id: 1001, path_with_namespace: "acme/app" };
    const pipeline = (status: string) => gitlabRequest(secret, { body: {
      object_kind: "pipeline", project, object_attributes: { status, sha: "head-2" } } });
    // One that starts is what a merge request waiting to merge by itself needs (MIN-1315).
    enablePendingAutoMerge.mockClear();
    await gitlabPOST(pipeline("running"));
    await vi.waitFor(() => expect(enablePendingAutoMerge).toHaveBeenCalledTimes(1));
    // A branch pipeline names no merge request: its commit finds it.
    await gitlabPOST(pipeline("failed"));
    await vi.waitFor(() => expect(checkCodeAutoFix).toHaveBeenCalledTimes(3));
    expect(checkCodeAutoFix.mock.calls.every(([found]) => (found[0] as { id: string }).id === "pr-1")).toBe(true);
  });

  it("journals a failed GitLab merge request pipeline and newly added reviewers", async () => {
    const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const project = { id: 1001, path_with_namespace: "acme/app" };
    findPullRequestByNumber.mockResolvedValue(pr);
    await gitlabPOST(gitlabRequest(secret, { body: {
      object_kind: "pipeline", project, merge_request: { iid: 7 }, object_attributes: { status: "success", sha: "head-2" },
    } }));
    expect(journalPullRequestSignal).not.toHaveBeenCalled();
    await gitlabPOST(gitlabRequest(secret, { body: {
      object_kind: "pipeline", project, merge_request: { iid: 7 }, object_attributes: { status: "failed", sha: "head-2" },
    } }));
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(expect.objectContaining({
      provider: "gitlab", type: "pr_checks_failed", headSha: "head-2",
    })));

    journalPullRequestSignal.mockClear();
    upsertPullRequestWithOutcome.mockResolvedValueOnce({ row: pr, applied: true });
    await gitlabPOST(gitlabRequest(secret, { body: {
      object_kind: "merge_request", user: { id: 3, username: "jdoe" }, project,
      object_attributes: { iid: 7, action: "update", state: "opened" },
      changes: { reviewers: { previous: [{ username: "kept" }], current: [{ username: "kept" }, { username: "asked" }] } },
    } }));
    await vi.waitFor(() => expect(journalPullRequestSignal).toHaveBeenCalledWith(expect.objectContaining({
      provider: "gitlab", type: "pr_review_requested", reviewerLogins: ["asked"],
    })));
  });
});

describe("a delivery whose handler throws", () => {
  it("releases its mark on GitHub so a redelivery is processed, while a successful one stays deduplicated", async () => {
    const deliveryId = "gh-failing-1";
    syncRemoteIssueEvent.mockRejectedValueOnce(new Error("transient"));
    const first = await githubPOST(githubRequest({ deliveryId }));
    expect(first.status).toBe(200);
    expect(deliveries).not.toContain(`github:${deliveryId}`);

    const retry = await githubPOST(githubRequest({ deliveryId }));
    expect(await retry.json()).toEqual({ ok: true });
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(2);
    expect(deliveries).toContain(`github:${deliveryId}`);

    const replay = await githubPOST(githubRequest({ deliveryId }));
    expect(await replay.json()).toEqual({ ok: true, duplicate: true });
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(2);
  });

  it("releases its mark on GitLab too", async () => {
    const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
    const deliveryId = "gl-failing-1";
    syncRemoteIssueEvent.mockRejectedValueOnce(new Error("transient"));
    await gitlabPOST(gitlabRequest(secret, { deliveryId }));
    expect(deliveries).not.toContain(`gitlab:${deliveryId}`);
    await gitlabPOST(gitlabRequest(secret, { deliveryId }));
    expect(syncRemoteIssueEvent).toHaveBeenCalledTimes(2);
  });
});
