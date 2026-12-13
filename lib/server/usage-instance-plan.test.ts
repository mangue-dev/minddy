import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The usage plan of a self-hosted instance in the budget checks (MIN-864):
 * an account without a plan is never metered, a plan caps the instance AI
 * for the month, the account's own key always passes, and minddy Cloud keeps
 * its Stripe budget.
 */

const h = vi.hoisted(() => ({
  managed: false,
  shared: "instance" as "instance" | "cloud_plan" | null,
  plan: vi.fn(),
  byok: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/managed-services", () => ({
  isManagedAiEnabled: () => h.managed,
  sharedAiSource: () => h.shared,
}));
vi.mock("@/lib/server/instance-usage-plans", () => ({ effectiveInstanceUsagePlan: h.plan }));
vi.mock("@/lib/server/byok-usage", () => ({ usesByokForSurface: h.byok }));
vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: async () => ({ account: null, plan: { includedUsageUsd: 10 } }),
  readBillingAccountRow: async () => null,
  shouldUseStripePlan: () => false,
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: h.rpc,
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        maybeSingle: async () => ({ data: null }),
      };
      return query;
    },
  }),
}));

import { ensureUsageBudget, hasInstancePlanBudget, hasUsageBudget } from "./usage";

const capped = (cap: number) => ({ id: `plan-${cap}`, name: `Up to ${cap}`, aiAccess: true, monthlyCapUsd: cap });
const noAccess = { id: "plan-none", name: "Guests", aiAccess: false, monthlyCapUsd: null };
const spent = (usd: number) => h.rpc.mockResolvedValue({ data: { total_cost: usd, by_feature: [] }, error: null });

beforeEach(() => {
  h.managed = false;
  h.shared = "instance";
  h.plan.mockReset().mockResolvedValue(null);
  h.byok.mockReset().mockResolvedValue(false);
  h.rpc.mockReset();
  spent(0);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-20T12:00:00Z"));
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("instance usage plan budget", () => {
  it("meters nothing for an account without a plan", async () => {
    spent(1_000);
    await expect(ensureUsageBudget("user-1", "assistant", "assistant_model")).resolves.toBeNull();
    await expect(hasUsageBudget("user-1")).resolves.toBe(true);
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it("lets a call through under the cap and counts the month from its first day", async () => {
    h.plan.mockResolvedValue(capped(10));
    spent(4);
    await expect(ensureUsageBudget("user-1")).resolves.toMatchObject({ usedUsd: 4 });
    expect(h.rpc).toHaveBeenCalledWith("get_user_usage_since", {
      p_user_id: "user-1",
      p_since: "2027-01-01T00:00:00.000Z",
    });
  });

  it("refuses the instance AI once the cap is reached", async () => {
    h.plan.mockResolvedValue(capped(0.05));
    spent(0.05);
    await expect(ensureUsageBudget("user-1", "assistant", "assistant_model")).rejects.toMatchObject({
      code: "usage_budget_exceeded",
      messageKey: "instanceUsagePlanExhausted",
      params: { used: 0.05, included: 0.05 },
    });
    await expect(hasUsageBudget("user-1", "automations", "smart_fill_model")).resolves.toBe(false);
  });

  it("lets the account's own key through past the cap and without access", async () => {
    h.byok.mockResolvedValue(true);
    h.plan.mockResolvedValue(capped(1));
    spent(5);
    await expect(ensureUsageBudget("user-1", "assistant", "assistant_model")).resolves.toBeNull();
    h.plan.mockResolvedValue(noAccess);
    await expect(ensureUsageBudget("user-1", "voice", "dictate_model")).resolves.toBeNull();
    await expect(hasUsageBudget("user-1", "automations", "smart_fill_model")).resolves.toBe(true);
  });

  it("refuses the instance AI to a plan without access, before reading any usage", async () => {
    h.plan.mockResolvedValue(noAccess);
    await expect(ensureUsageBudget("user-1", "assistant", "assistant_model")).rejects.toMatchObject({
      code: "usage_budget_exceeded",
      messageKey: "instanceUsagePlanNoAccess",
    });
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it("measures the month's spending against the plan the account has now", async () => {
    spent(3);
    h.plan.mockResolvedValue(capped(10));
    await expect(ensureUsageBudget("user-1")).resolves.toMatchObject({ usedUsd: 3 });
    h.plan.mockResolvedValue(capped(2));
    await expect(ensureUsageBudget("user-1")).rejects.toMatchObject({ params: { used: 3, included: 2 } });
  });

  it("lets calls through when the plan or the usage cannot be read", async () => {
    h.plan.mockRejectedValue(new Error("database unreachable"));
    await expect(ensureUsageBudget("user-1")).resolves.toBeNull();
    await expect(hasUsageBudget("user-1")).resolves.toBe(true);
    h.plan.mockResolvedValue(capped(1));
    h.rpc.mockResolvedValue({ data: null, error: { message: "timeout" } });
    await expect(ensureUsageBudget("user-1")).resolves.toBeNull();
  });

  it("reads no plan when the instance shares no AI", async () => {
    h.shared = null;
    h.plan.mockResolvedValue(noAccess);
    await expect(ensureUsageBudget("user-1")).resolves.toBeNull();
    await expect(hasUsageBudget("user-1")).resolves.toBe(true);
    expect(h.plan).not.toHaveBeenCalled();
  });

  it("keeps the Stripe budget on minddy Cloud and never reads a usage plan", async () => {
    h.managed = true;
    h.shared = "cloud_plan";
    h.plan.mockResolvedValue(noAccess);
    spent(10);
    await expect(ensureUsageBudget("user-1")).rejects.toMatchObject({
      code: "usage_budget_exceeded",
      params: { used: 10, included: 10 },
    });
    await expect(ensureUsageBudget("user-1")).rejects.not.toHaveProperty("messageKey", expect.any(String));
    expect(h.plan).not.toHaveBeenCalled();
  });
});

describe("hasInstancePlanBudget", () => {
  it("applies the plan to a call known to run on the instance AI, whatever the account's keys", async () => {
    h.byok.mockResolvedValue(true);
    h.plan.mockResolvedValue(noAccess);
    await expect(hasInstancePlanBudget("user-1")).resolves.toBe(false);
    h.plan.mockResolvedValue(capped(1));
    spent(1);
    await expect(hasInstancePlanBudget("user-1")).resolves.toBe(false);
    expect(h.byok).not.toHaveBeenCalled();
    // With a call type, the account's own key still serves it past the cap.
    await expect(hasInstancePlanBudget("user-1", "assistant", "conversation_title_model")).resolves.toBe(true);
  });

  it("reads nothing on minddy Cloud, where the per-account key cap bounds the call", async () => {
    h.managed = true;
    h.shared = "cloud_plan";
    spent(1_000);
    await expect(hasInstancePlanBudget("user-1")).resolves.toBe(true);
    expect(h.plan).not.toHaveBeenCalled();
    expect(h.rpc).not.toHaveBeenCalled();
  });
});
