import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1069: the manual commit link shared by the app, Numo and the MCP. What
 * is tested is the rule each surface relies on: the refusal of a commit that a
 * linked pull request carries, idempotence, `closes` read from the message or
 * asked, and the status signal a link sends. The database is a small
 * in-memory table; the forge and the status resolver are mocked at their
 * module boundary.
 */

const ISSUE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PROJECT_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const PR_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const REPO = "acme/site";
const SHA = "8963588a1b2c3d4e5f60718293a4b5c6d7e8f901";

type Row = Record<string, unknown>;

const world = {
  commits: [] as Row[],
  pullRequests: [] as Row[],
  linkedPullRequests: [] as Row[],
  events: [] as Row[],
  message: "Tidy the portfolio header",
  onDefaultBranch: true,
  forgePullRequestNumbers: [] as number[],
  commitExists: true,
  /** Repositories linked after REPO, and those that have the commit. */
  otherRepositories: [] as string[],
  repositoriesWithCommit: [REPO],
  /** Linked, but whose forge connection is gone. */
  unavailable: [] as string[],
};

const forge = {
  getCommit: vi.fn(async ({ sha, repoFullName }: { sha: string; repoFullName: string }) =>
    world.commitExists && world.repositoriesWithCommit.includes(repoFullName) && SHA.startsWith(sha)
    ? {
        sha: SHA, message: world.message, author: null, authorName: "Camille",
        authorEmail: null, authoredAt: "2026-12-01T10:00:00Z", url: null, verified: null,
        parentSha: null, additions: null, deletions: null, authors: [],
      }
    : null),
  compareCommits: vi.fn(async () => ({
    commits: world.onDefaultBranch ? [] : [{ sha: SHA }], truncated: false,
  })),
  listCommitPullRequestNumbers: vi.fn(async () => world.forgePullRequestNumbers),
};

vi.mock("@/lib/server/agent/forge", async () => ({
  ...(await vi.importActual<typeof import("@/lib/server/agent/forge-error")>("@/lib/server/agent/forge-error")),
  forgeFor: () => forge,
}));

const resolved: string[] = [];
vi.mock("@/lib/server/agent/repo-access", () => ({
  listProjectRepositories: async () => [REPO, ...world.otherRepositories].map((repoFullName, index) => {
    const repository = { provider: "github", repoFullName, defaultBranch: "main", externalRepoId: String(42 + index) };
    return { ...repository, resolve: async () => {
      resolved.push(repoFullName);
      return world.unavailable.includes(repoFullName) ? null
        : { ...repository, token: "t", linkId: `l${index}`, connectionId: "c" };
    } };
  }),
}));

vi.mock("@/lib/server/agent/pull-requests", () => ({
  rowProvider: (row: { provider: string }) => row.provider,
  findPullRequest: async (id: string) => world.pullRequests.find((row) => row.id === id) ?? null,
  listPullRequestsForIssues: async () => new Map([[ISSUE_ID, world.linkedPullRequests]]),
}));

const syncIssueStatusFromForgeWork = vi.fn(async () => {});
vi.mock("@/lib/server/agent/issue-status-sync", () => ({
  syncIssueStatusFromForgeWork,
  readIssueStatus: async () => "in_progress",
}));

vi.mock("@/lib/server/issue-events", () => ({
  insertEvents: async (_service: unknown, rows: Row[]) => { world.events.push(...rows); },
}));

vi.mock("./commit-content", () => ({ shouldEncryptCodeWorkContent: async () => false }));

vi.mock("./commit-ingest", () => ({
  fromForgeCommit: (commit: Row) => commit,
  storeCommit: async (opts: {
    push: { onDefaultBranch: boolean }; issueId: string; closes: boolean;
    commit: { sha: string };
  }) => {
    const known = world.commits.find((row) => row.sha === opts.commit.sha);
    if (known) {
      known.closes = (known.closes as boolean) || opts.closes;
      known.on_default_branch = (known.on_default_branch as boolean) || opts.push.onDefaultBranch;
      return { id: known.id };
    }
    const row = {
      id: `row-${world.commits.length + 1}`, issue_id: opts.issueId, provider: "github",
      external_repo_id: "42", sha: opts.commit.sha, closes: opts.closes,
      on_default_branch: opts.push.onDefaultBranch, pull_request_id: null,
    };
    world.commits.push(row);
    return { id: row.id };
  },
}));

/** A query over one in-memory table: filters, then the terminal call. */
function query(table: string) {
  const source = (): Row[] =>
    table === "issue_commits" ? world.commits
      : table === "pull_requests" ? world.pullRequests
        : table === "projects" ? [{ id: PROJECT_ID, key: "PRTF" }]
          : table === "issues" ? [{ id: ISSUE_ID, number: 22, status: "in_progress" }]
            : [];
  const filters: Array<(row: Row) => boolean> = [];
  let op: "select" | "update" | "delete" = "select";
  let patch: Row = {};
  const matching = () => source().filter((row) => filters.every((keep) => keep(row)));
  const run = () => {
    const rows = matching();
    if (op === "update") rows.forEach((row) => Object.assign(row, patch));
    if (op === "delete") {
      const list = source();
      for (const row of rows) list.splice(list.indexOf(row), 1);
    }
    return { data: rows, error: null };
  };
  const chain = {
    select: () => chain,
    update: (values: Row) => { op = "update"; patch = values; return chain; },
    delete: () => { op = "delete"; return chain; },
    eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return chain; },
    is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return chain; },
    in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return chain; },
    maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
    then: (resolve: (value: ReturnType<typeof run>) => unknown) => resolve(run()),
  };
  return chain;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ from: query }) }));
vi.mock("@/lib/server/issue-store", () => ({ issueStore: () => query("issues") }));

const { linkCommitToIssue, unlinkCommitFromIssue } = await import("./commit-link");

const issue = { id: ISSUE_ID, projectId: PROJECT_ID };
const link = (ref: unknown, closes?: boolean) =>
  linkCommitToIssue({ issue, ref, closes, actorId: "user-1" });

beforeEach(() => {
  world.commits = [];
  world.pullRequests = [];
  world.linkedPullRequests = [];
  world.events = [];
  world.message = "Tidy the portfolio header";
  world.onDefaultBranch = true;
  world.forgePullRequestNumbers = [];
  world.commitExists = true;
  world.otherRepositories = [];
  world.unavailable = [];
  world.repositoriesWithCommit = [REPO];
  syncIssueStatusFromForgeWork.mockClear();
});

describe("linkCommitToIssue", () => {
  it("links a commit by short SHA, writes one activity line and signals the status", async () => {
    const result = await link("8963588");
    expect(result).toMatchObject({
      ok: true, already: false,
      commit: { sha: SHA, onDefaultBranch: true, closes: false, url: `https://github.com/${REPO}/commit/${SHA}` },
    });
    expect(world.commits).toHaveLength(1);
    expect(world.events).toEqual([expect.objectContaining({
      issue_id: ISSUE_ID, actor_id: "user-1", type: "commit_linked", to_value: SHA,
    })]);
    expect(syncIssueStatusFromForgeWork).toHaveBeenCalledWith(expect.objectContaining({
      signal: { kind: "commits", closesOnDefaultBranch: false },
    }));
  });

  it("reads `closes` from the message and completes the issue on the default branch", async () => {
    world.message = "Fix the header\n\nFixes PRTF-22";
    const result = await link(SHA);
    expect(result).toMatchObject({ ok: true, commit: { closes: true } });
    expect(syncIssueStatusFromForgeWork).toHaveBeenCalledWith(expect.objectContaining({
      signal: { kind: "commits", closesOnDefaultBranch: true },
    }));
  });

  it("does not complete the issue from a commit that is not on the default branch", async () => {
    world.onDefaultBranch = false;
    await link(SHA, true);
    expect(syncIssueStatusFromForgeWork).toHaveBeenCalledWith(expect.objectContaining({
      signal: { kind: "commits", closesOnDefaultBranch: false },
    }));
  });

  it("replays without duplicating anything", async () => {
    await link(SHA);
    syncIssueStatusFromForgeWork.mockClear();
    const again = await link(`https://github.com/${REPO}/commit/${SHA}`);
    expect(again).toMatchObject({ ok: true, already: true });
    expect(world.commits).toHaveLength(1);
    expect(world.events).toHaveLength(1);
    expect(syncIssueStatusFromForgeWork).not.toHaveBeenCalled();
  });

  it("adds `closes` to a commit linked without it, without a second line", async () => {
    await link(SHA);
    const again = await link(SHA, true);
    expect(again).toMatchObject({ ok: true, already: false, commit: { closes: true } });
    expect(world.commits[0].closes).toBe(true);
    expect(world.events).toHaveLength(1);
  });

  it("finds the repository that has the commit, and asks for the URL when two do (MIN-1337)", async () => {
    world.otherRepositories = ["acme/mobile"];
    world.repositoriesWithCommit = ["acme/mobile"];
    expect(await link(SHA)).toMatchObject({ ok: true, commit: { url: `https://github.com/acme/mobile/commit/${SHA}` } });

    world.commits = [];
    world.repositoriesWithCommit = [REPO, "acme/mobile"];
    expect(await link(SHA)).toEqual({ ok: false, code: "commit_in_several_repositories" });
    expect(world.commits).toHaveLength(0);
    expect(await link(`https://github.com/${REPO}/commit/${SHA}`)).toMatchObject({ ok: true });
  });

  it("does not let an unreadable repository hide the commit of another", async () => {
    world.otherRepositories = ["acme/mobile"];
    forge.getCommit.mockRejectedValueOnce(new Error("forge down"));
    world.repositoriesWithCommit = ["acme/mobile"];
    expect(await link(SHA)).toMatchObject({ ok: true });
    // Not found is only said once every repository answered.
    world.repositoriesWithCommit = [];
    forge.getCommit.mockRejectedValueOnce(new Error("forge down"));
    await expect(link(SHA)).rejects.toThrow("forge down");
  });

  it("never says a commit is missing or elsewhere because a linked repository is out of reach (MIN-1337)", async () => {
    world.otherRepositories = ["acme/mobile"];
    world.unavailable = ["acme/mobile"];
    world.repositoriesWithCommit = [];
    await expect(link(SHA)).rejects.toMatchObject({ name: "ForgeApiError" });
    resolved.length = 0;
    await expect(link(`https://github.com/acme/mobile/commit/${SHA}`)).rejects.toMatchObject({ name: "ForgeApiError" });
    // A URL reaches the repository it names, and no other.
    expect(resolved).toEqual(["acme/mobile"]);
    world.repositoriesWithCommit = [REPO];
    expect(await link(SHA)).toMatchObject({ ok: true });
  });

  it("refuses a commit that a pull request linked to the issue carries, naming it", async () => {
    world.linkedPullRequests = [{
      id: PR_ID, provider: "github", repo_full_name: REPO, number: 12,
      url: `https://github.com/${REPO}/pull/12`,
    }];
    world.pullRequests = [{ id: PR_ID, merge_commit_shas: null }];
    world.forgePullRequestNumbers = [12];
    const result = await link(SHA);
    expect(result).toEqual({
      ok: false, code: "commit_in_pull_request",
      pullRequest: { id: PR_ID, number: 12, url: `https://github.com/${REPO}/pull/12` },
    });
    expect(world.commits).toHaveLength(0);
    expect(syncIssueStatusFromForgeWork).not.toHaveBeenCalled();
  });

  it("refuses the merge commit of a linked pull request without asking the forge", async () => {
    world.linkedPullRequests = [{ id: PR_ID, provider: "github", repo_full_name: REPO, number: 12, url: null }];
    world.pullRequests = [{ id: PR_ID, merge_commit_shas: [SHA] }];
    forge.listCommitPullRequestNumbers.mockClear();
    expect(await link(SHA)).toMatchObject({ ok: false, code: "commit_in_pull_request" });
    expect(forge.listCommitPullRequestNumbers).not.toHaveBeenCalled();
  });

  it("refuses what is not a commit of the linked repository", async () => {
    expect(await link("not a sha")).toEqual({ ok: false, code: "invalid_commit_ref" });
    expect(await link(`https://github.com/other/repo/commit/${SHA}`))
      .toEqual({ ok: false, code: "commit_outside_repo" });
    world.commitExists = false;
    expect(await link(SHA)).toEqual({ ok: false, code: "commit_not_found" });
  });
});

describe("unlinkCommitFromIssue", () => {
  const unlink = (ref: unknown) => unlinkCommitFromIssue({ issue, ref, actorId: "user-1" });

  it("unlinks by short SHA and writes a line, leaving the status", async () => {
    await link(SHA);
    syncIssueStatusFromForgeWork.mockClear();
    expect(await unlink("8963588")).toEqual({ ok: true, sha: SHA });
    expect(world.commits).toHaveLength(0);
    expect(world.events.at(-1)).toMatchObject({ type: "commit_unlinked", to_value: SHA });
    expect(syncIssueStatusFromForgeWork).not.toHaveBeenCalled();
  });

  it("refuses a commit that is not linked, or that a pull request carries", async () => {
    expect(await unlink(SHA)).toEqual({ ok: false, code: "commit_not_linked" });
    world.commits.push({ id: "r", issue_id: ISSUE_ID, provider: "github", sha: SHA, pull_request_id: PR_ID });
    world.pullRequests = [{ id: PR_ID, number: 12, url: null }];
    expect(await unlink(SHA)).toMatchObject({
      ok: false, code: "commit_in_pull_request", pullRequest: { number: 12 },
    });
    expect(world.commits).toHaveLength(1);
  });

  it("unlinks from the repository the URL names, when several have the commit (MIN-1337)", async () => {
    world.otherRepositories = ["acme/mobile"];
    const row = (id: string, external_repo_id: string, pull_request_id: string | null = null) =>
      ({ id, issue_id: ISSUE_ID, provider: "github", external_repo_id, sha: SHA, pull_request_id });
    world.commits.push(row("site", "42", PR_ID), row("mobile", "43"));
    expect(await unlink(SHA)).toEqual({ ok: false, code: "commit_in_several_repositories" });
    expect(world.commits).toHaveLength(2);
    expect(await unlink(`https://github.com/acme/mobile/commit/${SHA}`)).toEqual({ ok: true, sha: SHA });
    expect(world.commits.map((commit) => commit.id)).toEqual(["site"]);
    expect(await unlink(`https://github.com/acme/mobile/commit/${SHA}`)).toEqual({ ok: false, code: "commit_not_linked" });
    // The repository of a commit linked earlier may be unlinked since.
    world.commits = [row("gone", "99")];
    expect(await unlink(`https://github.com/acme/gone/commit/${SHA}`)).toEqual({ ok: true, sha: SHA });
  });
});
