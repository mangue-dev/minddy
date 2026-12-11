import { describe, expect, it } from "vitest";
import { BACKFILL_RECHECK_INTERVAL_MS, dueForBackfill } from "./backfill-recheck";

describe("dueForBackfill", () => {
  const now = Date.parse("2026-12-11T14:00:00.000Z");

  it("keeps never-attempted rows and rows attempted more than a day ago", () => {
    expect(dueForBackfill("encryption_attempted_at", now)).toBe(
      "encryption_attempted_at.is.null," +
      "encryption_attempted_at.lt.2026-12-10T14:00:00.000Z");
    expect(BACKFILL_RECHECK_INTERVAL_MS).toBe(24 * 60 * 60 * 1_000);
  });

  it("rejects a column name that could inject another filter", () => {
    expect(() => dueForBackfill("id.eq.1,encryption_attempted_at", now))
      .toThrow("Invalid backfill attempt column");
  });
});
