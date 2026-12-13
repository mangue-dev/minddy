import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  usesByok: vi.fn(),
  managed: vi.fn(),
  billing: vi.fn(),
  rpc: vi.fn(),
  owner: vi.fn(),
}));

vi.mock("@/lib/server/byok-usage", () => ({ usesByokForSurface: h.usesByok }));
vi.mock("@/lib/managed-services", () => ({ isManagedAiEnabled: h.managed, sharedAiSource: () => null }));
vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: h.billing,
  shouldUseStripePlan: () => false,
}));
vi.mock("@/lib/server/ai-usage", () => ({ recordAiUsage: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: h.rpc,
    from: (table: string) => {
      const query: Record<string, unknown> = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        maybeSingle: table === "projects" ? h.owner : async () => ({ data: null }),
      };
      return query;
    },
  }),
}));

const { ensureUsageBudget, hasUsageBudget, ownerHasUsageBudget } = await import("./usage");

/** Spent and included amounts around the exhaustion boundary, with the answer of each check. */
const CASES: Array<{
  name: string;
  used: number;
  included: number;
  managed: boolean;
  byok: boolean;
  exhausted: boolean;
}> = [
  { name: "well under budget", used: 1, included: 10, managed: true, byok: false, exhausted: false },
  { name: "one micro-dollar under", used: 9.999999, included: 10, managed: true, byok: false, exhausted: false },
  { name: "exactly at budget", used: 10, included: 10, managed: true, byok: false, exhausted: true },
  { name: "past budget", used: 12.5, included: 10, managed: true, byok: false, exhausted: true },
  { name: "rounds up to the budget", used: 9.9999996, included: 10, managed: true, byok: false, exhausted: true },
  { name: "nothing included, nothing spent", used: 0, included: 0, managed: true, byok: false, exhausted: true },
  { name: "past budget with BYOK", used: 12, included: 10, managed: true, byok: true, exhausted: false },
  { name: "past budget, managed AI off", used: 12, included: 10, managed: false, byok: false, exhausted: false },
];

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  h.usesByok.mockReset();
  h.managed.mockReset();
  h.billing.mockReset();
  h.rpc.mockReset();
  h.owner.mockReset().mockResolvedValue({ data: { owner_id: "owner-1" }, error: null });
});

function arrange(testCase: (typeof CASES)[number]) {
  h.managed.mockReturnValue(testCase.managed);
  h.usesByok.mockResolvedValue(testCase.byok);
  h.billing.mockResolvedValue({ account: null, plan: { includedUsageUsd: testCase.included } });
  h.rpc.mockResolvedValue({ data: { total_cost: testCase.used, by_feature: [] }, error: null });
}

describe("budget checks around the exhaustion boundary", () => {
  describe.each(CASES)("$name", (testCase) => {
    beforeEach(() => arrange(testCase));

    it("ensureUsageBudget", async () => {
      const call = ensureUsageBudget("u1", "assistant", "assistant_model");
      if (testCase.exhausted) {
        await expect(call).rejects.toMatchObject({
          status: 403,
          code: "usage_budget_exceeded",
          params: { used: Math.round(testCase.used * 1e6) / 1e6, included: testCase.included },
        });
      } else if (!testCase.managed) {
        // Without shared AI no budget applies, so nothing is read.
        await expect(call).resolves.toBeNull();
      } else {
        await expect(call).resolves.toMatchObject({ usedUsd: Math.round(testCase.used * 1e6) / 1e6 });
      }
    });

    it("hasUsageBudget", async () => {
      await expect(hasUsageBudget("u1", "assistant", "assistant_model")).resolves.toBe(!testCase.exhausted);
    });

    it("ownerHasUsageBudget", async () => {
      await expect(ownerHasUsageBudget("p1", "assistant", "assistant_model")).resolves.toBe(!testCase.exhausted);
    });
  });

  it("consults BYOK only on managed AI and with a complete requirement", async () => {
    h.managed.mockReturnValue(true);
    h.usesByok.mockResolvedValue(true);
    h.billing.mockResolvedValue({ account: null, plan: { includedUsageUsd: 10 } });
    h.rpc.mockResolvedValue({ data: { total_cost: 11, by_feature: [] }, error: null });
    await expect(hasUsageBudget("u1")).resolves.toBe(false);
    await expect(hasUsageBudget("u1", "assistant")).resolves.toBe(false);
    expect(h.usesByok).not.toHaveBeenCalled();
    await expect(hasUsageBudget("u1", "assistant", ["assistant_model", "issue_embedding_model"])).resolves.toBe(true);
    expect(h.usesByok).toHaveBeenCalledWith("u1", "assistant", ["assistant_model", "issue_embedding_model"]);
  });

  it("enforces a spent budget on the background check when only the BYOK lookup fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    h.managed.mockReturnValue(true);
    h.usesByok.mockRejectedValue(new Error("keys down"));
    h.billing.mockResolvedValue({ account: null, plan: { includedUsageUsd: 10 } });
    h.rpc.mockResolvedValue({ data: { total_cost: 11, by_feature: [] }, error: null });
    await expect(hasUsageBudget("u1", "assistant", "assistant_model")).resolves.toBe(false);
    h.rpc.mockResolvedValue({ data: { total_cost: 1, by_feature: [] }, error: null });
    await expect(hasUsageBudget("u1", "assistant", "assistant_model")).resolves.toBe(true);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("BYOK lookup failed"), "Error");
    log.mockRestore();
  });
});
