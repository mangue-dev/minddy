import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1153: the route that turns a sent image or a site's favicon into a page
 * icon. What it must hold: only who may change the page reaches the storage,
 * only a live page of the project takes an icon, a file is refused by its
 * size before its bytes are read, and each helper's error becomes the message
 * the picker shows.
 */

const resolvePageActor = vi.fn();
const pageWriteRefusal = vi.fn();
const maybeSingle = vi.fn();
const pageIconFromFile = vi.fn();
const pageIconFromSite = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/lib/server/page-actor", () => ({
  resolvePageActor: (...args: unknown[]) => resolvePageActor(...args),
}));
vi.mock("@/lib/server/pages", () => ({
  pageWriteRefusal: (...args: unknown[]) => pageWriteRefusal(...args),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ is: () => ({ maybeSingle }) }) }) }),
    }),
  }),
}));
vi.mock("@/lib/server/page-icon-upload", () => ({
  pageIconFromFile: (...args: unknown[]) => pageIconFromFile(...args),
  pageIconFromSite: (...args: unknown[]) => pageIconFromSite(...args),
}));

const { POST } = await import("@/app/api/projects/[id]/pages/[pageId]/icon/route");
const { FaviconError } = await import("@/lib/server/favicon");
const { IconFileError, MAX_ICON_UPLOAD_BYTES } = await import("@/lib/server/project-icon");

const PROJECT = "07b14964-0def-4941-8ddf-686572d6345d";
const PAGE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ICON = `/api/projects/${PROJECT}/pages/files/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb`;
const params = { params: Promise.resolve({ id: PROJECT, pageId: PAGE }) };

function upload(file?: File) {
  const form = new FormData();
  if (file) form.append("file", file);
  return new Request("https://minddy.example/icon", { method: "POST", body: form }) as never;
}

function fromSite(body: unknown) {
  return new Request("https://minddy.example/icon", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  resolvePageActor.mockResolvedValue({ ok: true, actor: { id: "user-1", rateKey: `user:${crypto.randomUUID()}` } });
  pageWriteRefusal.mockResolvedValue(null);
  maybeSingle.mockResolvedValue({ data: { id: PAGE } });
  pageIconFromFile.mockResolvedValue(ICON);
  pageIconFromSite.mockResolvedValue(ICON);
});

describe("POST /api/projects/[id]/pages/[pageId]/icon", () => {
  it("stores a sent image as a file of the page and answers its icon", async () => {
    const response = await POST(upload(new File(["png"], "logo.png", { type: "image/png" })), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ icon: ICON });
    expect(pageIconFromFile).toHaveBeenCalledWith(
      expect.anything(),
      { projectId: PROJECT, pageId: PAGE, createdBy: "user-1" },
      Buffer.from("png"),
    );
  });

  it("imports a site's favicon", async () => {
    const response = await POST(fromSite({ site_url: "example.com" }), params);
    expect(await response.json()).toEqual({ icon: ICON });
    expect(pageIconFromSite).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ pageId: PAGE }), "example.com");
  });

  it("refuses who may not change the page, and a page outside the project", async () => {
    pageWriteRefusal.mockResolvedValueOnce({ errorKey: "projectNotFound", status: 404 });
    expect((await POST(fromSite({ site_url: "example.com" }), params)).status).toBe(404);
    maybeSingle.mockResolvedValueOnce({ data: null });
    expect((await POST(upload(new File(["png"], "logo.png")), params)).status).toBe(404);
    expect(pageIconFromFile).not.toHaveBeenCalled();
    expect(pageIconFromSite).not.toHaveBeenCalled();
  });

  it("refuses a missing or oversized file before reading it", async () => {
    expect((await POST(upload(), params)).status).toBe(400);
    const large = new File([new Uint8Array(MAX_ICON_UPLOAD_BYTES + 1)], "large.png");
    expect((await POST(upload(large), params)).status).toBe(413);
    expect(pageIconFromFile).not.toHaveBeenCalled();
  });

  it("refuses an empty site address", async () => {
    const response = await POST(fromSite({ site_url: "  " }), params);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "iconInvalidUrl" });
  });

  it("explains an unreadable image and a site without an icon", async () => {
    pageIconFromFile.mockRejectedValueOnce(new IconFileError("invalidFile"));
    const invalid = await POST(upload(new File(["x"], "x.png")), params);
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: "iconInvalidFile" });

    pageIconFromSite.mockRejectedValueOnce(new FaviconError("notFound"));
    const missing = await POST(fromSite({ site_url: "example.com" }), params);
    expect(missing.status).toBe(422);
    expect(await missing.json()).toEqual({ error: "iconNotFound" });
  });
});
