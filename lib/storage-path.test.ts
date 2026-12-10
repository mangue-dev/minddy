import { describe, expect, it, vi } from "vitest";
import { isSafeStoragePath } from "./storage-path";

vi.mock("server-only", () => ({}));

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const OBJECT = "33333333-3333-4333-8333-333333333333";

describe("isSafeStoragePath", () => {
  it("accepts the shapes the server generates", () => {
    for (const path of [
      `projects/${A}/${OBJECT}`,
      `projects/${A}/pages/${B}/${OBJECT}`,
      `projects/${A}/forge/${B}/${OBJECT}`,
      `chat/${A}/uploads/${OBJECT}/0`,
      `projects/${A}/legacy-capture.png`,
    ]) {
      expect(isSafeStoragePath(path), path).toBe(true);
    }
  });

  it("rejects dot segments in every encoding the URL parser collapses", () => {
    for (const path of [
      `projects/${A}/../../projects/${B}/${OBJECT}`,
      `projects/${A}/%2e%2e/%2e%2e/projects/${B}/${OBJECT}`,
      `projects/${A}/%2E%2E/%2E%2E/projects/${B}/${OBJECT}`,
      `projects/${A}/.%2e/.%2e/projects/${B}/${OBJECT}`,
      `projects/${A}/%252e%252e/projects/${B}/${OBJECT}`,
      `chat/${A}/%2e%2e/${B}/${OBJECT}`,
      `chat/${A}/./${OBJECT}`,
      `chat/${A}/%2e/${OBJECT}`,
    ]) {
      expect(isSafeStoragePath(path), path).toBe(false);
    }
  });

  it("rejects separators smuggled inside a segment, backslashes and control characters", () => {
    for (const path of [
      `projects/${A}/..%2f..%2fprojects/${B}/${OBJECT}`,
      `projects/${A}/%2F${OBJECT}`,
      `projects/${A}\\..\\${OBJECT}`,
      `projects/${A}/${OBJECT}%00`,
      `projects/${A}/${OBJECT}\n`,
      `projects/${A}/%E0%A4%A`,
    ]) {
      expect(isSafeStoragePath(path), path).toBe(false);
    }
  });

  it("rejects empty segments and paths too short to name an object", () => {
    expect(isSafeStoragePath(`projects/${A}`)).toBe(false);
    expect(isSafeStoragePath(`projects//${OBJECT}`)).toBe(false);
    expect(isSafeStoragePath(`/projects/${A}/${OBJECT}`)).toBe(false);
    expect(isSafeStoragePath("")).toBe(false);
  });
});

describe("parseResourcesInput with encoded traversal", () => {
  it("rejects a descriptor whose path climbs out of the project with encoded dots", async () => {
    const { parseResourcesInput } = await import("./server/attachments");
    const prefix = `projects/${A}/`;
    expect(parseResourcesInput([{
      storage_path: `${prefix}%2e%2e/%2e%2e/projects/${B}/${OBJECT}`,
      file_name: "x.png",
      mime_type: "image/png",
      size_bytes: 10,
    }], prefix)).toBeNull();
  });
});
