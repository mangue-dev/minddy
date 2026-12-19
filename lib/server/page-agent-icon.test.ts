import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The icon an agent gives a page (Numo and the MCP share these writers): an
 * emoji or a catalog drawing is stored as sent, an unknown drawing is refused
 * with the names, a site's address becomes its favicon once the page exists,
 * and an image of the project becomes a file of the page.
 */
const h = vi.hoisted(() => ({
  createPage: vi.fn(),
  updatePage: vi.fn(),
  getPage: vi.fn(),
  fromSite: vi.fn(),
  fromWebp: vi.fn(),
  resolveImage: vi.fn(),
  readImage: vi.fn(),
  compress: vi.fn(),
  access: vi.fn(),
}));
vi.mock("@/lib/server/pages", () => ({
  createPage: h.createPage, updatePage: h.updatePage, getPage: h.getPage, listPages: vi.fn(),
}));
vi.mock("@/lib/server/pages-projection", () => ({ pageBodyToMarkdownServer: async () => "" }));
vi.mock("@/lib/server/page-icon-upload", () => ({ pageIconFromSite: h.fromSite, pageIconFromWebp: h.fromWebp }));
vi.mock("@/lib/server/document-images", async (original) => ({
  ...await original<typeof import("@/lib/server/document-images")>(),
  resolveDocumentImage: h.resolveImage,
  readDocumentImage: h.readImage,
}));
vi.mock("@/lib/server/project-icon", () => ({ compressIconFile: h.compress }));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: h.access, accessibleProjectIds: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));

const { createPageForAgent, updatePageForAgent } = await import("./page-tools");

const page = (icon: string | null = null) => ({
  id: "page", project_id: "project", parent_id: null, title: "Notes", icon, content: null, version: 1,
  updated_at: "2026-12-19T00:00:00.000Z", updated_kind: "agent", database_schema: null, database_revision: 0,
});
const FAVICON = "/api/projects/project/pages/files/file";
const PROJECT = "00000000-0000-4000-8000-000000000001";
const UPLOAD = `/api/attachments/file?path=projects/${PROJECT}/inline/photo.png`;
const STORED_ICON = `/api/projects/${PROJECT}/pages/files/icon`;
const WEBP = Buffer.from("webp");

beforeEach(() => {
  vi.clearAllMocks();
  h.createPage.mockImplementation(async ({ input }: { input: { icon?: string } }) => ({ ok: true, page: page(input.icon ?? null) }));
  h.updatePage.mockImplementation(async ({ input }: { input: { icon?: string } }) => ({ ok: true, page: page(input.icon ?? null) }));
  h.getPage.mockResolvedValue({ ok: true, page: page() });
  h.fromSite.mockResolvedValue(FAVICON);
  h.access.mockResolvedValue({ canWrite: true });
  h.fromWebp.mockResolvedValue(STORED_ICON);
  h.resolveImage.mockResolvedValue({
    ok: true, image: { kind: "stored", src: UPLOAD, projectId: PROJECT, fileName: "photo.png", storagePath: "path", mimeType: null },
  });
  h.readImage.mockResolvedValue({ data: Buffer.from("png"), mimeType: "image/png" });
  h.compress.mockResolvedValue(WEBP);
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

  it("copies an uploaded image into a file of the new page and makes it the icon", async () => {
    const result = await createPageForAgent({ projectId: PROJECT, actorId: "me", title: "Notes", icon: UPLOAD });
    expect(h.resolveImage).toHaveBeenCalledWith({}, UPLOAD, { userId: "me", projectId: PROJECT });
    expect(h.createPage.mock.calls[0][0].input.icon).toBeUndefined();
    expect(h.fromWebp).toHaveBeenCalledWith({}, { projectId: PROJECT, pageId: "page", createdBy: "me" }, WEBP);
    expect(h.updatePage).toHaveBeenCalledWith(expect.objectContaining({ input: { icon: STORED_ICON } }));
    expect(result).toMatchObject({ ok: true, data: { icon: STORED_ICON } });
  });

  it("cites a file of a page of the same project as it is", async () => {
    const icon = `/api/projects/${PROJECT}/pages/files/other`;
    await createPageForAgent({ projectId: PROJECT, actorId: "me", title: "Notes", icon });
    expect(h.createPage.mock.calls[0][0].input.icon).toBe(icon);
    expect(h.resolveImage).not.toHaveBeenCalled();
    expect(h.fromWebp).not.toHaveBeenCalled();
  });

  it("refuses an image of another project, or a file that is not an image, and writes nothing", async () => {
    h.resolveImage.mockResolvedValueOnce({ ok: false, reason: "forbidden" });
    expect(await createPageForAgent({ projectId: PROJECT, actorId: "me", title: "Notes", icon: UPLOAD }))
      .toMatchObject({ ok: false, code: "invalid_params" });
    h.readImage.mockResolvedValueOnce({ data: Buffer.from("%PDF"), mimeType: "application/pdf" });
    expect(await createPageForAgent({ projectId: PROJECT, actorId: "me", title: "Notes", icon: UPLOAD }))
      .toMatchObject({ ok: false, code: "invalid_params" });
    expect(h.createPage).not.toHaveBeenCalled();
  });

  it("sets an existing page's icon from an image read in the page's project, and not for a reader", async () => {
    h.getPage.mockResolvedValue({ ok: true, page: { ...page(), project_id: PROJECT } });
    const result = await updatePageForAgent({ pageId: "page", actorId: "me", icon: UPLOAD });
    expect(h.resolveImage).toHaveBeenCalledWith({}, UPLOAD, { userId: "me", projectId: PROJECT });
    expect(h.updatePage).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ok: true, data: { icon: STORED_ICON } });

    h.access.mockResolvedValue({ canWrite: false });
    h.fromWebp.mockClear();
    expect(await updatePageForAgent({ pageId: "page", actorId: "me", icon: UPLOAD }))
      .toMatchObject({ ok: false, code: "forbidden" });
    expect(h.fromWebp).not.toHaveBeenCalled();
  });

  it("keeps the page and says so when the icon file cannot be stored", async () => {
    h.fromWebp.mockRejectedValue(new Error("storage"));
    const result = await createPageForAgent({ projectId: PROJECT, actorId: "me", title: "Notes", icon: UPLOAD });
    expect(result.ok && result.data.note).toContain("keeps its icon");
    expect(h.updatePage).not.toHaveBeenCalled();
  });
});
