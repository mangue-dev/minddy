import { beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

const createPageFile = vi.fn();
const resolveFavicon = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/page-files", () => ({
  createPageFile: (...args: unknown[]) => createPageFile(...args),
}));
vi.mock("@/lib/server/favicon", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/favicon")>()),
  resolveFavicon: (...args: unknown[]) => resolveFavicon(...args),
}));

const { pageIconFromFile, pageIconFromSite } = await import("@/lib/server/page-icon-upload");

const PROJECT = "07b14964-0def-4941-8ddf-686572d6345d";
const target = { projectId: PROJECT, pageId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", createdBy: "user-1" };
const service = {} as never;
const png = () => sharp({
  create: { width: 600, height: 400, channels: 4, background: { r: 20, g: 120, b: 200, alpha: 1 } },
}).png().toBuffer();

beforeEach(() => {
  vi.clearAllMocks();
  createPageFile.mockResolvedValue({ id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" });
});

describe("page icon upload (MIN-1153)", () => {
  it("stores a sent image as a 256 px WebP file of the page", async () => {
    const icon = await pageIconFromFile(service, target, await png());
    expect(icon).toBe(`/api/projects/${PROJECT}/pages/files/cccccccc-cccc-4ccc-8ccc-cccccccccccc`);
    const stored = createPageFile.mock.calls[0][1];
    expect(stored).toMatchObject({ ...target, fileName: "icon.webp", mimeType: "image/webp" });
    expect(await sharp(stored.data).metadata()).toMatchObject({ format: "webp", width: 256, height: 256 });
  });

  it("keeps a favicon the image reader cannot decode as it came", async () => {
    const ico = Buffer.from([0, 0, 1, 0, 1, 0, 16, 16]);
    resolveFavicon.mockResolvedValue({ url: "https://example.com/favicon.ico", contentType: "image/x-icon", bytes: ico });
    await pageIconFromSite(service, target, "example.com");
    expect(createPageFile.mock.calls[0][1]).toMatchObject({ fileName: "icon.ico", mimeType: "image/x-icon", data: ico });
  });

  it("reduces a favicon it can decode", async () => {
    resolveFavicon.mockResolvedValue({ url: "https://example.com/icon.png", contentType: "image/png", bytes: await png() });
    await pageIconFromSite(service, target, "example.com");
    expect(createPageFile.mock.calls[0][1]).toMatchObject({ fileName: "icon.webp", mimeType: "image/webp" });
  });
});
