import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-163bis — the manual attachment of a PR to a ticket, which has become the point of
 * passage of THREE surfaces (app dialog, MCP, Numo). What is tested here
 * is exactly what changes depending on the caller without having to change the response:
 * the scale of refusals, and the fact that an agent who replays his call finds a
 * success where the screen should see a conflict.
 *
 * The fake Supabase carries the only three forms of request from the heart: the list
 * of projects in a repository, the search for a living PR on a ticket, and
 * the CONDITIONAL writing of the link — it is this which makes the gesture atomic, and
 * the fake really applies it (otherwise the test would say nothing about the race).
 */

const PR_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ISSUE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OTHER_ISSUE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const PROJECT_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const FOREIGN_PROJECT_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const REPO = "mangue-dev/minddy";

interface PrRow {
  id: string;
  provider: string;
  repo_full_name: string;
  number: number;
  state: string;
  issue_id: string | null;
  url: string | null;
  title: string | null;
}

const world = {
  /** Projects that link the repository (`project_git_links` + its embedded project). */
  links: [] as Array<{ provider: string; repo_full_name: string; project_id: string }>,
  prs: [] as PrRow[],
  associations: [] as { prId: string; issueId: string }[],
};

function makePr(over: Partial<PrRow> = {}): PrRow {
  return {
    id: PR_ID,
    provider: "github",
    repo_full_name: REPO,
    number: 42,
    state: "open",
    issue_id: null,
    url: `https://github.com/${REPO}/pull/42`,
    title: "A title without an issue reference",
    ...over,
  };
}

vi.mock("@/lib/supabase-service", () => {
  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    let inFilter: { column: string; values: unknown[] } | null = null;
    let patch: Record<string, unknown> | null = null;

    const rows = (): unknown[] => {
      if (table === "project_git_links") {
        return world.links
          .filter((l) =>
            Object.entries(filters).every(
              ([column, value]) => (l as Record<string, unknown>)[column] === value,
            ),
          )
          .map((l) => ({
            provider: l.provider,
            repo_full_name: l.repo_full_name,
            // Embedded to-one relationship: `projectsForRepo` reads `row.project`.
            project: { id: l.project_id, key: "MIN" },
          }));
      }
      return world.prs.filter(
        (pr) =>
          Object.entries(filters).every(
            ([column, value]) =>
              ((pr as unknown as Record<string, unknown>)[column] ?? null) === value,
          ) &&
          (!inFilter ||
            inFilter.values.includes(
              (pr as unknown as Record<string, unknown>)[inFilter.column],
            )),
      );
    };

    /** Conditional writing: it ONLY affects the lines that the
 filters retain — including `is("issue_id", null)`. */
    const applyUpdate = (): unknown[] => {
      const targets = rows() as PrRow[];
      for (const row of targets) Object.assign(row, patch);
      return targets.map((row) => ({ id: row.id }));
    };

    const query: Record<string, unknown> = {};
    const chain = () => query;
    query.select = chain;
    query.limit = chain;
    query.order = chain;
    query.update = (values: Record<string, unknown>) => {
      patch = values;
      return query;
    };
    query.eq = (column: string, value: unknown) => {
      filters[column] = value;
      return query;
    };
    query.is = (column: string, value: unknown) => {
      filters[column] = value;
      return query;
    };
    query.in = (column: string, values: unknown[]) => {
      inFilter = { column, values };
      return query;
    };
    // The scan buffers `pull_request_syncs`: nothing to observe here.
    query.upsert = async () => ({ error: null });
    query.maybeSingle = async () => {
      const found = patch ? applyUpdate() : rows();
      return { data: found[0] ?? null, error: null };
    };
    // Awaitable without `.maybeSingle()`: the form of list reads.
    query.then = (resolve: (v: unknown) => unknown) =>
      Promise.resolve({ data: patch ? applyUpdate() : rows(), error: null }).then(resolve);
    return query;
  };
  const rpc = async (name: string, args: Record<string, unknown>) => {
    if (name !== "link_pull_request_to_issue_atomic") {
      return { data: null, error: { message: `unexpected RPC ${name}` } };
    }
    const pr = world.prs.find((row) => row.id === args.p_pr_id);
    if (!pr) return { data: "pr_not_found", error: null };
    if (pr.issue_id === args.p_issue_id || world.associations.some((link) => link.prId === pr.id && link.issueId === args.p_issue_id)) {
      return { data: "already", error: null };
    }
    world.associations.push({ prId: pr.id, issueId: args.p_issue_id as string });
    pr.issue_id ??= args.p_issue_id as string;
    return { data: "linked", error: null };
  };
  return { getServiceClient: () => ({ from, rpc }) };
});

const broadcast = vi.fn();
vi.mock("./pr-live", () => ({ broadcastPrChanged: (...a: unknown[]) => broadcast(...a) }));

const syncStatus = vi.fn();
const readStatus = vi.fn(async () => "in_review");
vi.mock("./issue-status-sync", () => ({
  syncIssueStatusFromPr: (...a: unknown[]) => syncStatus(...a),
  readIssueStatus: (...a: unknown[]) => readStatus(...(a as [])),
}));

const linkedRepository = vi.fn(async () => null as { token: string } | null);
vi.mock("./repo-access", () => ({
  resolveLinkedRepositoryForRepo: (...a: unknown[]) => linkedRepository(...(a as [])),
}));

/** The scan reads the forge: we give it an empty deposit, which is enough to
 verify that it has indeed been ATTEMPTED before concluding “not found”. */
const sweep = vi.fn(async (_opts: unknown) => ({ pulls: [], truncated: false }));
vi.mock("./forge", () => ({
  forgeFor: () => ({ listPullRequests: sweep }),
}));

const { linkPullRequestToIssue, resolveProjectPullRequest } = await import("./pr-link");

beforeEach(() => {
  world.links = [{ provider: "github", repo_full_name: REPO, project_id: PROJECT_ID }];
  world.prs = [makePr()];
  world.associations = [];
  broadcast.mockClear();
  syncStatus.mockClear();
  readStatus.mockClear();
  readStatus.mockResolvedValue("in_review");
  linkedRepository.mockClear();
  linkedRepository.mockResolvedValue(null);
});

const link = (over: { pr?: PrRow; issueId?: string; projectId?: string } = {}) =>
  linkPullRequestToIssue({
    pr: (over.pr ?? world.prs[0]) as never,
    issue: { id: over.issueId ?? ISSUE_ID, projectId: over.projectId ?? PROJECT_ID },
    actorId: "user-1",
  });

describe("linkPullRequestToIssue", () => {
  it("links a free PR and synchronizes the issue status", async () => {
    const result = await link();

    expect(result).toEqual({ ok: true, already: false, status: "in_review" });
    expect(world.prs[0].issue_id).toBe(ISSUE_ID);
    expect(broadcast).toHaveBeenCalledWith(PR_ID, ["pr"]);
    expect(syncStatus).toHaveBeenCalledWith({
      issueId: ISSUE_ID,
      actorId: "user-1",
      prState: "open",
    });
  });

  it("reports the status the issue really has, not the one this PR implies", async () => {
    // Merged, but another PR of the issue is still open and holds it in review.
    world.prs = [makePr({ state: "merged" })];
    readStatus.mockResolvedValue("in_review");
    await expect(link()).resolves.toMatchObject({ ok: true, status: "in_review" });
    expect(syncStatus).toHaveBeenCalledWith(expect.objectContaining({ prState: "merged" }));
    expect(syncStatus.mock.invocationCallOrder[0])
      .toBeLessThan(readStatus.mock.invocationCallOrder[0]);
  });

  it("replaying the same association succeeds without rewriting status", async () => {
    world.prs = [makePr({ issue_id: ISSUE_ID })];

    const result = await link();

    expect(result).toEqual({ ok: true, already: true, status: "in_review" });
    // The gesture is already done: no distribution, no rewritten status.
    expect(broadcast).not.toHaveBeenCalled();
    expect(syncStatus).not.toHaveBeenCalled();
  });

  it("adds an issue to a PR that already has another issue", async () => {
    world.prs = [makePr({ issue_id: OTHER_ISSUE_ID })];

    await expect(link()).resolves.toMatchObject({ ok: true, already: false });
    expect(world.associations).toContainEqual({ prId: PR_ID, issueId: ISSUE_ID });
    expect(world.prs[0].issue_id).toBe(OTHER_ISSUE_ID);
  });

  it("replays a secondary association without changing either issue", async () => {
    world.prs = [makePr({ issue_id: OTHER_ISSUE_ID })];
    await link();
    syncStatus.mockClear();
    await expect(link()).resolves.toMatchObject({ ok: true, already: true });
    expect(world.associations).toHaveLength(1);
    expect(syncStatus).not.toHaveBeenCalled();
  });

  it("preserves both concurrent associations to the same PR", async () => {
    const outcomes = await Promise.all([link(), link({ issueId: OTHER_ISSUE_ID })]);
    expect(outcomes.every((outcome) => outcome.ok)).toBe(true);
    expect(world.associations).toHaveLength(2);
  });

  it("rejects issues from projects that do not link the repository", async () => {
    await expect(link({ projectId: FOREIGN_PROJECT_ID })).resolves.toEqual({
      ok: false,
      code: "issue_outside_repo",
    });
    expect(world.prs[0].issue_id).toBeNull();
  });

  it("links a second PR to an issue that already has a live one (MIN-1227)", async () => {
    world.prs = [makePr(), makePr({ id: "pr-2", number: 7, state: "draft", issue_id: ISSUE_ID })];

    await expect(link({ pr: world.prs[0] })).resolves.toMatchObject({ ok: true, already: false });
    expect(world.prs.map((pr) => pr.issue_id)).toEqual([ISSUE_ID, ISSUE_ID]);
  });

  it("keeps both links when two live PRs reach the issue at once", async () => {
    world.prs = [makePr(), makePr({ id: "pr-2", number: 7 })];

    const outcomes = await Promise.all(world.prs.map((pr) => link({ pr })));

    expect(outcomes.every((outcome) => outcome.ok)).toBe(true);
    expect(world.associations).toHaveLength(2);
  });
});

describe("resolveProjectPullRequest", () => {
  const resolve = (ref: string | number | null | undefined, projectId = PROJECT_ID) =>
    resolveProjectPullRequest({ projectId, ref, userId: "user-1" });

  it("finds the linked repository PR by number or URL", async () => {
    await expect(resolve("#42")).resolves.toEqual({ pr: world.prs[0] });
    await expect(resolve(`https://github.com/${REPO}/pull/42`)).resolves.toEqual({
      pr: world.prs[0],
    });
  });

  it("refuses the URL of another repository's pull request (MIN-1106)", async () => {
    await expect(resolve("https://github.com/someone/else/pull/42")).resolves.toEqual({ error: "outside_repo" });
    await expect(resolve(`https://gitlab.com/${REPO}/-/merge_requests/42`)).resolves.toEqual({ error: "outside_repo" });
    await expect(resolve(`https://github.com/${REPO.toUpperCase()}/pull/42`)).resolves.toEqual({ pr: world.prs[0] });
    expect(sweep).not.toHaveBeenCalled();
  });

  it("rejects references that do not name a pull request", async () => {
    await expect(resolve("MIN-42")).resolves.toEqual({ error: "invalid_ref" });
  });

  it("reports a missing repository before looking up the PR", async () => {
    world.links = [];
    await expect(resolve("#42")).resolves.toEqual({ error: "no_repository" });
  });

  it("scans the repository before giving up on an unknown number", async () => {
    linkedRepository.mockResolvedValue({ token: "t" });

    await expect(resolve("#404")).resolves.toEqual({ error: "not_found" });
    // The catch-up has taken place: a PR opened thirty seconds ago on a
    // repository without webhook is not yet in base, and “not found” would be false.
    expect(linkedRepository).toHaveBeenCalled();
    expect(sweep).toHaveBeenCalled();
  });

  it("looks in every repository the project links, and never guesses between two (MIN-1337)", async () => {
    const mobile = "acme/mobile";
    const mobilePr = makePr({ id: "pr-mobile", repo_full_name: mobile, number: 7, url: `https://github.com/${mobile}/pull/7` });
    world.links.push({ provider: "github", repo_full_name: mobile, project_id: PROJECT_ID });
    world.prs.push(mobilePr);
    await expect(resolve("#7")).resolves.toEqual({ pr: mobilePr });
    await expect(resolve("#42")).resolves.toEqual({ pr: world.prs[0] });

    world.prs.push(makePr({ id: "pr-twin", number: 7 }));
    await expect(resolve("#7")).resolves.toEqual({ error: "ambiguous" });
    await expect(resolve(`https://github.com/${mobile}/pull/7`)).resolves.toEqual({ pr: mobilePr });
  });

  it("scans the repositories that lack a number another one has, before taking it (MIN-1337)", async () => {
    const mobile = "acme/mobile";
    world.links.push({ provider: "github", repo_full_name: mobile, project_id: PROJECT_ID });
    linkedRepository.mockResolvedValue({ token: "t" });
    sweep.mockClear();
    // Opened in the other repository a moment ago: no webhook told of it yet.
    sweep.mockImplementationOnce(async () => {
      world.prs.push(makePr({ id: "pr-new", repo_full_name: mobile, url: `https://github.com/${mobile}/pull/42` }));
      return { pulls: [], truncated: false };
    });
    await expect(resolve("#42")).resolves.toEqual({ error: "ambiguous" });
    expect(sweep).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ repoFullName: mobile }));
    // A URL names its repository: nothing else to look at.
    await expect(resolve(`https://github.com/${REPO}/pull/42`)).resolves.toEqual({ pr: world.prs[0] });
    expect(sweep).toHaveBeenCalledOnce();
  });

  it("handles forge failures during resolution", async () => {
    linkedRepository.mockRejectedValue(new Error("forge down"));
    await expect(resolve("#404")).resolves.toEqual({ error: "not_found" });
  });
});
