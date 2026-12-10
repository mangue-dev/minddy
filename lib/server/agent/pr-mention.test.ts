import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-330 — which can make a project owner spend writing
 * `@numo` on a pull request.
 *
 * The subject of the file is a REFUSAL, not a feature: what we check
 * first, is that no replay starts. `startNumoPrReview` is therefore the
 * central witness — if it is called, the attack succeeded.
 *
 * The fake Supabase carries the five requests of the path (the ticket, the links of
 * repository, the owner, the members, the forge identities) and the counter of debit
 * `claim_forge_mention`, which it REALLY implements: the window and the rank rendered
 * are what decides the refusal and the only refusal comment, a false one which
 * would always return 1 would say nothing.
 */

const REPO = "mangue-dev/minddy";
const PROJECT_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const PR_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const OTHER_PROJECT_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const OTHER_OWNER_ID = "44444444-4444-4444-8444-444444444444";

const world = {
  /** forge account → minddy user who connected it. */
  identities: [] as Array<{
    user_id: string;
    account_login: string;
    provider: string;
    provider_account_id?: string;
    source?: string;
  }>,
  /** Members of PROJECT_ID. */
  members: [] as string[],
  /** Members of OTHER_PROJECT_ID. */
  otherMembers: [] as string[],
  /** Members whose project role is `reader` (MIN-693). */
  readers: new Set<string>(),
  links: [{ provider: "github", repo_full_name: REPO, project_id: PROJECT_ID }],
  trashed: new Set<string>(),
  /** The persisted counter, as rendered by the SQL function. */
  counters: new Map<string, number>(),
  rpcFails: false,
};

function ownerOf(projectId: string): string {
  return projectId === OTHER_PROJECT_ID ? OTHER_OWNER_ID : OWNER_ID;
}

vi.mock("@/lib/supabase-service", () => {
  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    let inValues: string[] | null = null;

    const rows = (): unknown[] => {
      if (table === "issues") return [];
      if (table === "project_git_links") {
        return world.links
          .filter(
            (l) =>
              l.provider === filters.provider &&
              l.repo_full_name === filters.repo_full_name,
          )
          .map((l) => ({
            project_id: l.project_id,
            created_at: "2026-01-01T00:00:00Z",
            projects: {
              owner_id: ownerOf(l.project_id),
              deleted_at: world.trashed.has(l.project_id) ? "2026-12-01" : null,
            },
          }));
      }
      if (table === "projects") {
        const id = (filters.id as string | undefined) ?? PROJECT_ID;
        return world.trashed.has(id) ? [] : [{ id, owner_id: ownerOf(id) }];
      }
      if (table === "project_members") {
        const projectId = (filters.project_id as string | undefined) ?? PROJECT_ID;
        return (projectId === OTHER_PROJECT_ID ? world.otherMembers : world.members)
          .filter((user_id) => !filters.user_id || filters.user_id === user_id)
          .map((user_id) => ({
            user_id,
            project_id: projectId,
            role: world.readers.has(user_id) ? "reader" : "member",
            can_comment: false,
          }));
      }
      if (table === "git_user_identities" || table === "git_connections") {
        return world.identities
          .filter((i) => i.provider === filters.provider)
          .filter((i) => !inValues || inValues.includes(i.user_id))
          .map((i) => ({
            user_id: i.user_id,
            account_login: i.account_login,
            provider_account_id: i.provider_account_id ?? `id-${i.account_login}`,
            source: i.source ?? "local",
          }));
      }
      return [];
    };

    const builder = {
      select: () => builder,
      eq: (column: string, value: unknown) => {
        filters[column] = value;
        return builder;
      },
      is: () => builder,
      in: (_column: string, values: string[]) => {
        inValues = values;
        return builder;
      },
      order: () => Promise.resolve({ data: rows(), error: null }),
      maybeSingle: () => Promise.resolve({ data: rows()[0] ?? null, error: null }),
      then: (resolve: (v: { data: unknown[]; error: null }) => unknown) =>
        resolve({ data: rows(), error: null }),
    };
    return builder;
  };

  const rpc = (_name: string, args: { p_key: string }) => {
    if (world.rpcFails) {
      return Promise.resolve({ data: null, error: { message: "boom" } });
    }
    const next = (world.counters.get(args.p_key) ?? 0) + 1;
    world.counters.set(args.p_key, next);
    return Promise.resolve({ data: next, error: null });
  };

  return { getServiceClient: () => ({ from, rpc }) };
});

vi.mock("@/lib/server/assistant/comment-agent", () => ({
  mentionsNumo: (body: string) => /@numo\b/i.test(body),
}));

vi.mock("./pull-requests", () => ({
  findPullRequestByNumber: vi.fn(async () => ({
    id: PR_ID,
    provider: "github",
    repo_full_name: REPO,
    number: 42,
    issue_id: null,
    state: "open",
  })),
}));

const createPullRequestComment = vi.fn(async (_opts: { body: string }) => ({
  id: 1,
  html_url: "u",
}));
const startNumoPrReview = vi.fn(
  async (_input: { userId: string; actorId?: string; projectId?: string | null }) => null);

vi.mock("./pr-scope", () => ({
  resolvePrScope: vi.fn(async () => ({
    forge: { createPullRequestComment },
    call: { token: "t", repoFullName: REPO, number: 42 },
  })),
}));
vi.mock("./pr-numo-review", () => ({ startNumoPrReview }));

const { handleForgeNumoMention } = await import("./pr-mention");
const { MENTION_LIMIT_PER_AUTHOR } = await import("./forge-mention-guard");

function mention(
  login: string | null,
  body = "@numo peux-tu relire ?",
  accountId: string | null = login ? `id-${login.toLowerCase()}` : null,
) {
  return handleForgeNumoMention({
    provider: "github",
    repoFullName: REPO,
    prNumber: 42,
    body,
    authorLogin: login,
    authorAccountId: accountId,
    sourceEventId: "forge-comment-1",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  world.identities = [
    { user_id: OWNER_ID, account_login: "clement", provider: "github" },
    { user_id: MEMBER_ID, account_login: "collegue", provider: "github" },
  ];
  world.members = [MEMBER_ID];
  world.otherMembers = [];
  world.links = [{ provider: "github", repo_full_name: REPO, project_id: PROJECT_ID }];
  world.trashed.clear();
  world.readers.clear();
  world.counters.clear();
  world.rpcFails = false;
});

describe("handleForgeNumoMention — who may trigger", () => {
  it("starts nothing for an author no member has connected", async () => {
    await mention("inconnu");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("starts nothing for a comment without an author", async () => {
    await mention(null);
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("starts nothing for a known forge account outside the project", async () => {
    world.members = [];
    world.identities.push({
      user_id: "33333333-3333-4333-8333-333333333333",
      account_login: "etranger",
      provider: "github",
    });
    await mention("etranger");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("answers a non-member ONCE, then stays silent", async () => {
    await mention("inconnu");
    expect(createPullRequestComment).toHaveBeenCalledTimes(1);
    const body = createPullRequestComment.mock.calls[0][0].body;
    expect(body).toContain("@inconnu");

    await mention("inconnu");
    await mention("inconnu");
    expect(createPullRequestComment).toHaveBeenCalledTimes(1);
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("lets a project member and the owner through", async () => {
    await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(1);
    await mention("Clement");
    expect(startNumoPrReview).toHaveBeenCalledTimes(2);
    expect(createPullRequestComment).not.toHaveBeenCalled();
  });

  it("does not let a reader's forge login trigger an owner-billed review", async () => {
    world.readers.add(MEMBER_ID);
    await mention("collegue");
    expect(startNumoPrReview).not.toHaveBeenCalled();
    // Treated like an unknown author: one explanation, then silence.
    expect(createPullRequestComment).toHaveBeenCalledTimes(1);
    expect(createPullRequestComment.mock.calls[0][0].body).toContain("Readers excluded");
  });

  it("keeps billing with the owner and the private conversation with the commenter", async () => {
    await mention("collegue");
    expect(startNumoPrReview.mock.calls[0][0].userId).toBe(OWNER_ID);
    expect(startNumoPrReview.mock.calls[0][0].actorId).toBe(MEMBER_ID);
  });
});

describe("handleForgeNumoMention — identity and authority (MIN-1106)", () => {
  it("does not trust a login that now belongs to another forge account", async () => {
    await mention("collegue", "@numo relis", "id-someone-who-took-the-login");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("ignores demo connections", async () => {
    world.identities = [{ user_id: MEMBER_ID, account_login: "collegue",
      provider: "github", source: "demo" }];
    await mention("collegue");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });

  it("runs the review in the author's own project, billed to its owner", async () => {
    world.links = [
      { provider: "github", repo_full_name: REPO, project_id: PROJECT_ID },
      { provider: "github", repo_full_name: REPO, project_id: OTHER_PROJECT_ID },
    ];
    world.members = [];
    world.otherMembers = [MEMBER_ID];
    await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(1);
    expect(startNumoPrReview.mock.calls[0][0]).toMatchObject({
      userId: OTHER_OWNER_ID,
      actorId: MEMBER_ID,
      projectId: OTHER_PROJECT_ID,
    });
  });

  it("gives a project in the trash no say", async () => {
    world.trashed.add(PROJECT_ID);
    await mention("collegue");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });
});

describe("handleForgeNumoMention — how many times", () => {
  it("refuses triggers beyond the hourly limit, and says so once", async () => {
    for (let i = 0; i < MENTION_LIMIT_PER_AUTHOR; i++) await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(MENTION_LIMIT_PER_AUTHOR);
    expect(createPullRequestComment).not.toHaveBeenCalled();

    await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(MENTION_LIMIT_PER_AUTHOR);
    expect(createPullRequestComment).toHaveBeenCalledTimes(1);

    await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(MENTION_LIMIT_PER_AUTHOR);
    expect(createPullRequestComment).toHaveBeenCalledTimes(1);
  });

  it("does not let a stranger consume the members' counter", async () => {
    for (let i = 0; i < 50; i++) await mention("inconnu");
    await mention("collegue");
    expect(startNumoPrReview).toHaveBeenCalledTimes(1);
  });

  it("refuses when the persisted counter is unavailable (fail-closed)", async () => {
    world.rpcFails = true;
    await mention("collegue");
    expect(startNumoPrReview).not.toHaveBeenCalled();
  });
});
