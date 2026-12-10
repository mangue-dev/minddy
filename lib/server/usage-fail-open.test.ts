import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  billing: vi.fn(),
  rpc: vi.fn(),
  owner: vi.fn(),
}));

vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: h.billing,
  shouldUseStripePlan: () => false,
}));
vi.mock("@/lib/server/ai-runtime", () => ({ usesByokForSurface: vi.fn(async () => false) }));
vi.mock("@/lib/managed-services", () => ({ isManagedAiEnabled: () => true }));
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
const { usesByokForSurface } = await import("@/lib/server/ai-runtime");

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  h.billing.mockReset().mockResolvedValue({ account: null, plan: { includedUsageUsd: 10 } });
  h.rpc.mockReset().mockResolvedValue({ data: { total_cost: 10, by_feature: [] }, error: null });
  h.owner.mockReset().mockResolvedValue({ data: { owner_id: "owner-1" }, error: null });
});

describe("budget checks on a database error", () => {
  it("still refuses an exhausted budget when the read succeeds", async () => {
    await expect(hasUsageBudget("user-1")).resolves.toBe(false);
    await expect(ownerHasUsageBudget("project-1")).resolves.toBe(false);
    expect(log).not.toHaveBeenCalled();
  });

  it("lets a background check through and logs once when the ledger read fails", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "ledger down" } });
    await expect(hasUsageBudget("user-1")).resolves.toBe(true);
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("background budget check failed"), "ledger down");
  });

  it("enforces a spent budget when only the BYOK lookup fails", async () => {
    vi.mocked(usesByokForSurface).mockRejectedValueOnce(new Error("keys down"));
    await expect(ensureUsageBudget("user-1", "assistant", "assistant_model")).rejects.toMatchObject({
      code: "usage_budget_exceeded",
    });
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("BYOK lookup failed"), "Error");
  });

  it("lets an owner check through and logs once when the project read fails", async () => {
    h.owner.mockResolvedValue({ data: null, error: { message: "projects down" } });
    await expect(ownerHasUsageBudget("project-1")).resolves.toBe(true);
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("project owner budget check failed"), "projects down");
  });

  it("lets an unknown project through without an error line", async () => {
    h.owner.mockResolvedValue({ data: null, error: null });
    await expect(ownerHasUsageBudget("project-1")).resolves.toBe(true);
    expect(log).not.toHaveBeenCalled();
  });
});
