import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import {
  MAX_ATTACHMENT_REQUEST_BYTES,
  MAX_ATTACHMENT_UPLOAD_BYTES,
  MAX_FORGE_ATTACHMENT_UPLOAD_BYTES,
  MAX_SINGLE_REQUEST_UPLOAD_BYTES,
  MAX_UPLOAD_PARTS,
  UPLOAD_PART_BYTES,
  uploadPartCount,
} from "@/lib/attachment-upload-limits";

const getAuthedUser = vi.fn();
const getProjectAccess = vi.fn();
const projectStorageAllowed = vi.fn();
/** The bucket, in memory: path → clear bytes. */
const objects = new Map<string, Uint8Array>();
const uploadPrivateAttachmentObject = vi.fn(
  async (_service: unknown, path: string, bytes: Uint8Array) => {
    objects.set(path, new Uint8Array(bytes));
  });
const downloadAttachment = vi.fn(async (_service: unknown, path: string) => {
  const bytes = objects.get(path);
  return bytes ? Buffer.from(bytes) : null;
});
const removeStorageObjects = vi.fn(async (_service: unknown, paths: string[]) => {
  for (const path of paths) objects.delete(path);
});
const rpc = vi.fn();
const service = { rpc };
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/api-auth", () => ({ getAuthedUser }));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess }));
vi.mock("@/lib/server/storage-quota", () => ({ projectStorageAllowed }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => service }));
vi.mock("@/lib/server/attachments", async (importOriginal) => ({
  ...await importOriginal<typeof import("./attachments")>(),
  uploadPrivateAttachmentObject,
  downloadAttachment,
  removeStorageObjects,
}));

const { POST } = await import("@/app/api/attachments/upload/route");
const { POST: POST_PART } = await import("@/app/api/uploads/parts/route");
const { parseResourcesInput } = await import("./attachments");
const { prAttachmentResponse } = await import("./agent/pr-attachments");
const user = "22222222-2222-4222-8222-222222222222";
const other = "33333333-3333-4333-8333-333333333333";
const project = "11111111-1111-4111-8111-111111111111";
const prefix = `projects/${project}`;
const uploadId = "44444444-4444-4444-8444-444444444444";

function request(size: number) {
  const form = new FormData();
  form.set("prefix", prefix);
  form.set("file", new File([new Uint8Array(size)], `${"é".repeat(196)}.pdf`,
    { type: "application/pdf" }));
  return new Request("https://minddy.test/api/attachments/upload",
    { method: "POST", body: form }) as NextRequest;
}

function partRequest(index: number, bytes: Uint8Array<ArrayBuffer>, id = uploadId) {
  const form = new FormData();
  form.set("upload_id", id);
  form.set("index", String(index));
  form.set("part", new File([bytes], "part"));
  return new Request("https://minddy.test/api/uploads/parts",
    { method: "POST", body: form }) as NextRequest;
}

function stagedRequest(size: number, parts = uploadPartCount(size)) {
  const form = new FormData();
  form.set("prefix", prefix);
  form.set("staged", JSON.stringify({ upload_id: uploadId, parts, size,
    file_name: "film.mp4", mime_type: "video/mp4" }));
  return new Request("https://minddy.test/api/attachments/upload",
    { method: "POST", body: form }) as NextRequest;
}

/** Send `size` bytes in parts, each byte numbered by its part. */
async function stage(size: number) {
  for (let index = 0; index < uploadPartCount(size); index++) {
    const length = Math.min(UPLOAD_PART_BYTES, size - index * UPLOAD_PART_BYTES);
    const response = await POST_PART(partRequest(index, new Uint8Array(length).fill(index + 1)));
    expect(response.status).toBe(200);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  objects.clear();
  getAuthedUser.mockResolvedValue({ ok: true, user: { id: user } });
  getProjectAccess.mockResolvedValue({ role: "member", canWrite: true, canComment: true });
  projectStorageAllowed.mockResolvedValue(true);
  rpc.mockResolvedValue({ data: true, error: null });
});

describe("attachment ingress limit", () => {
  it("fits the largest single-request file and multipart metadata below the hosting limit", async () => {
    const upload = request(MAX_SINGLE_REQUEST_UPLOAD_BYTES);
    expect((await upload.clone().arrayBuffer()).byteLength)
      .toBeLessThan(MAX_ATTACHMENT_REQUEST_BYTES);
    const response = await POST(upload);
    expect(response.status).toBe(200);
    expect((await response.json()).size_bytes).toBe(MAX_SINGLE_REQUEST_UPLOAD_BYTES);
    expect(uploadPrivateAttachmentObject).toHaveBeenCalledOnce();
  });

  it("fits a full part and its fields below the hosting limit", async () => {
    const part = partRequest(0, new Uint8Array(UPLOAD_PART_BYTES));
    expect((await part.clone().arrayBuffer()).byteLength)
      .toBeLessThan(MAX_ATTACHMENT_REQUEST_BYTES);
  });

  it("rejects an oversized private file before quota or storage work", async () => {
    expect((await POST(request(MAX_ATTACHMENT_UPLOAD_BYTES + 1))).status).toBe(400);
    expect(projectStorageAllowed).not.toHaveBeenCalled();
    expect(uploadPrivateAttachmentObject).not.toHaveBeenCalled();
  });

  it("rejects an oversized forge file before reading its bytes", async () => {
    const file = new File([new Uint8Array(MAX_FORGE_ATTACHMENT_UPLOAD_BYTES + 1)], "large.pdf");
    const read = vi.spyOn(file, "arrayBuffer");
    const scope = { actor: async () => ({ kind: "actor", capability: "read" }) };
    const response = await prAttachmentResponse(scope as never, file);
    expect(response.status).toBe(413);
    expect(read).not.toHaveBeenCalled();
  });

  it("still accepts descriptors for previously stored 20 MiB attachments", () => {
    expect(parseResourcesInput([{
      storage_path: `${prefix}/historical/file.pdf`, file_name: "file.pdf",
      mime_type: "application/pdf", size_bytes: 20 * 1024 * 1024,
    }], `${prefix}/`)).toHaveLength(1);
  });
});

describe("staged uploads", () => {
  it("assembles a 20 MB file from its parts, then removes the parts", async () => {
    await stage(MAX_ATTACHMENT_UPLOAD_BYTES);
    expect([...objects.keys()].every((path) =>
      path.startsWith(`chat/${user}/uploads/${uploadId}/`))).toBe(true);

    const response = await POST(stagedRequest(MAX_ATTACHMENT_UPLOAD_BYTES));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.size_bytes).toBe(MAX_ATTACHMENT_UPLOAD_BYTES);
    expect(body.file_name).toBe("film.mp4");
    expect(body.storage_path.startsWith(`${prefix}/`)).toBe(true);
    const stored = objects.get(body.storage_path)!;
    expect(stored.byteLength).toBe(MAX_ATTACHMENT_UPLOAD_BYTES);
    expect(stored[0]).toBe(1);
    expect(stored[UPLOAD_PART_BYTES]).toBe(2);
    expect(stored.at(-1)).toBe(uploadPartCount(MAX_ATTACHMENT_UPLOAD_BYTES));
    // Only the assembled file is left.
    expect([...objects.keys()]).toEqual([body.storage_path]);
  });

  it("refuses an upload with a missing part", async () => {
    const size = UPLOAD_PART_BYTES * 2 + 10;
    await stage(size);
    objects.delete(`chat/${user}/uploads/${uploadId}/1`);
    expect((await POST(stagedRequest(size))).status).toBe(400);
  });

  it("refuses a declared size its parts do not match", async () => {
    const size = UPLOAD_PART_BYTES + 10;
    await stage(size);
    expect((await POST(stagedRequest(size + 1))).status).toBe(400);
    expect((await POST(stagedRequest(size, 3))).status).toBe(400);
  });

  it("does not let another user finalize someone else's parts", async () => {
    const size = UPLOAD_PART_BYTES + 10;
    await stage(size);
    getAuthedUser.mockResolvedValue({ ok: true, user: { id: other } });
    expect((await POST(stagedRequest(size))).status).toBe(400);
    expect(objects.size).toBe(uploadPartCount(size));
  });

  it("checks the target quota on the declared size before reading parts", async () => {
    projectStorageAllowed.mockResolvedValue(false);
    expect((await POST(stagedRequest(MAX_ATTACHMENT_UPLOAD_BYTES))).status).toBe(507);
    expect(downloadAttachment).not.toHaveBeenCalled();
  });

  // MIN-1106: refused parts used to stay on the uploader's quota.
  it("drops the parts of a staged upload the target refuses", async () => {
    const size = UPLOAD_PART_BYTES + 10;
    await stage(size);
    projectStorageAllowed.mockResolvedValue(false);
    expect((await POST(stagedRequest(size))).status).toBe(507);
    expect(objects.size).toBe(0);
  });

  // MIN-1106: an uppercase project id passed every check, then threw a 500.
  it("accepts an uppercase project id in the prefix", async () => {
    const form = new FormData();
    form.set("prefix", `projects/${project.toUpperCase()}`);
    form.set("file", new File([new Uint8Array(10)], "a.pdf", { type: "application/pdf" }));
    const response = await POST(new Request("https://minddy.test/api/attachments/upload",
      { method: "POST", body: form }) as NextRequest);
    expect(response.status).toBe(200);
    expect((await response.json()).storage_path).toMatch(new RegExp(`^projects/${project}/`));
  });

  it("refuses a staged file over the limit", async () => {
    expect((await POST(stagedRequest(MAX_ATTACHMENT_UPLOAD_BYTES + 1))).status).toBe(400);
  });

  it("bounds the part index, the part size and the upload id", async () => {
    const byte = new Uint8Array(1);
    expect((await POST_PART(partRequest(MAX_UPLOAD_PARTS, byte))).status).toBe(400);
    expect((await POST_PART(partRequest(-1, byte))).status).toBe(400);
    expect((await POST_PART(partRequest(0, byte, "../other"))).status).toBe(400);
    expect((await POST_PART(partRequest(0, new Uint8Array(UPLOAD_PART_BYTES + 1)))).status)
      .toBe(400);
    expect(uploadPrivateAttachmentObject).not.toHaveBeenCalled();
  });

  it("refuses a part when the uploader's storage is full", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect((await POST_PART(partRequest(0, new Uint8Array(1)))).status).toBe(507);
    expect(uploadPrivateAttachmentObject).not.toHaveBeenCalled();
  });
});

describe("attachment upload rate", () => {
  // MIN-1106: each call may reassemble and store 20 MB.
  it("refuses a burst from one user", async () => {
    getAuthedUser.mockResolvedValue({ ok: true, user: { id: "55555555-5555-4555-8555-555555555555" } });
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await POST(request(10))).status);
    expect(statuses.slice(0, 20).every((status) => status !== 429)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
});
