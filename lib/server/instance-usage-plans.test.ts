import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Usage plans of a self-hosted instance (MIN-864): stored in one app_config
 * row, given to accounts through `instance_usage_plan_members`. No plan means
 * unlimited, the plan for new accounts reaches only accounts created after it
 * was set, and deleting a plan makes its accounts unlimited.
 */

type Member = { user_id: string; plan_id: string | null; assigned_by?: string | null };

const h = vi.hoisted(() => ({
  config: new Map<string, string>(),
  members: new Map<string, Member>(),
  createdAt: new Map<string, string>(),
  memberReads: 0,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValue: async (key: string) => h.config.get(key) ?? null,
  setAppConfigValue: async (key: string, value: string) => void h.config.set(key, value),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: {
      admin: {
        getUserById: async (id: string) => {
          const created = h.createdAt.get(id);
          return created
            ? { data: { user: { id, created_at: created } }, error: null }
            : { data: { user: null }, error: { message: "not found" } };
        },
      },
    },
    rpc: async (name: string) => {
      expect(name).toBe("count_instance_usage_plan_members");
      const counts = new Map<string, number>();
      for (const row of h.members.values()) {
        if (row.plan_id) counts.set(row.plan_id, (counts.get(row.plan_id) ?? 0) + 1);
      }
      return { data: [...counts].map(([plan_id, members]) => ({ plan_id, members })), error: null };
    },
    from: (table: string) => {
      expect(table).toBe("instance_usage_plan_members");
      return {
        select: () => ({
          eq: (_column: string, userId: string) => ({
            maybeSingle: async () => {
              h.memberReads += 1;
              const row = h.members.get(userId);
              return { data: row ? { plan_id: row.plan_id } : null, error: null };
            },
          }),
        }),
        upsert: async (row: Member, options: { ignoreDuplicates?: boolean }) => {
          if (!(options.ignoreDuplicates && h.members.has(row.user_id))) h.members.set(row.user_id, row);
          return { error: null };
        },
        update: (patch: Partial<Member>) => ({
          eq: (_column: string, planId: string) => ({
            select: async () => {
              const changed = [...h.members.values()].filter((row) => row.plan_id === planId);
              for (const row of changed) Object.assign(row, patch);
              return { data: changed.map((row) => ({ user_id: row.user_id })), error: null };
            },
          }),
        }),
      };
    },
  }),
}));

import {
  assignInstanceUsagePlan,
  createInstanceUsagePlan,
  deleteInstanceUsagePlan,
  effectiveInstanceUsagePlan,
  getInstanceUsagePlansState,
  normalizePlanInput,
  setNewAccountUsagePlan,
  updateInstanceUsagePlan,
} from "./instance-usage-plans";

beforeEach(() => {
  h.config.clear();
  h.members.clear();
  h.createdAt.clear();
  h.memberReads = 0;
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-10T12:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("plan input", () => {
  it("keeps a trimmed name and a cap rounded to the cent", () => {
    expect(normalizePlanInput({ name: "  Test   team ", aiAccess: true, monthlyCapUsd: 0.054 }))
      .toEqual({ name: "Test team", aiAccess: true, monthlyCapUsd: 0.05 });
  });

  it("drops the cap of a plan without access", () => {
    expect(normalizePlanInput({ name: "Guests", aiAccess: false, monthlyCapUsd: 12 }))
      .toEqual({ name: "Guests", aiAccess: false, monthlyCapUsd: null });
  });

  it.each([
    { name: "", aiAccess: true, monthlyCapUsd: 5 },
    { name: "x".repeat(61), aiAccess: true, monthlyCapUsd: 5 },
    { name: "Team", aiAccess: true, monthlyCapUsd: 0 },
    { name: "Team", aiAccess: true, monthlyCapUsd: null },
    { name: "Team", aiAccess: true, monthlyCapUsd: 100_001 },
    { name: "Team", aiAccess: "yes", monthlyCapUsd: 5 },
  ])("refuses %o", (input) => {
    expect(normalizePlanInput(input)).toBeNull();
  });
});

describe("effective plan", () => {
  it("reads nothing and leaves every account unlimited while no plan exists", async () => {
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toBeNull();
    expect(h.memberReads).toBe(0);
  });

  it("follows the plan an administrator gave, and a change of plan", async () => {
    const small = await createInstanceUsagePlan({ name: "Small", aiAccess: true, monthlyCapUsd: 5 });
    const large = await createInstanceUsagePlan({ name: "Large", aiAccess: true, monthlyCapUsd: 50 });
    await assignInstanceUsagePlan({ userId: "user-1", planId: small.id, actorId: "admin-1" });
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toMatchObject({ id: small.id, monthlyCapUsd: 5 });
    await assignInstanceUsagePlan({ userId: "user-1", planId: large.id, actorId: "admin-1" });
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toMatchObject({ id: large.id, monthlyCapUsd: 50 });
    await assignInstanceUsagePlan({ userId: "user-1", planId: null, actorId: "admin-1" });
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toBeNull();
  });

  it("gives the plan for new accounts only to accounts created after it was set", async () => {
    const plan = await createInstanceUsagePlan({ name: "Starter", aiAccess: true, monthlyCapUsd: 2 });
    await setNewAccountUsagePlan(plan.id);
    // Auth writes microseconds; the setting is in milliseconds.
    h.createdAt.set("old", "2027-01-10T11:59:59.999999Z");
    h.createdAt.set("new", "2027-01-10T12:00:00.000001Z");

    await expect(effectiveInstanceUsagePlan("old")).resolves.toBeNull();
    await expect(effectiveInstanceUsagePlan("new")).resolves.toMatchObject({ id: plan.id });
    expect(h.members.get("old")).toMatchObject({ plan_id: null });
    expect(h.members.get("new")).toMatchObject({ plan_id: plan.id });

    // Recorded once: turning the setting off later does not free the new account.
    await setNewAccountUsagePlan(null);
    await expect(effectiveInstanceUsagePlan("new")).resolves.toMatchObject({ id: plan.id });
  });

  it("returns a plan without access as such", async () => {
    const plan = await createInstanceUsagePlan({ name: "Guests", aiAccess: false, monthlyCapUsd: null });
    await assignInstanceUsagePlan({ userId: "user-1", planId: plan.id, actorId: null });
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toMatchObject({ aiAccess: false, monthlyCapUsd: null });
  });

  it("treats unreadable stored plans as no plan at all", async () => {
    h.config.set("instance_usage_plans", "{not json");
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toBeNull();
  });
});

describe("plan administration", () => {
  it("counts accounts per plan and reports the plan for new accounts", async () => {
    const plan = await createInstanceUsagePlan({ name: "Team", aiAccess: true, monthlyCapUsd: 10 });
    await assignInstanceUsagePlan({ userId: "a", planId: plan.id, actorId: null });
    await assignInstanceUsagePlan({ userId: "b", planId: plan.id, actorId: null });
    await setNewAccountUsagePlan(plan.id);
    await expect(getInstanceUsagePlansState()).resolves.toMatchObject({
      plans: [{ id: plan.id, name: "Team", members: 2 }],
      newAccountPlanId: plan.id,
    });
  });

  it("makes the accounts of a deleted plan unlimited and clears it for new accounts", async () => {
    const plan = await createInstanceUsagePlan({ name: "Team", aiAccess: true, monthlyCapUsd: 10 });
    await assignInstanceUsagePlan({ userId: "a", planId: plan.id, actorId: null });
    await setNewAccountUsagePlan(plan.id);
    await expect(deleteInstanceUsagePlan(plan.id)).resolves.toEqual({ released: 1 });
    expect(h.members.get("a")).toMatchObject({ plan_id: null });
    await expect(getInstanceUsagePlansState()).resolves.toEqual({ plans: [], newAccountPlanId: null });
  });

  it("refuses unknown plans and invalid edits", async () => {
    await expect(assignInstanceUsagePlan({ userId: "a", planId: "missing", actorId: null }))
      .rejects.toMatchObject({ code: "not_found" });
    await expect(updateInstanceUsagePlan("missing", { name: "x", aiAccess: false, monthlyCapUsd: null }))
      .rejects.toMatchObject({ code: "not_found" });
    await expect(createInstanceUsagePlan({ name: "Team", aiAccess: true, monthlyCapUsd: -1 }))
      .rejects.toMatchObject({ code: "invalid" });
  });

  it("does nothing on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    await expect(createInstanceUsagePlan({ name: "Team", aiAccess: true, monthlyCapUsd: 10 }))
      .rejects.toMatchObject({ code: "cloud" });
    h.config.set("instance_usage_plans", JSON.stringify({
      plans: [{ id: "p", name: "Team", ai_access: false, monthly_cap_usd: null }],
      new_accounts: null,
    }));
    await expect(effectiveInstanceUsagePlan("user-1")).resolves.toBeNull();
  });
});
