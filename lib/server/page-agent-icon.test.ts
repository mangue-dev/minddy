import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The icon an agent gives a page (Numo and the MCP share these writers): an
 * emoji or a catalog drawing is stored as sent, an unknown drawing is refused
 * with the names, and a site's address becomes its favicon once the page exists.
 */
const h = vi.hoisted(() => ({
  createPage: vi.fn(),
  updatePage: vi.fn(),
  getPage: vi.fn(),
  fromSite: vi.fn(),
  access: vi.fn(),
}));
vi.mock("@/lib/server/pages", () => ({
  createPage: h.createPage, updatePage: h.updatePage, getPage: h.getPage, listPages: vi.fn(),
}));
vi.mock("@/lib/server/pages-projection", () => ({ pageBodyToMarkdownServer: async () => "" }));
vi.mock("@/lib/server/page-icon-upload", () => ({ pageIconFromSite: h.fromSite }));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: h.access, accessibleProjectIds: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));

const { createPageForAgent, updatePageForAgent } = await import("./page-tools");

const page = (icon: string | null = null) => ({
  id: "page", project_id: "project", parent_id: null, title: "Notes", icon, content: null, version: 1,
  updated_at: "2026-12-19T00:00:00.000Z", updated_kind: "agent", database_schema: null, database_revision: 0,
});
const FAVICON = "/api/projects/project/pages/files/file";

beforeEach(() => {
  vi.clearAllMocks();
  h.createPage.mockImplementation(async ({ input }: { input: { icon?: string } }) => ({ ok: true, page: page(input.icon ?? null) }));
  h.updatePage.mockImplementation(async ({ input }: { input: { icon?: string } }) => ({ ok: true, page: page(input.icon ?? null) }));
  h.getPage.mockResolvedValue({ ok: true, page: page() });
  h.fromSite.mockResolvedValue(FAVICON);
  h.access.mockResolvedValue({ canWrite: true });
});

const create = (icon: string) => createPageForAgent({ projectId: "project", actorId: "me", title: "Notes", icon });

describe("page icons written by an agent", () => {
  it("stores an emoji and a catalog drawing, the Hugeicons export name included", async () => {
    await create("📘");
    expect(h.createPage.mock.calls[0][0].input.icon).toBe("📘");
    await create("hugeicons:Rocket01Icon");
    expect(h.createPage.mock.calls[1][0].input.icon).toBe("hugeicons:Rocket01");
  });

  it("refuses an unknown drawing with the catalog's names, and writes nothing", async () => {
    const result = await create("hugeicons:Spaceship");
    expect(result).toMatchObject({ ok: false, code: "invalid_params" });
    expect(!result.ok && result.message).toContain("Rocket01");
    expect(h.createPage).not.toHaveBeenCalled();
  });

  it("turns a site's address into its favicon once the page exists", async () => {
    const result = await create("https://example.com");
    expect(h.createPage.mock.calls[0][0].input.icon).toBeUndefined();
    expect(h.fromSite).toHaveBeenCalledWith({}, { projectId: "project", pageId: "page", createdBy: "me" }, "https://example.com");
    expect(h.updatePage).toHaveBeenCalledWith(expect.objectContaining({ pageId: "page", input: { icon: FAVICON } }));
    expect(result).toMatchObject({ ok: true, data: { icon: FAVICON } });
  });

  it("keeps the page and says so when the site has no favicon", async () => {
    h.fromSite.mockRejectedValue(new Error("notFound"));
    const result = await create("https://example.com");
    expect(result.ok && result.data.note).toContain("https://example.com");
    expect(h.updatePage).not.toHaveBeenCalled();
  });

  it("changes only the icon of an existing page to a site's favicon, and not for a reader", async () => {
    const result = await updatePageForAgent({ pageId: "page", actorId: "me", icon: "https://example.com" });
    expect(result).toMatchObject({ ok: true, data: { icon: FAVICON } });
    expect(h.updatePage).toHaveBeenCalledTimes(1);

    h.access.mockResolvedValue({ canWrite: false });
    h.fromSite.mockClear();
    expect(await updatePageForAgent({ pageId: "page", actorId: "me", icon: "https://example.com" }))
      .toMatchObject({ ok: false, code: "forbidden" });
    expect(h.fromSite).not.toHaveBeenCalled();
  });
});
