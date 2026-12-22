import { describe, expect, it, vi } from "vitest";
import { EncryptedStore } from "@/lib/server/encryption/store";

vi.mock("server-only", () => ({}));

const key = Buffer.alloc(32, 11);
const store = new EncryptedStore({
  current: async () => ({ version: 1, bytes: Buffer.from(key) }),
  byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(key) }),
});
vi.mock("@/lib/server/encryption/registry", () => ({ getEncryptedStore: () => store }));
vi.mock("@/lib/server/encryption/audit", () => ({ auditDecryption: vi.fn() }));

const {
  decodeCodeEventPayload, decodeCodeRepoFolders, decodeCodeSessionRow, encodeCodeEventPayload, encodeCodeRepoFolders,
  encodeCodeSessionFields,
  shouldSealCodeSessionContent,
} = await import("./code-session-content");

const PROJECT = "aaaaaaaa-0000-4000-8000-000000000001";

describe("code session content", () => {
  it("seals only the content fields a write carries, and reads them back", async () => {
    const sealed = await encodeCodeSessionFields("session-1", PROJECT, { title: "Fix login", branch: null }, true);
    expect(sealed.title).toMatch(/^mdyw1:1:/);
    expect(sealed.branch).toBeNull();
    expect(sealed).not.toHaveProperty("native_session_id");
    const row = { id: "session-1", project_id: PROJECT, model: "opus", ...sealed };
    expect(await decodeCodeSessionRow(row, null)).toEqual({ ...row, title: "Fix login" });
  });

  it("binds a value to its row and project", async () => {
    const { title } = await encodeCodeSessionFields("session-1", PROJECT, { title: "Fix login" }, true);
    await expect(decodeCodeSessionRow({ id: "session-2", project_id: PROJECT, title }, null)).rejects.toThrow();
    await expect(decodeCodeSessionRow({ id: "session-1", project_id: "other-project", title }, null)).rejects.toThrow();
  });

  it("stores event payloads as JSON, sealed or not, and reads both", async () => {
    const payload = { at: "2026-12-17T10:00:00.000Z", text: "Done." };
    const sealed = await encodeCodeEventPayload("event-1", PROJECT, payload, true);
    expect(sealed).toMatch(/^mdyw1:/);
    expect(await decodeCodeEventPayload("event-1", PROJECT, sealed, null)).toEqual(payload);
    await expect(decodeCodeEventPayload("event-2", PROJECT, sealed, null)).rejects.toThrow();

    const plain = await encodeCodeEventPayload("event-1", PROJECT, payload, false);
    expect(JSON.parse(plain)).toEqual(payload);
    expect(await decodeCodeEventPayload("event-1", PROJECT, plain, null)).toEqual(payload);
  });

  it("keeps the paths of a machine's folders beside their names, which an earlier release still reads", async () => {
    const folders = { names: { [PROJECT]: "website" }, paths: { [PROJECT]: "/home/lea/website" } };
    const sealed = await encodeCodeRepoFolders("device-1", "user-1", folders, true);
    expect(sealed).not.toContain("website");
    expect(await decodeCodeRepoFolders("device-1", "user-1", sealed, null)).toEqual(folders);

    // The earlier release keeps the string entries, and wrote nothing but names.
    const plain = await encodeCodeRepoFolders("device-1", "user-1", folders, false);
    expect(Object.entries(JSON.parse(plain)).filter(([, value]) => typeof value === "string")).toEqual([[PROJECT, "website"]]);
    expect(await decodeCodeRepoFolders("device-1", "user-1", JSON.stringify(folders.names), null))
      .toEqual({ names: folders.names, paths: {} });
  });

  it("seals whenever the instance has a key provider", () => {
    vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "");
    vi.stubEnv("MINDDY_DATA_ROOT_KEY", "");
    expect(shouldSealCodeSessionContent()).toBe(false);
    vi.stubEnv("MINDDY_DATA_ROOT_KEY", "configured");
    expect(shouldSealCodeSessionContent()).toBe(true);
    vi.unstubAllEnvs();
  });
});
