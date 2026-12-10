import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  links: [] as { project: { id: string; key: string; deleted_at: string | null } | null }[],
  issueLookups: [] as unknown[][],
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.then = (resolve: (value: unknown) => unknown) =>
        Promise.resolve({ data: state.links, error: null }).then(resolve);
      return chain;
    },
  }),
}));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => {
    const filters: unknown[] = [];
    const chain: Record<string, unknown> = {};
    chain.select = () => chain;
    chain.eq = (column: string, value: unknown) => (filters.push([column, value]), chain);
    chain.is = () => chain;
    chain.maybeSingle = async () => {
      state.issueLookups.push(filters);
      return { data: { id: "issue-found" }, error: null };
    };
    return chain;
  },
}));
vi.mock("@/lib/server/git/repository-name-content", () => ({
  repositoryStorageName: async (_provider: string, name: string) => name,
  decodeRepositoryName: async (_provider: string, name: string) => name,
}));

const { projectsForRepo, resolveIssueForPr } = await import("./pull-requests");

beforeEach(() => {
  state.links = [];
  state.issueLookups = [];
});

const resolve = () => resolveIssueForPr({ provider: "github", repoFullName: "acme/app", branch: "min-42-fix" });

// A pull request resolves to exactly one live project's ticket (MIN-1106).
describe("pull request ticket resolution", () => {
  it("leaves out projects in the trash", async () => {
    state.links = [
      { project: { id: "trashed", key: "MIN", deleted_at: "2026-12-01T00:00:00Z" } },
      { project: { id: "live", key: "MIN", deleted_at: null } },
    ];
    expect(await projectsForRepo("github", "acme/app")).toEqual([{ id: "live", key: "MIN" }]);
    expect(await resolve()).toBe("issue-found");
    expect(state.issueLookups[0]).toContainEqual(["project_id", "live"]);
  });

  it("resolves nothing when two live projects share the key", async () => {
    state.links = [
      { project: { id: "a", key: "MIN", deleted_at: null } },
      { project: { id: "b", key: "MIN", deleted_at: null } },
    ];
    expect(await resolve()).toBeNull();
    expect(state.issueLookups).toEqual([]);
  });
});
