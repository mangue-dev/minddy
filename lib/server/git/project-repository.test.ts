import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  connections: vi.fn(), connection: vi.fn(), candidates: vi.fn(), bind: vi.fn(), current: vi.fn(),
  reserve: vi.fn(), release: vi.fn(),
}));

vi.mock("./connections", () => ({ listUserConnections: h.connections, getUserConnection: h.connection }));
vi.mock("./repo-links", () => ({ bindRepo: h.bind, getProjectLinks: h.current, listCandidateRepos: h.candidates }));
vi.mock("./demo-forge-flag", () => ({ isDemoForgeEnabled: () => false }));
vi.mock("./commit-ingest", () => ({ syncDefaultBranchCommits: vi.fn() }));
vi.mock("@/lib/server/agent/pull-requests", () => ({ syncRepoPullRequests: vi.fn() }));
vi.mock("@/lib/server/agent/repo-access", () => ({ resolveLinkedRepository: vi.fn(async () => null) }));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: vi.fn() }));
vi.mock("@/lib/server/provider-operation-guard", () => ({
  reserveProviderOperation: h.reserve, releaseProviderOperation: h.release,
}));

const { findAccessibleRepository, linkRepositoryByReference } = await import("./project-repository");

const USER = "owner";
const repo = (id: string, full_name: string) => ({ external_repo_id: id, full_name, default_branch: "main" });
const link = (id: string, name: string) =>
  ({ provider: "github", external_repo_id: id, repo_full_name: name, default_branch: "main" });

/** The accounts the person connected, each with the repositories it shows. */
function connected(accounts: Record<string, { provider: "github" | "gitlab"; repos: ReturnType<typeof repo>[] | Error; demo?: boolean }>) {
  h.connections.mockResolvedValue(Object.entries(accounts)
    .map(([id, { provider, demo }]) => ({ id, provider, account_login: id, demo: demo === true })));
  h.connection.mockImplementation(async (_user: string, id: string) => ({ id, provider: accounts[id].provider }));
  h.candidates.mockImplementation(async ({ id }: { id: string }) => {
    const { repos } = accounts[id];
    if (repos instanceof Error) throw repos;
    return repos;
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  h.reserve.mockResolvedValue({ state: "reserved" });
  h.current.mockResolvedValue([]);
  h.bind.mockResolvedValue({ ok: true, link: link("1", "acme/site") });
});

describe("findAccessibleRepository", () => {
  it("finds a repository by address or name, whatever its case, among every connected account", async () => {
    connected({ work: { provider: "github", repos: [repo("1", "Acme/Site")] }, lab: { provider: "gitlab", repos: [repo("2", "acme/team/api")] } });
    expect(await findAccessibleRepository(USER, "https://github.com/acme/site.git"))
      .toMatchObject({ ok: true, repository: { provider: "github", connectionId: "work", externalRepoId: "1" } });
    expect(await findAccessibleRepository(USER, "acme/team/api"))
      .toMatchObject({ ok: true, repository: { provider: "gitlab", connectionId: "lab" } });
  });

  it("tells a missing account from a repository out of reach", async () => {
    connected({ work: { provider: "github", repos: [repo("1", "acme/site")] } });
    expect(await findAccessibleRepository(USER, "https://gitlab.com/acme/site")).toEqual({ ok: false, reason: "not_connected", provider: "gitlab" });
    expect(await findAccessibleRepository(USER, "acme/other")).toEqual({ ok: false, reason: "not_accessible" });
  });

  it("never links a guess: one name on both forges, or an account that could not be read", async () => {
    connected({ work: { provider: "github", repos: [repo("1", "acme/site")] }, lab: { provider: "gitlab", repos: [repo("2", "acme/site")] } });
    expect(await findAccessibleRepository(USER, "acme/site")).toEqual({ ok: false, reason: "ambiguous" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    connected({ work: { provider: "github", repos: new Error("revoked") } });
    expect(await findAccessibleRepository(USER, "acme/site")).toEqual({ ok: false, reason: "unreadable" });
  });

  it("leaves the demo account out where the demo forge is off", async () => {
    connected({ demo: { provider: "github", demo: true, repos: [repo("1", "acme/site")] } });
    expect(await findAccessibleRepository(USER, "acme/site")).toMatchObject({ reason: "not_connected" });
  });
});

describe("linkRepositoryByReference", () => {
  const linkSite = () => linkRepositoryByReference({ projectId: "project", userId: USER, repository: "acme/site" });

  beforeEach(() => connected({ work: { provider: "github", repos: [repo("1", "acme/site")] } }));

  it("links through the account that sees the repository, and frees the reservation", async () => {
    expect(await linkSite()).toMatchObject({ ok: true, link: { repo_full_name: "acme/site" } });
    expect(h.bind).toHaveBeenCalledWith({ projectId: "project", userId: USER, connectionId: "work", externalRepoId: "1" });
    expect(h.release).toHaveBeenCalledOnce();
  });

  it("links next to the repositories the project has, each with its own catch-up (MIN-1337)", async () => {
    h.current.mockResolvedValue([link("9", "acme/old")]);
    expect(await linkSite()).toMatchObject({ ok: true, link: { external_repo_id: "1" } });
    expect(h.bind).toHaveBeenCalledOnce();
    // A key shared by the project would skip the second repository's catch-up.
    expect(h.reserve).toHaveBeenCalledWith(expect.objectContaining({ resourceKey: "project:project:repo:1:pull_requests" }));
    // The hourly count covers every repository the person links.
    for (const [{ limit }] of h.reserve.mock.calls.filter(([call]) => call.operation !== "repository_enumeration")) {
      expect(limit).toBeGreaterThanOrEqual(60);
    }
  });

  it("changes nothing when this repository is already linked", async () => {
    h.current.mockResolvedValue([link("9", "acme/old"), link("1", "acme/site")]);
    expect(await linkSite()).toMatchObject({ ok: true });
    expect(h.bind).not.toHaveBeenCalled();
  });
});
