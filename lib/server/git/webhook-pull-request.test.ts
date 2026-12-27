import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * What a pull request or merge request delivery does, per forge (MIN-1128).
 *
 * Both receivers are driven through their POST handler with one payload per
 * action. The seams behind them (the pull request row, commit reconcile,
 * journal, notification, ticket sync, live broadcast) are spies, and the full
 * list of their calls is frozen in `__snapshots__/`: a change to the shared
 * pull request adapter that alters a row written, a journal event or a
 * notification shows up in review.
 */

process.env.GIT_TOKEN_ENCRYPTION_SECRET = "x".repeat(36);

interface Row extends Record<string, unknown> {}
let linkRows: Row[] = [];
let deliveries: string[] = [];

function linksTable() {
  const filters: ((row: Row) => boolean)[] = [];
  const query: Record<string, unknown> = {};
  query.select = () => query;
  query.eq = (column: string, value: unknown) => {
    filters.push((row) => row[column] === value);
    return query;
  };
  query.is = () => query;
  query.in = () => query;
  query.limit = () => query;
  let patch: Record<string, unknown> | null = null;
  query.update = (values: Record<string, unknown>) => {
    patch = values;
    return query;
  };
  query.maybeSingle = async () => ({ data: linkRows.filter((row) => filters.every((f) => f(row)))[0] ?? null, error: null });
  query.then = (onFulfilled: (value: unknown) => unknown) => {
    const rows = linkRows.filter((row) => filters.every((f) => f(row)));
    if (patch) for (const row of rows) Object.assign(row, patch);
    return Promise.resolve({ data: rows, error: null }).then(onFulfilled);
  };
  return query;
}

function deliveriesTable() {
  return {
    insert: async (row: { provider: string; delivery_id: string }) => {
      const key = `${row.provider}:${row.delivery_id}`;
      if (deliveries.includes(key)) return { error: { code: "23505", message: "duplicate key" } };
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

vi.mock("@/lib/server/code-sessions/pull-request-defaults", () => ({ enablePendingAutoMerge: async () => {} }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => (name === "forge_webhook_deliveries" ? deliveriesTable() : linksTable()),
  }),
}));
vi.mock("@/lib/server/forge-relay/hmac", () => ({ verifyHmacSha256Signature: () => true }));
vi.mock("@/lib/managed-services", () => ({ isManagedForgeEnabled: () => false }));
vi.mock("@/lib/server/forge-relay/fanout", () => ({ enqueueRelayDeliveryForPayload: async () => null }));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: (fn: () => Promise<unknown>) => { void fn(); } }));
vi.mock("@/lib/server/git/gitlab-app", () => ({ rotateGitlabWebhookSecret: async () => {} }));

const spies = vi.hoisted(() => ({
  upsert: vi.fn(),
  findByNumber: vi.fn(),
  reconcile: vi.fn(),
  follow: vi.fn(),
  backfill: vi.fn(),
  journal: vi.fn(),
  notifyOpened: vi.fn(),
  notifyReviewRequested: vi.fn(),
  notifyOwners: vi.fn(),
  apply: vi.fn(),
  broadcastById: vi.fn(),
  broadcastByNumber: vi.fn(),
  commentEdit: vi.fn(),
}));

vi.mock("@/lib/server/agent/pull-requests", () => ({
  findPullRequestByNumber: spies.findByNumber,
  findPullRequestsByHeadSha: async () => [],
  resolveIssueForPr: async () => "issue-1",
  upsertPullRequestWithOutcome: spies.upsert,
}));
vi.mock("@/lib/server/git/commit-ingest", () => ({
  reconcilePullRequestCommits: spies.reconcile,
  ingestPush: async () => {},
}));
vi.mock("@/lib/server/code-sessions/repository", () => ({
  followPullRequests: async (repo: { provider: string; repoFullName: string }, rows: unknown[]) =>
    spies.follow(repo.provider, repo.repoFullName, rows.length),
}));
vi.mock("@/lib/server/agent/pr-comment-sync", () => ({
  backfillPendingPrComments: spies.backfill,
  syncPrCommentToIssues: async () => {},
}));
vi.mock("@/lib/server/agent/pr-comment-edits", () => ({ recordPrCommentEditQuiet: spies.commentEdit }));
vi.mock("@/lib/server/agent/pr-notify", () => ({
  notifyPullRequestOpened: spies.notifyOpened,
  notifyPullRequestReviewRequested: spies.notifyReviewRequested,
  notifyPullRequestOwners: spies.notifyOwners,
  notifyPullRequestChecksFailed: async () => {},
}));
vi.mock("@/lib/server/agent/pr-activity", () => ({
  applyForgePrToIssue: spies.apply,
  isPrActionEcho: async () => false,
  recordForgePrGesture: async () => {},
}));
vi.mock("@/lib/server/agent/pr-live", () => ({
  broadcastPrChanged: spies.broadcastById,
  broadcastPrChangedByNumber: spies.broadcastByNumber,
}));
vi.mock("@/lib/server/numo/forge-signals", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server/numo/forge-signals")>(),
  journalPullRequestSignal: spies.journal,
}));

const { ensureRepoWebhookSecret } = await import("@/lib/server/git/webhook-secret");
const { POST: gitlabPOST } = await import("@/app/api/webhooks/gitlab/route");
const { POST: githubPOST } = await import("@/app/api/webhooks/github/route");

type Outcome = { applied: boolean; storedUpdatedAt?: string };

/** The upsert answers like the real table: a row that mirrors what it was given. */
function answerUpserts(outcome: Outcome) {
  spies.upsert.mockImplementation(async (input: Record<string, unknown>) => ({
    applied: outcome.applied,
    row: {
      id: "pr-7", provider: input.provider, repo_full_name: input.repoFullName, number: input.number,
      state: input.state, updated_at: outcome.storedUpdatedAt ?? input.updatedAt ?? null, head_sha: input.headSha ?? null,
    },
  }));
  spies.findByNumber.mockImplementation(async (input: { provider: string; repoFullName: string; number: number }) => ({
    id: "pr-7", provider: input.provider, repo_full_name: input.repoFullName, number: input.number, state: "open",
  }));
}

function effects() {
  const calls = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((call) => call[0] ?? null);
  // Copied: a mock not called yet keeps its array across a clear, and a later
  // scenario would write into the effects of this one.
  const allCalls = (spy: { mock: { calls: unknown[][] } }) => [...spy.mock.calls];
  return {
    upserts: calls(spies.upsert),
    reconciles: allCalls(spies.reconcile),
    follows: allCalls(spies.follow),
    backfills: calls(spies.backfill),
    journal: calls(spies.journal),
    opened: allCalls(spies.notifyOpened),
    reviewRequested: allCalls(spies.notifyReviewRequested),
    owners: allCalls(spies.notifyOwners),
    ticketSync: calls(spies.apply),
    liveById: allCalls(spies.broadcastById),
    liveByNumber: calls(spies.broadcastByNumber),
    commentEdits: calls(spies.commentEdit),
  };
}

const freeze = (name: string, value: unknown) =>
  expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(`./__snapshots__/webhook-pull-request-${name}.json`);

beforeEach(() => {
  vi.clearAllMocks();
  answerUpserts({ applied: true });
  linkRows = [
    { id: "l-gl", project_id: "p", provider: "gitlab", connection_id: "c", external_repo_id: "1001", repo_full_name: "acme/app", webhook_secret_encrypted: null,
      git_connections: { provider_account_id: "900", account_login: "minddy-service" } },
    { id: "l-gh", project_id: "p", provider: "github", connection_id: "c2", external_repo_id: "9001", repo_full_name: "acme/app", webhook_secret_encrypted: null },
  ];
  deliveries = [];
  process.env.GITHUB_WEBHOOK_SECRET = "github-app-secret";
  delete process.env.GITLAB_WEBHOOK_SECRET;
});

// ── GitHub `pull_request` ────────────────────────────────────────────────────

const ghPr = (extra: Record<string, unknown> = {}) => ({
  number: 7, html_url: "https://github.com/acme/app/pull/7", state: "open", draft: false, merged: false,
  title: "Add search (MIN-5)", body: "Closes MIN-5", head: { ref: "min-5-search", sha: "sha-head" }, base: { ref: "main" },
  user: { login: "octocat", avatar_url: "https://avatars/octocat" },
  created_at: "2026-10-04T10:00:00Z", updated_at: "2026-10-04T11:00:00Z", merge_commit_sha: "sha-merge", ...extra,
});
const ghEvent = (action: string, pr: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  action, number: 7, repository: { id: 9001, full_name: "acme/app" }, pull_request: ghPr(pr),
  sender: { id: 41, login: "octocat", type: "User" }, ...extra,
});
const botSender = { id: 99, login: "minddy[bot]", type: "Bot" };

async function postGithub(body: unknown, event = "pull_request", deliveryId = crypto.randomUUID()) {
  const response = await githubPOST(new Request("https://minddy.app/api/webhooks/github", {
    method: "POST",
    headers: new Headers({
      "content-type": "application/json", "x-github-event": event,
      "x-hub-signature-256": "sha256=x", "x-github-delivery": deliveryId,
    }),
    body: JSON.stringify(body),
  }) as never);
  expect(response.status).toBe(200);
}

const GITHUB_SCENARIOS: Record<string, { body: unknown; stale?: boolean; storedUpdatedAt?: string }> = {
  "opened by a person": { body: ghEvent("opened") },
  "opened by the App bot": { body: ghEvent("opened", {}, { sender: botSender }) },
  "closed without merging": { body: ghEvent("closed", { state: "closed", closed_at: "2026-10-04T12:00:00Z", updated_at: "2026-10-04T12:00:00Z" }) },
  "closed by a merge": { body: ghEvent("closed", { state: "closed", merged: true, merged_at: "2026-10-04T12:00:00Z", closed_at: "2026-10-04T12:00:00Z", updated_at: "2026-10-04T12:00:00Z" }) },
  "closed by auto-merge": { body: ghEvent("closed", { state: "closed", merged: true, merged_at: "2026-10-04T12:00:00Z", updated_at: "2026-10-04T12:00:00Z", auto_merge: { merge_method: "squash" } }) },
  "closed by the App bot": { body: ghEvent("closed", { state: "closed", merged: true, merged_at: "2026-10-04T12:00:00Z", updated_at: "2026-10-04T12:00:00Z" }, { sender: botSender }) },
  "reopened": { body: ghEvent("reopened", { updated_at: "2026-10-04T13:00:00Z" }) },
  "synchronize": { body: ghEvent("synchronize", { head: { ref: "min-5-search", sha: "sha-head-2" }, updated_at: "2026-10-04T14:00:00Z" }) },
  "converted to draft": { body: ghEvent("converted_to_draft", { draft: true, updated_at: "2026-10-04T15:00:00Z" }) },
  "ready for review": { body: ghEvent("ready_for_review", { updated_at: "2026-10-04T16:00:00Z" }) },
  "edited, with the previous body": { body: ghEvent("edited", { body: "New body", updated_at: "2026-10-04T17:00:00Z" }, { changes: { body: { from: "Old body" } } }) },
  "review requested by a person": { body: ghEvent("review_requested", {}, { requested_reviewer: { login: "reviewer" } }) },
  "review requested by the App bot": { body: ghEvent("review_requested", {}, { requested_reviewer: { login: "reviewer" }, sender: botSender }) },
  "an action that is not ingested (labeled)": { body: ghEvent("labeled") },
  "stale closed delivery": { body: ghEvent("closed", { state: "closed", merged: true, merged_at: "2026-10-04T09:00:00Z", updated_at: "2026-10-04T09:00:00Z" }), stale: true },
  "stale opened delivery": { body: ghEvent("opened", { updated_at: "2026-10-04T09:00:00Z" }), stale: true },
  "stale review request": { body: ghEvent("review_requested", { updated_at: "2026-10-04T09:00:00Z" }, { requested_reviewer: { login: "reviewer" } }), stale: true },
  "review request older than the stored snapshot": { body: ghEvent("review_requested", { updated_at: "2026-10-04T09:00:00Z" }, { requested_reviewer: { login: "reviewer" } }), stale: true, storedUpdatedAt: "2026-10-04T11:00:00+00:00" },
};

// ── GitLab `merge_request` ───────────────────────────────────────────────────

const glAttrs = (extra: Record<string, unknown> = {}) => ({
  iid: 7, action: "open", state: "opened", url: "https://gitlab.com/acme/app/-/merge_requests/7", title: "Add search (MIN-5)",
  description: "Closes MIN-5", source_branch: "min-5-search", target_branch: "main", last_commit: { id: "sha-head" },
  created_at: "2026-10-04 10:00:00 UTC", updated_at: "2026-10-04 11:00:00 UTC", ...extra,
});
const glEvent = (attrs: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({
  object_kind: "merge_request", user: { id: 3, username: "jdoe" },
  project: { id: 1001, path_with_namespace: "acme/app" }, object_attributes: glAttrs(attrs), ...extra,
});
const serviceUser = { user: { id: 900, username: "minddy-service" } };

async function postGitlab(body: unknown, deliveryId = crypto.randomUUID()) {
  const secret = await ensureRepoWebhookSecret({ provider: "gitlab", externalRepoId: "1001" });
  const response = await gitlabPOST(new Request("https://minddy.app/api/webhooks/gitlab", {
    method: "POST",
    headers: new Headers({ "content-type": "application/json", "x-gitlab-token": secret, "x-gitlab-event-uuid": deliveryId }),
    body: JSON.stringify(body),
  }) as never);
  expect(response.status).toBe(200);
}

const GITLAB_SCENARIOS: Record<string, { body: unknown; stale?: boolean; storedUpdatedAt?: string }> = {
  "opened by a person": { body: glEvent() },
  "opened by the service account": { body: glEvent({}, serviceUser) },
  "closed": { body: glEvent({ action: "close", state: "closed", closed_at: "2026-10-04 12:00:00 UTC", updated_at: "2026-10-04 12:00:00 UTC" }) },
  "merged by a person": { body: glEvent({ action: "merge", state: "merged", merged_at: "2026-10-04 12:00:00 UTC", updated_at: "2026-10-04 12:00:00 UTC", merge_commit_sha: "sha-merge", squash_commit_sha: "sha-squash" }) },
  "merged by auto-merge": { body: glEvent({ action: "merge", state: "merged", merged_at: "2026-10-04 12:00:00 UTC", updated_at: "2026-10-04 12:00:00 UTC", merge_when_pipeline_succeeds: true }) },
  "merged by the service account": { body: glEvent({ action: "merge", state: "merged", merged_at: "2026-10-04 12:00:00 UTC", updated_at: "2026-10-04 12:00:00 UTC", merge_commit_sha: "sha-merge" }, serviceUser) },
  "reopened": { body: glEvent({ action: "reopen", updated_at: "2026-10-04 13:00:00 UTC" }) },
  "updated by a push (oldrev)": { body: glEvent({ action: "update", oldrev: "sha-old", last_commit: { id: "sha-head-2" }, updated_at: "2026-10-04 14:00:00 UTC" }) },
  "updated to a draft": { body: glEvent({ action: "update", title: "Draft: Add search (MIN-5)", draft: true, updated_at: "2026-10-04 15:00:00 UTC" }, { changes: { draft: { previous: false, current: true } } }) },
  "updated with a new reviewer by a person": { body: glEvent({ action: "update", updated_at: "2026-10-04 16:00:00 UTC" }, { changes: { reviewers: { previous: [{ username: "kept" }], current: [{ username: "kept" }, { username: "asked" }] } } }) },
  "updated with a new reviewer by the service account": { body: glEvent({ action: "update", updated_at: "2026-10-04 16:00:00 UTC" }, { ...serviceUser, changes: { reviewers: { previous: [], current: [{ username: "asked" }] } } }) },
  "approved": { body: glEvent({ action: "approved", updated_at: "2026-10-04 17:00:00 UTC" }) },
  "an action that is not ingested (unapproved)": { body: glEvent({ action: "unapproved" }) },
  "stale merged delivery": { body: glEvent({ action: "merge", state: "merged", merged_at: "2026-10-04 09:00:00 UTC", updated_at: "2026-10-04 09:00:00 UTC", merge_commit_sha: "sha-merge" }), stale: true },
  "stale review request": { body: glEvent({ action: "update", updated_at: "2026-10-04 09:00:00 UTC" }, { changes: { reviewers: { previous: [], current: [{ username: "asked" }] } } }), stale: true },
};

/** Runs every scenario from a clean slate and collects what each one did. */
async function runScenarios(
  scenarios: Record<string, { body: unknown; stale?: boolean; storedUpdatedAt?: string }>,
  post: (body: unknown) => Promise<void>,
) {
  const result: Record<string, ReturnType<typeof effects>> = {};
  for (const [name, scenario] of Object.entries(scenarios)) {
    vi.clearAllMocks();
    answerUpserts({ applied: !scenario.stale, storedUpdatedAt: scenario.storedUpdatedAt });
    await post(scenario.body);
    result[name] = effects();
  }
  return result;
}

describe("GitHub pull_request deliveries", () => {
  it("does what it did for every action", async () => {
    await freeze("github", await runScenarios(GITHUB_SCENARIOS, (body) => postGithub(body)));
  });

  it("releases the delivery mark when the handler fails, so a redelivery is processed", async () => {
    spies.apply.mockRejectedValueOnce(new Error("database down"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const deliveryId = "gh-pr-failing";
    await postGithub(GITHUB_SCENARIOS["closed by a merge"].body, "pull_request", deliveryId);
    expect(deliveries).not.toContain(`github:${deliveryId}`);
    await postGithub(GITHUB_SCENARIOS["closed by a merge"].body, "pull_request", deliveryId);
    expect(spies.apply).toHaveBeenCalledTimes(2);
    expect(deliveries).toContain(`github:${deliveryId}`);
    consoleError.mockRestore();
  });
});

describe("GitLab merge_request deliveries", () => {
  // Every scenario encrypts and decrypts the repository's webhook secret
  // before posting through the real route: about 1.5 s on a laptop, and past
  // Vitest's default 5 s on a loaded CI shard.
  it("does what it did for every action", { timeout: 20_000 }, async () => {
    await freeze("gitlab", await runScenarios(GITLAB_SCENARIOS, (body) => postGitlab(body)));
  });

  it("releases the delivery mark when the handler fails, so a redelivery is processed", async () => {
    spies.apply.mockRejectedValueOnce(new Error("database down"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const deliveryId = "gl-mr-failing";
    await postGitlab(GITLAB_SCENARIOS["closed"].body, deliveryId);
    expect(deliveries).not.toContain(`gitlab:${deliveryId}`);
    await postGitlab(GITLAB_SCENARIOS["closed"].body, deliveryId);
    expect(spies.apply).toHaveBeenCalledTimes(2);
    expect(deliveries).toContain(`gitlab:${deliveryId}`);
    consoleError.mockRestore();
  });
});
