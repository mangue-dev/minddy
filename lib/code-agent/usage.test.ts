import { describe, expect, it } from "vitest";

import { claudeUsageOf, codexUsageOf } from "./usage";

/** The answers as Claude Code 2.1 and Codex 0.178 gave them (money fields dropped from the record). */
describe("claudeUsageOf", () => {
  it("reads each window of the plan from the limits list, a model's own week included", () => {
    expect(claudeUsageOf({
      rate_limits_available: true,
      limits: [
        { kind: "session", group: "session", percent: 4, percent_precise: 3.4, resets_at: "2026-12-18T05:40:00+00:00", scope: null },
        { kind: "weekly_all", group: "weekly", percent: 18, resets_at: "2026-12-24T12:00:00+00:00", scope: null },
        { kind: "weekly_scoped", group: "weekly", percent: 3, percent_precise: 2.9, resets_at: "2026-12-24T12:00:00+00:00",
          scope: { model: { display_name: "Fable", id: null }, surface: null } },
      ],
    })).toEqual({ cli: "claude", windows: [
      { period: "session", model: null, percent: 3.4, resetsAt: Date.parse("2026-12-18T05:40:00Z") },
      { period: "week", model: null, percent: 18, resetsAt: Date.parse("2026-12-24T12:00:00Z") },
      { period: "week", model: "Fable", percent: 2.9, resetsAt: Date.parse("2026-12-24T12:00:00Z") },
    ] });
  });

  it("falls back to the five-hour and seven-day limits, and has nothing for an account without a plan", () => {
    expect(claudeUsageOf({ rate_limits_available: true, rate_limits: {
      five_hour: { utilization: 4, utilization_precise: 3.4, resets_at: null },
      seven_day: { utilization: 120, resets_at: "2026-12-24T12:00:00+00:00" },
      seven_day_opus: null,
    } })?.windows).toEqual([
      { period: "session", model: null, percent: 3.4, resetsAt: null },
      { period: "week", model: null, percent: 100, resetsAt: Date.parse("2026-12-24T12:00:00Z") },
    ]);
    expect(claudeUsageOf({ rate_limits_available: false, rate_limits: null })).toBeNull();
    expect(claudeUsageOf(null)).toBeNull();
  });
});

describe("codexUsageOf", () => {
  it("names each window by its length, from the read and from the update notification alike", () => {
    const limits = { limitId: "codex", primary: { usedPercent: 7, windowDurationMins: 43200, resetsAt: 1800056992 },
      secondary: { usedPercent: 40, windowDurationMins: 300, resetsAt: 1800000000 }, planType: "free" };
    const expected = { cli: "codex", windows: [
      { period: "month", model: null, percent: 7, resetsAt: 1800056992000 },
      { period: "session", model: null, percent: 40, resetsAt: 1800000000000 },
    ] };
    expect(codexUsageOf({ rateLimits: limits, rateLimitsByLimitId: { codex: limits } })).toEqual(expected);
    expect(codexUsageOf(limits)).toEqual(expected);
    expect(codexUsageOf({ rateLimits: { primary: { usedPercent: 1, windowDurationMins: 10080 }, secondary: null } })?.windows)
      .toEqual([{ period: "week", model: null, percent: 1, resetsAt: null }]);
    expect(codexUsageOf({ rateLimits: { primary: null, secondary: null } })).toBeNull();
  });
});
