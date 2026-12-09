import { describe, expect, it } from "vitest";
import { shouldWelcome, withWelcomedProject, WELCOMED_PROJECTS_META_KEY } from "./project-welcome";

const NOW = Date.parse("2026-12-09T12:00:00Z");
const base = { projectId: "p1", joinedAt: "2026-12-08T12:00:00Z", isOwner: false, meta: null, now: NOW };

describe("project welcome card (MIN-1105)", () => {
  it("welcomes someone who joined recently", () => {
    expect(shouldWelcome(base)).toBe(true);
  });

  it("never welcomes the owner, an old membership or a closed card", () => {
    expect(shouldWelcome({ ...base, isOwner: true })).toBe(false);
    expect(shouldWelcome({ ...base, joinedAt: "2026-11-01T00:00:00Z" })).toBe(false);
    expect(shouldWelcome({ ...base, joinedAt: null })).toBe(false);
    expect(shouldWelcome({ ...base, meta: { [WELCOMED_PROJECTS_META_KEY]: ["p1"] } })).toBe(false);
  });

  it("remembers closed cards without duplicates, and only the latest fifty", () => {
    expect(withWelcomedProject({ [WELCOMED_PROJECTS_META_KEY]: ["p1", "p2"] }, "p1")).toEqual(["p2", "p1"]);
    const many = Array.from({ length: 50 }, (_, index) => `p${index}`);
    const next = withWelcomedProject({ [WELCOMED_PROJECTS_META_KEY]: many }, "new");
    expect(next).toHaveLength(50);
    expect(next[0]).toBe("p1");
    expect(next.at(-1)).toBe("new");
  });
});
