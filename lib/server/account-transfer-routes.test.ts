import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { UPLOAD_PART_BYTES, uploadPartCount } from "@/lib/attachment-upload-limits";

/**
 * An account transfer file outgrows the hosting platform's 4.5 MB limit as
 * soon as it carries files (MIN-1106): the export streams its body, and the
 * import takes the file as staged parts.
 */

const user = "22222222-2222-4222-8222-222222222222";
const uploadId = "44444444-4444-4444-8444-444444444444";
/** The bucket, in memory: path → clear bytes. */
const objects = new Map<string, Uint8Array>();
const importAccountTransfer = vi.fn(async () => ({ projects: 1 }));
const buildAccountExport = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: user } }),
}));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: () => undefined }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/account-export", () => ({ buildAccountExport }));
vi.mock("@/lib/server/account-import", () => ({
  importAccountTransfer,
  AccountImportQuotaError: class extends Error {},
  AccountImportScopeError: class extends Error {},
}));
vi.mock("@/lib/account-transfer", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/account-transfer")>(),
  validateAccountTransfer: (raw: unknown) => ({ ok: true, document: raw }),
}));
vi.mock("@/lib/server/attachments", async (importOriginal) => ({
  ...await importOriginal<typeof import("./attachments")>(),
  downloadAttachment: async (_service: unknown, path: string) => {
    const bytes = objects.get(path);
    return bytes ? Buffer.from(bytes) : null;
  },
  removeStorageObjects: async (_service: unknown, paths: string[]) => {
    for (const path of paths) objects.delete(path);
  },
}));

const { GET } = await import("@/app/api/account/export/route");
const { POST } = await import("@/app/api/account/import/route");

beforeEach(() => {
  objects.clear();
  vi.clearAllMocks();
});

describe("account export", () => {
  it("streams a document larger than one buffered response", async () => {
    const payload = {
      exported_at: "2026-12-10T00:00:00.000Z",
      owned_projects: [],
      files: ["x".repeat(6_000_000)],
    };
    buildAccountExport.mockResolvedValue(payload);
    const response = await GET(new Request("https://minddy.test/api/account/export") as NextRequest);
    expect(response.status).toBe(200);

    const reader = response.body!.getReader();
    const chunks: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    expect(chunks.length).toBeGreaterThan(1);
    expect(JSON.parse(Buffer.concat(chunks).toString("utf8"))).toEqual(payload);
  });

  it("does not echo the error of a failed export", async () => {
    buildAccountExport.mockRejectedValue(new Error("relation secret_table does not exist"));
    const response = await GET(new Request("https://minddy.test/api/account/export") as NextRequest);
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("secret_table");
  });
});

describe("account import", () => {
  it("imports a file sent as staged parts, then removes the parts", async () => {
    const text = JSON.stringify({ format: "minddy-account-transfer", padding: "y".repeat(UPLOAD_PART_BYTES) });
    const bytes = new TextEncoder().encode(text);
    const parts = uploadPartCount(bytes.byteLength);
    for (let index = 0; index < parts; index++) {
      objects.set(`chat/${user}/uploads/${uploadId}/${index}`,
        bytes.slice(index * UPLOAD_PART_BYTES, (index + 1) * UPLOAD_PART_BYTES));
    }
    const form = new FormData();
    form.set("staged", JSON.stringify({ upload_id: uploadId, parts, size: bytes.byteLength,
      file_name: "minddy-export.json", mime_type: "application/json" }));
    const response = await POST(new Request("https://minddy.test/api/account/import",
      { method: "POST", body: form }) as NextRequest);

    expect(response.status).toBe(201);
    expect(importAccountTransfer).toHaveBeenCalledWith(JSON.parse(text), user);
    expect(objects.size).toBe(0);
  });
});
