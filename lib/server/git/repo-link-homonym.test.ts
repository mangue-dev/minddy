import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  homonyms: [] as { project_id: string }[],
  links: [] as Record<string, unknown>[],
  upsert: vi.fn(),
  filters: [] as [string, string, unknown][],
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => {
      const chain: Record<string, unknown> = {};
      for (const op of ["select", "eq", "neq"]) {
        chain[op] = (column: string, value: unknown) => {
          state.filters.push([op, column, value]);
          return chain;
        };
      }
      chain.limit = async () => ({ data: state.homonyms, error: null });
      chain.upsert = async (values: Record<string, unknown>, options: unknown) => {
        state.upsert(values, options);
        state.links = [...state.links, { ...values, id: "new", git_connections: null }];
        return { error: null };
      };
      chain.order = () => chain;
      chain.then = (resolve: (result: unknown) => unknown) => resolve({ data: state.links, error: null });
      return chain;
    },
  }),
}));
vi.mock("./connections", () => ({
  getUserConnection: async () => ({ id: "conn-1", provider: "github", installation_id: 7, source: "demo", account_login: "demo-1" }),
}));
vi.mock("./demo-forge-flag", () => ({ assertDemoForgeEnabled: () => {}, isDemoConnectionSource: () => true }));
vi.mock("./demo-connections", () => ({
  listDemoCandidateRepos: async () => [{
    external_repo_id: "200", owner: "acme", name: "app", full_name: "acme/app", default_branch: "main",
  }],
  purgeDemoRepository: vi.fn(),
}));
vi.mock("./repository-name-content", () => ({
  decodeRepositoryName: async (_provider: string, name: string) => name,
  registerRepositoryName: async (_provider: string, name: string) => name,
  shouldProtectRepositoryNames: async () => false,
}));
vi.mock("./default-branch-content", () => ({
  decodeDefaultBranch: async (_id: string, branch: string) => branch,
  encodeDefaultBranch: async (_id: string, branch: string) => branch,
  shouldEncryptDefaultBranch: async () => false,
}));
vi.mock("./github-app", () => ({ listInstallationRepositories: vi.fn() }));
vi.mock("./gitlab-app", () => ({ getGitlabAccessToken: vi.fn(), listGitlabProjects: vi.fn() }));
vi.mock("./forge-provider", () => ({ forgeProviderForConnection: vi.fn() }));
vi.mock("@/lib/server/forge-relay/client", () => ({ isForgeRelayClientConfigured: () => false }));
vi.mock("@/lib/server/forge-relay/link-push", () => ({ pushRelayLinkEvent: vi.fn() }));

const { bindRepo } = await import("./repo-links");

beforeEach(() => {
  state.homonyms = [];
  state.links = [];
  state.upsert.mockReset();
  state.filters = [];
});

// Pull requests find a repository by its name (MIN-1106).
describe("bindRepo refuses a name another link holds for a different repository", () => {
  it("refuses without writing when another link uses the name with another repository id", async () => {
    state.homonyms = [{ project_id: "other" }];
    const result = await bindRepo({ projectId: "p1", userId: "u1", connectionId: "conn-1", externalRepoId: "200" });
    expect(result).toEqual({ ok: false, errorKey: "repoNameConflict", status: 409 });
    expect(state.upsert).not.toHaveBeenCalled();
    expect(state.filters).toEqual(expect.arrayContaining([
      ["eq", "repo_full_name", "acme/app"],
      ["neq", "external_repo_id", "200"],
    ]));
    // This project's own other repositories count too (MIN-1337).
    expect(state.filters).not.toContainEqual(["neq", "project_id", "p1"]);
  });

  it("binds when no other repository holds the name", async () => {
    await bindRepo({ projectId: "p1", userId: "u1", connectionId: "conn-1", externalRepoId: "200" });
    expect(state.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ external_repo_id: "200", repo_full_name: "acme/app" }), expect.anything());
  });

  it("adds the repository next to the one the project already links (MIN-1337)", async () => {
    state.links = [{ id: "first", provider: "github", external_repo_id: "100", repo_full_name: "acme/site", git_connections: null }];
    const result = await bindRepo({ projectId: "p1", userId: "u1", connectionId: "conn-1", externalRepoId: "200" });
    expect(state.upsert).toHaveBeenCalledWith(expect.anything(), { onConflict: "project_id,provider,external_repo_id" });
    expect(result).toMatchObject({ ok: true, link: { external_repo_id: "200" } });
  });
});
