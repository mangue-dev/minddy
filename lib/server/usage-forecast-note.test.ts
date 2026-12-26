import { beforeEach, describe, expect, it, vi } from "vitest";

/** The note that the AI budget runs out before it resets (MIN-1354): once per usage period. */

const h = vi.hoisted(() => ({
  forecast: vi.fn(),
  send: vi.fn(),
  claim: vi.fn(),
  release: vi.fn(),
  locale: "en" as string | undefined,
}));
vi.mock("@/lib/server/usage-analytics", () => ({ getUsageForecast: h.forecast }));
vi.mock("@/lib/server/numo-notes", () => ({ sendNumoNote: h.send }));
vi.mock("@/lib/server/numo/note-claims", () => ({ claimNumoNote: h.claim, releaseNumoNote: h.release }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: async () => ({ data: { user: { user_metadata: { locale: h.locale } } } }) } },
  }),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale }: { locale: string }) =>
    (key: string, values?: Record<string, unknown>) => `${locale}:${key}${values ? `:${values.date}` : ""}`,
}));

import { noteUsageForecast, resetUsageForecastMemo } from "./usage-forecast-note";

const NOW = new Date("2026-12-26T12:00:00Z");
const PERIOD = "2026-12-10T00:00:00.000Z";
const note = (over: Partial<Parameters<typeof noteUsageForecast>[0]> = {}, now = NOW) =>
  noteUsageForecast({ userId: "user-1", usedPercent: 60, periodStart: PERIOD, ...over }, now);

beforeEach(() => {
  vi.clearAllMocks();
  resetUsageForecastMemo();
  h.locale = "en";
  h.forecast.mockResolvedValue({ status: "short", runsOutAt: "2026-12-30T10:00:00Z", daysShort: 11 });
  h.claim.mockResolvedValue(true);
  h.send.mockResolvedValue({ ok: true, delivered: true });
});

describe("noteUsageForecast", () => {
  it("says when the budget runs out, in the account's language, and claims the period's only note", async () => {
    h.locale = "fr";
    expect(await note()).toBe("sent");
    expect(h.claim).toHaveBeenCalledWith(expect.anything(),
      { userId: "user-1", kind: "budget", limit: 1, since: new Date(PERIOD) });
    expect(h.send).toHaveBeenCalledWith(expect.objectContaining({
      userId: "user-1", projectId: null, title: "fr:forecastNoteTitle", body: "fr:forecastShort:30 décembre",
    }));
  });

  it("stays silent once said in the period", async () => {
    h.claim.mockResolvedValue(false);
    expect(await note()).toBe("skipped");
    expect(h.send).not.toHaveBeenCalled();
  });

  it("stays silent while the budget lasts, or before the forecast means anything", async () => {
    h.forecast.mockResolvedValue({ status: "enough", runsOutAt: null, daysShort: 0 });
    expect(await note()).toBe("skipped");
    expect(await note({ userId: "user-2", usedPercent: 10 })).toBe("skipped");
    expect(h.forecast).toHaveBeenCalledTimes(1);
    expect(h.claim).not.toHaveBeenCalled();
  });

  it("does not forecast the same account at each AI call", async () => {
    h.forecast.mockResolvedValue({ status: "enough", runsOutAt: null, daysShort: 0 });
    await note();
    await note({}, new Date(NOW.getTime() + 60 * 60_000));
    expect(h.forecast).toHaveBeenCalledTimes(1);
    await note({}, new Date(NOW.getTime() + 7 * 60 * 60_000));
    expect(h.forecast).toHaveBeenCalledTimes(2);
  });

  it("gives the place back when the note could not be sent", async () => {
    h.send.mockResolvedValue({ ok: false, error: "x" });
    expect(await note()).toBe("skipped");
    expect(h.release).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ kind: "budget" }));
  });
});
