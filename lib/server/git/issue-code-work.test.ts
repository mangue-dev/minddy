import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Array<Record<string, unknown>>>,
  pullRequests: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({
  from: (table: string) => {
    let rows = h.tables[table] ?? [];
    const query = {
      select: () => query,
      eq: (column: string, value: unknown) => { rows = rows.filter((row) => row[column] === value); return query; },
      maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(resolve),
    };
    return query;
  },
}) }));
vi.mock("@/lib/server/agent/pull-requests", async (original) => ({
  ...(await original<typeof import("@/lib/server/agent/pull-requests")>()),
  listPullRequestsForIssues: async () => new Map([["issue", h.pullRequests]]),
}));
vi.mock("./commit-content", () => ({ decodeCodeWorkRow: async (_table: string, row: unknown) => row }));
vi.mock("./repository-name-content", async (original) => ({
  ...(await original<typeof import("./repository-name-content")>()),
  decodeRepositoryName: async (_provider: string, name: string | null) => name,
}));

const { readForgeWork } = await import("./issue-code-work");

const branch = (external_repo_id: string) => ({ issue_id: "issue", provider: "github", external_repo_id, branch: "min-42", pushed_at: "2026-12-30T10:00:00Z" });
const pushed = async (...repositories: string[]) => {
  h.tables.issue_branches = repositories.map(branch);
  return (await readForgeWork("issue")).branchPushed;
};

beforeEach(() => {
  h.tables = {
    issues: [{ id: "issue", project_id: "project" }],
    project_git_links: [["1", "acme/web"], ["2", "acme/api"]].map(([external_repo_id, repo_full_name]) =>
      ({ project_id: "project", provider: "github", external_repo_id, repo_full_name })),
  };
  h.pullRequests = [{ provider: "github", repo_full_name: "Acme/Web", head_branch: "min-42", state: "open" }];
});

describe("readForgeWork", () => {
  it("counts a branch as pushed unless a pull request of its own repository carries it (MIN-1337)", async () => {
    expect(await pushed("1")).toBe(false);
    expect(await pushed("1", "2")).toBe(true);
    // Unlinked since: no name to compare, so the branch name decides.
    expect(await pushed("3")).toBe(false);
    h.pullRequests = [];
    expect(await pushed("1")).toBe(true);
  });
});
