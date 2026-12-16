import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  capture: vi.fn(),
  row: null as Record<string, unknown> | null,
  reads: 0,
}));

vi.mock("./posthog", () => ({
  captureServerEventAfter: (build: () => Promise<unknown>) => {
    h.capture(build());
  },
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            h.reads += 1;
            return { data: h.row, error: null };
          },
        }),
      }),
    }),
  }),
}));
vi.mock("./api-key-content", () => ({
  decodeApiKeyContent: async (row: { agent: string | null; name: string }) => ({ agent: row.agent, name: row.name }),
}));

const {
  analyticsAgentForKey, dailyUsageEventId, isFirstUseOfDay, recordApiKeyUse, utcDay,
} = await import("./api-key-usage");

beforeEach(() => {
  vi.clearAllMocks();
  h.reads = 0;
  h.row = { id: "key", agent: "claude", name: "Claude Code (my-secret-folder)" };
});

describe("daily API key usage (MIN-1189)", () => {
  it("reads days in UTC", () => {
    expect(utcDay("2026-12-15T23:30:00-02:00")).toBe("2026-12-16");
    expect(utcDay("2026-12-16T00:05:49.085223+00:00")).toBe("2026-12-16");
    expect(utcDay(null)).toBeNull();
    expect(utcDay("not a date")).toBeNull();
  });

  it("counts the first use of a UTC day only", () => {
    const now = "2026-12-16T08:00:00.000Z";
    expect(isFirstUseOfDay(null, now)).toBe(true);
    expect(isFirstUseOfDay("2026-12-15T23:59:59+00:00", now)).toBe(true);
    expect(isFirstUseOfDay("2026-12-16T00:00:01+00:00", now)).toBe(false);
  });

  it("gives racing requests of one key and day the same version 5 id", () => {
    const id = dailyUsageEventId("key-1", "2026-12-16");
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(dailyUsageEventId("key-1", "2026-12-16")).toBe(id);
    expect(dailyUsageEventId("key-1", "2026-12-17")).not.toBe(id);
    expect(dailyUsageEventId("key-2", "2026-12-16")).not.toBe(id);
  });

  it("records the day's first use with the agent, never the key's name", async () => {
    recordApiKeyUse({ userId: "user-1", keyId: "key-1", previousUse: "2026-12-15T10:00:00+00:00", now: "2026-12-16T08:00:00.000Z" });
    expect(h.capture).toHaveBeenCalledTimes(1);
    const event = await h.capture.mock.calls[0][0];
    expect(event).toEqual({
      distinctId: "user-1",
      event: "api_key_used",
      properties: { source: "mcp", agent: "claude", key_id: "key-1", returning: true },
      uuid: dailyUsageEventId("key-1", "2026-12-16"),
    });
    expect(JSON.stringify(event)).not.toContain("my-secret-folder");
  });

  it("records nothing for a later use of the same day", () => {
    recordApiKeyUse({ userId: "user-1", keyId: "key-1", previousUse: "2026-12-16T07:00:00+00:00", now: "2026-12-16T08:00:00.000Z" });
    expect(h.capture).not.toHaveBeenCalled();
  });

  it("names an unknown agent other, and reads each key once per process", async () => {
    h.row = { id: "key-3", agent: "made-up", name: "Some client" };
    expect(await analyticsAgentForKey("key-3")).toBe("other");
    expect(await analyticsAgentForKey("key-3")).toBe("other");
    expect(h.reads).toBe(1);
    h.row = null;
    expect(await analyticsAgentForKey("key-4")).toBeNull();
  });
});
