import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanLimitError } from "@/lib/server/plan-limit-error";
import type { AgentProjectInput } from "./project-operations";

const h = vi.hoisted(() => ({
  create: vi.fn(), icon: vi.fn(), importCsv: vi.fn(), issueLimit: vi.fn(), hasAi: vi.fn(), canAssign: vi.fn(),
  bind: vi.fn(), find: vi.fn(), link: vi.fn(), list: vi.fn(), unlink: vi.fn(), projectLink: vi.fn(), folder: vi.fn(),
}));

vi.mock("@/lib/server/create-project", () => ({ createProjectForOwner: h.create }));
vi.mock("@/lib/server/project-icon", () => ({ importProjectIcon: h.icon }));
vi.mock("@/lib/server/import-csv", () => ({ importCsvIntoProject: h.importCsv }));
vi.mock("@/lib/server/entitlements", () => ({ ensureIssueLimit: h.issueLimit, canUseSmartAssign: h.canAssign }));
vi.mock("@/lib/server/ai-availability", () => ({ hasAi: h.hasAi }));
vi.mock("@/lib/server/app-origin", () => ({ canonicalAppOrigin: () => "https://minddy.test" }));
vi.mock("@/lib/server/git/project-repository", () => ({
  bindRepositoryToProject: h.bind, findAccessibleRepository: h.find,
  linkRepositoryByReference: h.link, listAccessibleRepositories: h.list,
}));
vi.mock("@/lib/server/git/repo-links", () => ({ getProjectLink: h.projectLink, unlinkProject: h.unlink }));
vi.mock("@/lib/server/code-sessions/machine-requests", () => ({ linkFolderOnMachine: h.folder }));

const { FaviconError } = await import("@/lib/server/favicon");
const {
  createProjectForAgent, linkFolderForAgent, linkRepositoryForAgent, listRepositoriesForAgent, unlinkRepositoryForAgent,
} = await import("./project-operations");

const PROJECT = "3f2a9c81-0000-4000-8000-000000000001";
const REPOSITORY = {
  provider: "github", fullName: "acme/site", defaultBranch: "main", connectionId: "connection", externalRepoId: "42",
};
const LINK = { provider: "github", repo_full_name: "acme/site", default_branch: "main" };
const CSV = "Title,Status\nFirst,Todo\nSecond,Done\n";

// The creation limit counts per account: each test has its own.
let account = 0;
let userId = "";
const create = (input: Partial<AgentProjectInput> = {}) =>
  createProjectForAgent({ userId, input: { name: "My website", ...input }, locale: "fr", source: "mcp" });

beforeEach(() => {
  vi.resetAllMocks();
  userId = `owner-${++account}`;
  h.hasAi.mockResolvedValue(true);
  h.canAssign.mockResolvedValue(true);
  h.create.mockImplementation(async ({ input }) => ({
    ok: true, project: { id: PROJECT, name: input.name, key: input.key, smart_assign_enabled: input.smartAssignEnabled },
  }));
  h.find.mockResolvedValue({ ok: true, repository: REPOSITORY });
  h.bind.mockResolvedValue({ ok: true, link: LINK });
  h.importCsv.mockResolvedValue({ ok: true, outcome: { created: 2 }, warnings: [] });
});

describe("createProjectForAgent", () => {
  it("creates the project for the calling account, then links, imports and sets the icon", async () => {
    const result = await create({
      key: " web ", repository: "acme/site", csv: CSV, iconSiteUrl: "https://acme.example",
    });
    expect(result).toEqual({
      ok: true,
      incomplete: [],
      project: {
        id: PROJECT, name: "My website", key: "WEB", url: expect.stringMatching(/^https:\/\/minddy\.test\/projects\//),
        smart_assign_enabled: true, icon: "website",
        repository: { provider: "github", name: "acme/site", default_branch: "main" }, imported_issues: 2,
      },
    });
    expect(h.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ownerId: userId, locale: "fr", source: "mcp" }));
    expect(h.bind).toHaveBeenCalledWith({ projectId: PROJECT, userId, connectionId: "connection", externalRepoId: "42" });
    expect(h.importCsv).toHaveBeenCalledWith({ projectId: PROJECT, actorId: userId, csv: CSV });
  });

  it("makes a key from the name when none is given", async () => {
    const result = await create();
    expect(result.ok && result.project.key).toMatch(/^[A-Z]{2,5}$/);
  });

  // The key names every issue: one that was silently repaired is not the one asked for.
  it.each(["W", "WEBSITE", "W3B", "WÉB", "W B"])("refuses the key %s instead of repairing it", async (key) => {
    expect(await create({ key })).toMatchObject({ ok: false, code: "invalid_project_key" });
    expect(h.create).not.toHaveBeenCalled();
  });

  it("names the key already used", async () => {
    h.create.mockResolvedValue({ ok: false, status: 409, errorKey: "projectKeyTaken" });
    expect(await create({ key: "web", repository: "acme/site" })).toMatchObject({
      ok: false, code: "project_key_taken", message: expect.stringContaining("WEB"), details: { key: "WEB" },
    });
    expect(h.bind).not.toHaveBeenCalled();
  });

  it("creates nothing when the repository or the file is wrong", async () => {
    h.find.mockResolvedValueOnce({ ok: false, reason: "not_connected", provider: "gitlab" });
    expect(await create({ repository: "https://gitlab.com/acme/site" })).toMatchObject({
      ok: false, code: "git_not_connected", message: expect.stringContaining("GitLab"),
      details: { settings_url: "https://minddy.test/settings?tab=git" },
    });
    expect(await create({ csv: "Nothing,Useful\n1,2\n" })).toMatchObject({ ok: false, code: "invalid_csv" });
    h.issueLimit.mockRejectedValueOnce(new PlanLimitError("issue_limit_reached", { limit: 1 }));
    expect(await create({ csv: CSV })).toMatchObject({ ok: false, code: "issue_limit_reached" });
    expect(h.create).not.toHaveBeenCalled();
  });

  it("keeps the project and says what is missing when a later step fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.bind.mockResolvedValue({ ok: false, reason: "forge", message: "secret upstream text" });
    h.icon.mockRejectedValue(new FaviconError("notFound"));
    h.importCsv.mockRejectedValue(new Error("connection reset"));
    const result = await create({ repository: "acme/site", csv: CSV, iconSiteUrl: "https://acme.example" });
    expect(result).toMatchObject({
      ok: true, project: { icon: "generated", repository: null, imported_issues: 0 },
      incomplete: [
        { step: "icon", code: "icon_not_found" }, { step: "repository", code: "git_provider_error" }, { step: "import", code: "failed" },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(/secret upstream text|connection reset/);
  });

  it("turns automatic assignment on only where the account can use it", async () => {
    h.hasAi.mockResolvedValue(false);
    expect(await create()).toMatchObject({ ok: true, project: { smart_assign_enabled: false } });
    expect(await create({ smartAssign: true })).toMatchObject({ ok: false, code: "smart_assign_not_allowed" });
    h.hasAi.mockResolvedValue(true);
    expect(await create({ smartAssign: false })).toMatchObject({ ok: true, project: { smart_assign_enabled: false } });
  });

  it("relays the plan's limit, and stops an agent that loops", async () => {
    h.create.mockRejectedValueOnce(new PlanLimitError("project_limit_reached", { limit: 3 }));
    expect(await create()).toMatchObject({ ok: false, code: "project_limit_reached", message: expect.stringContaining("3") });
    for (let i = 0; i < 19; i++) await create();
    h.create.mockClear();
    expect(await create()).toMatchObject({ ok: false, code: "rate_limited" });
    expect(h.create).not.toHaveBeenCalled();
  });
});

describe("a project's repository", () => {
  it("lists the repositories that match every word, without their internal ids", async () => {
    h.list.mockResolvedValue({
      ok: true, connected: ["github"], unreadable: [],
      repositories: [{ ...REPOSITORY, fullName: "acme/site-api" }, { ...REPOSITORY, fullName: "acme/docs" }, REPOSITORY],
    });
    expect(await listRepositoriesForAgent(userId, "acme SITE")).toEqual({
      ok: true, total: 2, connected: ["github"], settings_url: "https://minddy.test/settings?tab=git",
      repositories: [
        { provider: "github", name: "acme/site", default_branch: "main" },
        { provider: "github", name: "acme/site-api", default_branch: "main" },
      ],
    });
  });

  it("names the repository already linked, for the agent to ask before replacing it", async () => {
    h.link.mockResolvedValue({ ok: false, reason: "already_linked", repository: "acme/old" });
    expect(await linkRepositoryForAgent({ projectId: PROJECT, userId, repository: "acme/site" }))
      .toMatchObject({ ok: false, code: "already_linked", details: { linked_repository: "acme/old" } });
  });

  it("says which repository it unlinked, or that there was none", async () => {
    h.projectLink.mockResolvedValue(LINK);
    h.unlink.mockResolvedValue(true);
    expect(await unlinkRepositoryForAgent(PROJECT)).toMatchObject({ ok: true, repository: { name: "acme/site" } });
    h.projectLink.mockResolvedValue(null);
    expect(await unlinkRepositoryForAgent(PROJECT)).toMatchObject({ ok: false, code: "not_linked" });
  });
});

describe("linkFolderForAgent", () => {
  it("gives the path already linked, and a sentence for every other refusal", async () => {
    const link = () => linkFolderForAgent({ userId, machineId: "laptop", projectId: PROJECT, path: "/code/site" });
    h.folder.mockResolvedValue({ ok: false, reason: "already_linked", path: "/code/old" });
    expect(await link()).toMatchObject({ code: "already_linked", details: { linked_path: "/code/old" } });
    h.folder.mockResolvedValue({ ok: false, reason: "not_found" });
    expect(await link()).toMatchObject({ ok: false, code: "folder_not_found" });
    h.folder.mockResolvedValue({ ok: true, folderName: "site" });
    expect(await link()).toEqual({ ok: true, folderName: "site" });
  });
});
