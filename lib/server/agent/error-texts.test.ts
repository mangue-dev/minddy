import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { TRASH_ERROR_TEXTS, ROUTINE_ERROR_TEXTS } = await import("./error-texts");

describe("error texts shared by Numo and the MCP", () => {
  it("never name a tool of one surface", () => {
    const texts = [...Object.values(TRASH_ERROR_TEXTS), ...Object.values(ROUTINE_ERROR_TEXTS)];
    for (const text of texts) expect(text).not.toMatch(/minddy_[a-z_]+|\blist_routines\b/);
  });
});
