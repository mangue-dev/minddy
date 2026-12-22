import { describe, expect, it } from "vitest";
import { compactAge } from "./compact-age";

const HOUR = 3_600_000;

describe("compactAge", () => {
  it("keeps the largest whole unit, in the locale's shortest form", () => {
    expect([90_000, 2.9 * HOUR, 70 * HOUR, 15 * 24 * HOUR, 800 * 24 * HOUR].map((age) => compactAge(age, "en")))
      .toEqual(["1m", "2h", "2d", "2w", "2y"]);
    expect(compactAge(70 * HOUR, "fr")).toMatch(/^2\s?j$/);
  });

  it("says now under a minute, a clock a little ahead included", () => {
    expect(compactAge(59_000, "en")).toBe("now");
    expect(compactAge(-5_000, "en")).toBe("now");
  });
});
