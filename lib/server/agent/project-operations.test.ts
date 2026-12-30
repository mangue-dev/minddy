import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanLimitError } from "@/lib/server/plan-limit-error";
import { SITE_URL } from "@/lib/site";
import type { AgentProjectInput } from "./project-operations";

const h = vi.hoisted(() => ({
  create: vi.fn(), icon: vi.fn(), importCsv: vi.fn(), issueLimit: vi.fn(), hasAi: vi.fn(), canAssign: vi.fn(),
  bind: vi.fn(), find: vi.fn(), link: vi.fn(), list: vi.fn(), unlink: vi.fn(), projectLinks: vi.fn(), folder: vi.fn(),
  clearIcon: vi.fn(), storeIcon: vi.fn(), compress: vi.fn(), access: vi.fn(), download: vi.fn(),
}));

vi.mock("@/lib/server/create-project", () => ({ createProjectForOwner: h.create }));
vi.mock("@/lib/server/project-icon", () => ({
  importProjectIcon: h.icon, clearProjectIcon: h.clearIcon, storeProjectIcon: h.storeIcon, compressIconFile: h.compress,
}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: h.access }));
vi.mock("@/lib/server/attachments", () => ({
  downloadAttachment: h.download, resolveAttachmentObjectPath: vi.fn(), signedAttachmentUrl: vi.fn(),
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/import-csv", () => ({ importCsvIntoProject: h.importCsv }));
vi.mock("@/lib/server/entitlements", () => ({ ensureIssueLimit: h.issueLimit, canUseSmartAssign: h.canAssign }));
vi.mock("@/lib/server/ai-availability", () => ({ hasAi: h.hasAi }));
vi.mock("@/lib/server/app-origin", () => ({ canonicalAppOrigin: () => "https://minddy.test" }));
vi.mock("@/lib/server/git/project-repository", () => ({
  bindRepositoryToProject: h.bind, findAccessibleRepository: h.find,
  linkRepositoryByReference: h.link, listAccessibleRepositories: h.list,
}));
vi.mock("@/lib/server/git/repo-links", () => ({ getProjectLinks: h.projectLinks, unlinkRepository: h.unlink }));
vi.mock("@/lib/server/code-sessions/machine-requests", () => ({ linkFolderOnMachine: h.folder }));

const { FaviconError } = await import("@/lib/server/favicon");
const {
  createProjectForAgent, linkFolderForAgent, linkRepositoryForAgent, listRepositoriesForAgent, setProjectIconForAgent,
  unlinkRepositoryForAgent,
} = await import("./project-operations");

const PROJECT = "3f2a9c81-0000-4000-8000-000000000001";
const REPOSITORY = {
  provider: "github", fullName: "acme/site", defaultBranch: "main", connectionId: "connection", externalRepoId: "42",
};
const LINK = { id: "link-site", provider: "github", repo_full_name: "acme/site", default_branch: "main" };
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

  const MOBILE = { id: "link-mobile", provider: "github", repo_full_name: "acme/mobile", default_branch: "main" };
  const TWIN = { ...MOBILE, id: "link-twin", provider: "gitlab" };

  it("lists every repository of the project once one more is linked (MIN-1337)", async () => {
    h.link.mockResolvedValue({ ok: true, link: MOBILE });
    h.projectLinks.mockResolvedValue([LINK, MOBILE]);
    expect(await linkRepositoryForAgent({ projectId: PROJECT, userId, repository: "acme/mobile" })).toMatchObject({
      ok: true, repository: { name: "acme/mobile" }, repositories: [{ name: "acme/site" }, { name: "acme/mobile" }],
    });
  });

  it("says which repository it unlinked, or that there was none", async () => {
    h.projectLinks.mockResolvedValue([LINK]);
    h.unlink.mockResolvedValue(true);
    expect(await unlinkRepositoryForAgent(PROJECT)).toMatchObject({ ok: true, repository: { name: "acme/site" }, repositories: [] });
    h.projectLinks.mockResolvedValue([]);
    expect(await unlinkRepositoryForAgent(PROJECT)).toMatchObject({ ok: false, code: "not_linked" });
  });

  it("never picks the repository to unlink among several (MIN-1337)", async () => {
    h.projectLinks.mockResolvedValue([LINK, MOBILE, TWIN]);
    h.unlink.mockResolvedValue(true);
    expect(await unlinkRepositoryForAgent(PROJECT)).toMatchObject({
      ok: false, code: "repository_required",
      details: { linked_repositories: [{ name: "acme/site" }, { name: "acme/mobile" }, { name: "acme/mobile", provider: "gitlab" }] },
    });
    expect(await unlinkRepositoryForAgent(PROJECT, "acme/other")).toMatchObject({ ok: false, code: "not_linked" });
    expect(await unlinkRepositoryForAgent(PROJECT, "acme/mobile")).toMatchObject({ ok: false, code: "ambiguous_repository" });
    expect(h.unlink).not.toHaveBeenCalled();
    expect(await unlinkRepositoryForAgent(PROJECT, "https://gitlab.com/Acme/Mobile")).toMatchObject({
      ok: true, repository: { provider: "gitlab" }, repositories: [{ name: "acme/site" }, { name: "acme/mobile" }],
    });
    expect(h.unlink).toHaveBeenCalledExactlyOnceWith(PROJECT, "link-twin");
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

describe("setProjectIconForAgent", () => {
  const OTHER = "3f2a9c81-0000-4000-8000-000000000002";
  const upload = (folder = `projects/${PROJECT}`) => `/api/attachments/file?path=${folder}/inline/logo.png`;
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const WEBP = Buffer.from("webp");
  const set = (icon: string | null) => setProjectIconForAgent({ projectId: PROJECT, userId, icon });
  const expectIconKept = () => {
    for (const write of [h.storeIcon, h.clearIcon, h.icon]) expect(write).not.toHaveBeenCalled();
  };

  beforeEach(() => {
    h.access.mockResolvedValue({ canWrite: true });
    h.download.mockResolvedValue(PNG);
    h.compress.mockResolvedValue(WEBP);
  });

  it("stores the reduced copy of an image sent to the project, or by the user themselves", async () => {
    expect(await set(upload())).toEqual({ ok: true, icon: "image" });
    expect(h.compress).toHaveBeenCalledWith(PNG);
    expect(h.storeIcon).toHaveBeenCalledExactlyOnceWith(PROJECT, WEBP, "image/webp", "webp");
    expect(await set(`${SITE_URL}${upload(`chat/${userId}`)}`)).toEqual({ ok: true, icon: "image" });
  });

  it("takes a website's icon, and goes back to the generated one with null", async () => {
    expect(await set(" https://acme.example ")).toEqual({ ok: true, icon: "website" });
    expect(h.icon).toHaveBeenCalledExactlyOnceWith(PROJECT, "https://acme.example");
    expect(await set(null)).toEqual({ ok: true, icon: "generated" });
    expect(h.clearIcon).toHaveBeenCalledExactlyOnceWith(PROJECT);
    expect(h.storeIcon).not.toHaveBeenCalled();
  });

  it("refuses an image of another project or of another account, even one the user can read", async () => {
    expect(await set(upload(`projects/${OTHER}`))).toMatchObject({ ok: false, code: "image_not_found" });
    expect(await set(upload("chat/someone-else"))).toMatchObject({ ok: false, code: "image_not_found" });
    expect(h.download).not.toHaveBeenCalled();
    expectIconKept();
  });

  it("refuses a file that is not a readable image", async () => {
    h.download.mockResolvedValueOnce(Buffer.from("%PDF-1.7 not an image"));
    expect(await set(upload())).toMatchObject({ ok: false, code: "invalid_image" });
    h.compress.mockRejectedValueOnce(new Error("invalidFile"));
    expect(await set(upload())).toMatchObject({ ok: false, code: "invalid_image" });
    expectIconKept();
  });

  it.each(["🚀", "hugeicons:Rocket01", "http://acme.example", "/projects/web", "/Users/me/icon.png"])(
    "refuses %s, which is neither a stored image nor an https address", async (icon) => {
      expect(await set(icon)).toMatchObject({ ok: false, code: "invalid_icon" });
      expectIconKept();
    });

  it("keeps the current icon when the website has none", async () => {
    h.icon.mockRejectedValue(new FaviconError("notFound"));
    expect(await set("https://acme.example")).toMatchObject({ ok: false, code: "icon_not_found", message: expect.stringContaining("keeps") });
    expect(h.clearIcon).not.toHaveBeenCalled();
  });

  it("limits images and websites like the settings do", async () => {
    for (let index = 0; index < 20; index++) expect((await set(upload())).ok).toBe(true);
    expect(await set(upload())).toMatchObject({ ok: false, code: "rate_limited" });
    for (let index = 0; index < 10; index++) expect((await set("https://acme.example")).ok).toBe(true);
    expect(await set("https://acme.example")).toMatchObject({ ok: false, code: "rate_limited" });
  });
});
