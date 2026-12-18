// An agent sends a file from its shell instead of retyping it (MIN-1209).
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  parts: new Map<string, Buffer>(),
  removed: [] as string[],
  // Removed from the listing, still served by a download (a cached copy).
  gone: new Set<string>(),
}));
const KEY = Buffer.alloc(32, 7);
vi.mock("@/lib/server/encryption/registry", () => ({
  getContentKeys: () => ({
    current: async () => ({ version: 3, bytes: Buffer.from(KEY) }),
    byVersion: async (_scope: unknown, version: number) =>
      version === 3 ? { version: 3, bytes: Buffer.from(KEY) } : null,
  }),
}));
vi.mock("@/lib/server/attachments", () => ({
  downloadAttachment: async (_service: unknown, path: string) => h.parts.get(path) ?? null,
  removeStorageObjects: async (_service: unknown, paths: string[]) => { h.removed.push(...paths); },
  uploadPrivateAttachmentObject: async () => {},
}));
vi.mock("@/lib/server/project-storage", () => ({
  listStoragePrefix: async (_service: unknown, _bucket: string, prefix: string) =>
    [...h.parts.keys()].filter((path) => path.startsWith(`${prefix}/`) && !h.gone.has(path)),
}));
vi.mock("@/lib/site", () => ({ SITE_URL: "https://minddy.example" }));

const { createAgentUpload, discardAgentUpload, readAgentUpload, verifyAgentUpload } =
  await import("./agent-uploads");
const { UPLOAD_PART_BYTES } = await import("@/lib/attachment-upload-limits");

const USER = "55555555-5555-4555-8555-555555555555";
const service = {} as never;

function part(uploadId: string, index: number, bytes: Buffer) {
  h.parts.set(`chat/${USER}/uploads/${uploadId}/${index}`, bytes);
}

beforeEach(() => {
  h.parts.clear();
  h.removed = [];
  h.gone.clear();
});

describe("an upload address", () => {
  it("is accepted as issued, for its user and upload", async () => {
    const upload = await createAgentUpload(USER);
    const url = new URL(upload.url);
    expect(url.origin).toBe("https://minddy.example");
    expect(url.pathname).toBe("/api/uploads/agent");
    expect(upload.part_bytes).toBe(UPLOAD_PART_BYTES);
    expect(await verifyAgentUpload(url.searchParams)).toEqual({ userId: USER, uploadId: upload.upload_id });
  });

  it("is refused once any signed field changes", async () => {
    const { url } = await createAgentUpload(USER);
    for (const [name, value] of [
      ["user", "66666666-6666-4666-8666-666666666666"],
      ["upload", "77777777-7777-4777-8777-777777777777"],
      ["expires", String(Math.floor(Date.now() / 1000) + 86_400)],
      ["version", "2"],
    ]) {
      const params = new URL(url).searchParams;
      params.set(name, value);
      expect(await verifyAgentUpload(params), name).toBeNull();
    }
  });

  it("is refused after its deadline", async () => {
    vi.useFakeTimers();
    try {
      const { url } = await createAgentUpload(USER);
      vi.advanceTimersByTime(16 * 60 * 1000);
      expect(await verifyAgentUpload(new URL(url).searchParams)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("reading an upload back", () => {
  const ID = "88888888-8888-4888-8888-888888888888";

  it("reassembles the parts in order", async () => {
    part(ID, 0, Buffer.alloc(UPLOAD_PART_BYTES, 1));
    part(ID, 1, Buffer.from([2, 2, 2]));
    const read = await readAgentUpload(service, USER, ID, 20 * 1024 * 1024);
    expect(read.ok).toBe(true);
    if (read.ok) {
      expect(read.data.byteLength).toBe(UPLOAD_PART_BYTES + 3);
      expect(read.data.at(-1)).toBe(2);
    }
  });

  it("says when nothing arrived", async () => {
    expect(await readAgentUpload(service, USER, ID, 1024)).toMatchObject({ ok: false, code: "not_found" });
  });

  it("refuses a file with a lost or short middle part", async () => {
    part(ID, 0, Buffer.alloc(UPLOAD_PART_BYTES));
    part(ID, 2, Buffer.from([1]));
    expect(await readAgentUpload(service, USER, ID, 20 * 1024 * 1024))
      .toMatchObject({ ok: false, code: "invalid", message: expect.stringContaining("Part 1") });

    h.parts.clear();
    part(ID, 0, Buffer.from([1, 2, 3]));
    part(ID, 1, Buffer.from([4]));
    expect(await readAgentUpload(service, USER, ID, 20 * 1024 * 1024))
      .toMatchObject({ ok: false, code: "invalid", message: expect.stringContaining("Part 0") });
  });

  it("refuses a file over the cap", async () => {
    part(ID, 0, Buffer.alloc(10));
    expect(await readAgentUpload(service, USER, ID, 5)).toMatchObject({ ok: false, code: "invalid" });
  });

  it("only reads the caller's own staging prefix", async () => {
    part(ID, 0, Buffer.from([1]));
    const other = "99999999-9999-4999-8999-999999999999";
    expect(await readAgentUpload(service, other, ID, 1024)).toMatchObject({ ok: false, code: "not_found" });
  });

  it("never reads a part the listing no longer holds", async () => {
    part(ID, 0, Buffer.from([1, 2, 3]));
    h.gone.add(`chat/${USER}/uploads/${ID}/0`);
    expect(await readAgentUpload(service, USER, ID, 1024)).toMatchObject({ ok: false, code: "not_found" });
  });

  it("discards every part it may hold", async () => {
    await discardAgentUpload(service, USER, ID);
    expect(h.removed).toContain(`chat/${USER}/uploads/${ID}/0`);
  });
});
