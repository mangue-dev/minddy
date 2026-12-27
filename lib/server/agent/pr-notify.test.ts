import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * Who hears about a pull request. The forge account alone does not say who
 * acted: agents use the account of the person they work for, which left that
 * person without a single notification (MIN-1341).
 */

const h = vi.hoisted(() => ({
  insert: vi.fn(),
  members: { p1: ["author", "reviewer", "other"], p2: ["author", "elsewhere"] } as Record<string, string[]>,
  accounts: {} as Record<string, string[]>,
  /** Rows of `code_session_pull_requests`. */
  opener: null as string | null,
  autoFix: null as number | null,
  found: null as unknown,
}));

vi.mock("@/lib/server/notifications", () => ({
  insertNotifications: h.insert,
  projectMemberIds: async (_client: unknown, projectId: string) => new Set(h.members[projectId] ?? []),
}));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => {
    const query = { select: () => query, eq: () => query, is: () => query,
      maybeSingle: async () => ({ data: { project_id: "p1" } }) };
    return query;
  },
}));
vi.mock("./pr-activity", () => ({
  minddyUsersForForgeAccount: async ({ login }: { login: string | null }) => h.accounts[login ?? ""] ?? [],
}));
vi.mock("./pull-requests", () => ({
  findPullRequest: async () => h.found,
  isLivePullRequest: (pr: { state: string }) => pr.state === "open" || pr.state === "draft",
  projectsForRepo: async () => [{ id: "p1", key: "A" }, { id: "p2", key: "B" }],
  rowProvider: () => "github",
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      let attempts = Infinity;
      const query = {
        select: () => query,
        eq: () => query,
        lte: (_column: string, value: number) => { attempts = value; return query; },
        limit: async () => ({ data: h.autoFix !== null && h.autoFix <= attempts ? [{ session_id: "s" }] : [], error: null }),
        maybeSingle: async () => ({ data: h.opener ? { code_sessions: { user_id: h.opener } } : null, error: null }),
      };
      return query;
    },
  }),
}));

const {
  notifyPullRequestChecksFailed, notifyPullRequestOpened, notifyPullRequestOpenedByAgent, notifyPullRequestOwners,
  notifyPullRequestReviewRequested,
} = await import("./pr-notify");

const PR = { id: "pr", provider: "github", repo_full_name: "acme/app", number: 7, state: "open", issue_id: "issue",
  author_login: "octo-author" } as unknown as Parameters<typeof notifyPullRequestChecksFailed>[0];
const by = (login: string) => ({ accountId: null, login });
/** [recipient, actor] of each row written, with the type they share. */
const told = () => h.insert.mock.calls.flatMap(([, rows]) =>
  (rows as Array<{ user_id: string; actor_id: string | null }>).map((row) => [row.user_id, row.actor_id]));

beforeEach(() => {
  h.insert.mockReset().mockResolvedValue(1);
  h.accounts = { "octo-author": ["author"], "octo-reviewer": ["reviewer"], "octo-stranger": ["stranger"] };
  h.opener = null;
  h.autoFix = null;
  h.found = PR;
});

describe("a pull request opens", () => {
  it("tells every member but the one whose account opened it", async () => {
    await notifyPullRequestOpened(PR, by("octo-author"));
    expect(told()).toEqual([["reviewer", null], ["other", null]]);
  });

  it("tells a member of two linked projects once", async () => {
    await notifyPullRequestOpened({ ...PR, issue_id: null }, by("octo-reviewer"));
    expect(told().map(([id]) => id)).toEqual(["author", "other", "elsewhere"]);
  });

  it("tells the person whose agent opened it, although the forge names their account", async () => {
    await notifyPullRequestOpenedByAgent("pr", "author");
    expect(told()).toEqual([["author", null]]);
    expect(h.insert).toHaveBeenCalledWith(expect.anything(), expect.anything(), { deduplicatePullRequestOpened: true });
  });

  it("announces nothing once it is merged, nor to someone who left the project", async () => {
    await notifyPullRequestOpenedByAgent("pr", "stranger");
    h.found = { ...PR, state: "merged" };
    await notifyPullRequestOpenedByAgent("pr", "author");
    expect(told()).toEqual([]);
  });
});

describe("a pull request moves", () => {
  it("tells its author who approved it", async () => {
    await notifyPullRequestOwners(PR, "pr_approved", by("octo-reviewer"));
    expect(told()).toEqual([["author", "reviewer"]]);
  });

  it("names no one outside the project", async () => {
    await notifyPullRequestOwners(PR, "pr_changes_requested", by("octo-stranger"));
    expect(told()).toEqual([["author", null]]);
  });

  it("does not tell a person about their own merge, but tells them about an automatic one", async () => {
    await notifyPullRequestOwners(PR, "pr_merged", by("octo-author"));
    expect(told()).toEqual([]);
    await notifyPullRequestOwners(PR, "pr_merged", by("octo-author"), { automatic: true });
    expect(told()).toEqual([["author", null]]);
  });

  it("belongs to the owner of the conversation that opened it, whatever account it used", async () => {
    h.opener = "other";
    await notifyPullRequestOwners({ ...PR, author_login: "ci-machine" }, "pr_merged", by("octo-reviewer"));
    expect(told()).toEqual([["other", "reviewer"]]);
  });

  it("tells the reviewer who is asked, and not one who asks themselves", async () => {
    await notifyPullRequestReviewRequested(PR, ["octo-reviewer", "unknown"], by("octo-author"));
    expect(told()).toEqual([["reviewer", "author"]]);
    h.insert.mockClear();
    await notifyPullRequestReviewRequested(PR, ["octo-reviewer"], by("octo-reviewer"));
    expect(told()).toEqual([]);
  });
});

describe("its CI fails", () => {
  it("tells its author, unless a conversation is still fixing it", async () => {
    h.autoFix = 3;
    await notifyPullRequestChecksFailed(PR);
    expect(told()).toEqual([]);
    // One more than the maximum: auto-fix gave up.
    h.autoFix = 4;
    await notifyPullRequestChecksFailed(PR);
    expect(told()).toEqual([["author", null]]);
  });

  it("says nothing about a pull request that ended", async () => {
    await notifyPullRequestChecksFailed({ ...PR, state: "merged" });
    expect(told()).toEqual([]);
  });
});

it("never fails the webhook", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  h.insert.mockRejectedValue(new Error("database down"));
  await expect(notifyPullRequestOpened(PR, by("octo-author"))).resolves.toBeUndefined();
  error.mockRestore();
});
