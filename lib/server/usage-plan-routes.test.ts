import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

/**
 * The HTTP side of the instance usage plans (MIN-864): only an administrator
 * of a self-hosted instance manages them, an account is looked up before it
 * gets a plan, and the usage summary shows a gauge only to an account that a
 * plan caps.
 */

const ADMIN_ID = "00000000-0000-4000-8000-0000000000aa";
const USER_ID = "00000000-0000-4000-8000-000000000001";
const PLAN_ID = "00000000-0000-4000-8000-0000000000b1";

const h = vi.hoisted(() => ({
  admin: true,
  supported: true,
  account: true as boolean,
  sharedAi: "instance" as "instance" | "cloud_plan" | null,
  managedAi: false,
  plan: null as null | { id: string; name: string; aiAccess: boolean; monthlyCapUsd: number | null },
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  setNew: vi.fn(),
  assign: vi.fn(),
  state: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/admin", () => ({
  getAuthedAdmin: async () => h.admin
    ? { ok: true, user: { id: ADMIN_ID }, claims: {} }
    : { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) },
}));
vi.mock("@/lib/server/admin-users", () => ({
  fetchAdminAccount: async () => (h.account ? { id: USER_ID } : null),
}));
vi.mock("@/lib/server/instance-usage-plans", async () => {
  class InstanceUsagePlanError extends Error {
    constructor(readonly code: "not_found" | "invalid" | "cloud") {
      super(code);
    }
  }
  return {
    InstanceUsagePlanError,
    instanceUsagePlansSupported: () => h.supported,
    createInstanceUsagePlan: h.create,
    updateInstanceUsagePlan: h.update,
    deleteInstanceUsagePlan: h.remove,
    setNewAccountUsagePlan: h.setNew,
    assignInstanceUsagePlan: h.assign,
    getInstanceUsagePlansState: h.state,
    effectiveInstanceUsagePlan: async () => h.plan,
  };
});
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUserAlongside: async (_request: unknown, alongside: (verified: unknown) => Promise<unknown>) => ({
    ok: true,
    user: { id: USER_ID },
    alongside: { value: await alongside({ user: { id: USER_ID }, claims: {} }) },
  }),
}));
vi.mock("@/lib/server/usage", () => ({
  readUserUsageInputs: async () => ({ account: null, resetAt: null }),
  getUserUsage: async () => ({
    billing: { planId: "free", plan: { includedUsageUsd: 10, maxProjects: 3, maxIssuesPerProject: 100, allowAgents: false, maxMembersPerProject: 2 } },
    period: { start: "2027-01-01T00:00:00.000Z", end: "2027-02-01T00:00:00.000Z" },
    usedUsd: 0.04,
    byFeature: { assistant: 0.04 },
  }),
  segmentizeUsage: () => [{ id: "assistant", usd: 0.04 }],
}));
vi.mock("@/lib/server/entitlements", () => ({ countAccessibleProjects: async () => 1 }));
vi.mock("@/lib/managed-services", () => ({
  managedServices: () => ({ ai: h.managedAi, billing: h.managedAi, sharedAi: h.sharedAi }),
}));

const plans = await import("@/app/api/admin/usage-plans/route");
const assignments = await import("@/app/api/admin/usage-plans/assignments/route");
const usage = await import("@/app/api/billing/usage/route");
const { InstanceUsagePlanError } = await import("@/lib/server/instance-usage-plans");

function call(method: string, body?: unknown, url = "http://localhost/api/admin/usage-plans") {
  return new NextRequest(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

beforeEach(() => {
  h.admin = true;
  h.supported = true;
  h.account = true;
  h.sharedAi = "instance";
  h.managedAi = false;
  h.plan = null;
  for (const fn of [h.create, h.update, h.remove, h.setNew, h.assign, h.state]) fn.mockReset();
  h.state.mockResolvedValue({ plans: [], newAccountPlanId: null });
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("admin usage plans route", () => {
  it("is closed to a member who is not an administrator", async () => {
    h.admin = false;
    expect((await plans.GET(call("GET"))).status).toBe(403);
    expect((await assignments.POST(call("POST", { userId: USER_ID, planId: null }))).status).toBe(403);
    expect(h.state).not.toHaveBeenCalled();
  });

  it("does not exist on minddy Cloud", async () => {
    h.supported = false;
    expect((await plans.POST(call("POST", { name: "Team", aiAccess: true, monthlyCapUsd: 5 }))).status).toBe(404);
    expect((await assignments.POST(call("POST", { userId: USER_ID, planId: null }))).status).toBe(404);
    expect(h.create).not.toHaveBeenCalled();
  });

  it("creates a plan and answers an invalid one with 400", async () => {
    h.create.mockResolvedValueOnce({ id: PLAN_ID, name: "Team" });
    const created = await plans.POST(call("POST", { name: "Team", aiAccess: true, monthlyCapUsd: 5 }));
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("private, no-store");
    h.create.mockRejectedValueOnce(new InstanceUsagePlanError("invalid"));
    expect((await plans.POST(call("POST", { name: "", aiAccess: true, monthlyCapUsd: 5 }))).status).toBe(400);
  });

  it("sets the plan for new accounts and returns the new state", async () => {
    h.state.mockResolvedValue({ plans: [], newAccountPlanId: PLAN_ID });
    const response = await plans.PATCH(call("PATCH", { newAccountPlanId: PLAN_ID }));
    expect(await response.json()).toEqual({ plans: [], newAccountPlanId: PLAN_ID });
    expect(h.setNew).toHaveBeenCalledWith(PLAN_ID);
    expect((await plans.PATCH(call("PATCH", { newAccountPlanId: "nope" }))).status).toBe(400);
  });

  it("deletes a plan by id and answers an unknown one with 404", async () => {
    h.remove.mockResolvedValueOnce({ released: 2 });
    const url = `http://localhost/api/admin/usage-plans?id=${PLAN_ID}`;
    expect(await (await plans.DELETE(call("DELETE", undefined, url))).json()).toEqual({ released: 2 });
    h.remove.mockRejectedValueOnce(new InstanceUsagePlanError("not_found"));
    expect((await plans.DELETE(call("DELETE", undefined, url))).status).toBe(404);
    expect((await plans.DELETE(call("DELETE", undefined, "http://localhost/api/admin/usage-plans?id=x"))).status).toBe(400);
  });
});

describe("usage plan assignment route", () => {
  const post = (body: unknown) => assignments.POST(call("POST", body, "http://localhost/api/admin/usage-plans/assignments"));

  it("gives the plan in the administrator's name", async () => {
    h.assign.mockResolvedValue({ id: PLAN_ID });
    expect((await post({ userId: USER_ID, planId: PLAN_ID })).status).toBe(200);
    expect(h.assign).toHaveBeenCalledWith({ userId: USER_ID, planId: PLAN_ID, actorId: ADMIN_ID });
  });

  it("refuses an unknown account, an unknown plan and malformed ids", async () => {
    h.account = false;
    expect((await post({ userId: USER_ID, planId: null })).status).toBe(404);
    h.account = true;
    h.assign.mockRejectedValueOnce(new InstanceUsagePlanError("not_found"));
    expect((await post({ userId: USER_ID, planId: PLAN_ID })).status).toBe(404);
    expect((await post({ userId: "someone", planId: null })).status).toBe(400);
    expect((await post({ userId: USER_ID, planId: 7 })).status).toBe(400);
  });
});

describe("usage summary on a self-hosted instance", () => {
  const read = async () => (await usage.GET(new NextRequest("http://localhost/api/billing/usage"))).json();

  it("shows no gauge to an account without a plan", async () => {
    expect(await read()).toMatchObject({ managedAi: false, instancePlan: null, usedUsd: 0, segments: [] });
  });

  it("measures an account against its plan's cap", async () => {
    h.plan = { id: PLAN_ID, name: "Test", aiAccess: true, monthlyCapUsd: 0.05 };
    expect(await read()).toMatchObject({
      instancePlan: { name: "Test" },
      includedUsd: 0.05,
      usedUsd: 0.04,
      remainingUsd: 0.01,
      segments: [{ id: "assistant", usd: 0.04 }],
    });
  });

  it("shows no gauge for a plan without access", async () => {
    h.plan = { id: PLAN_ID, name: "Guests", aiAccess: false, monthlyCapUsd: null };
    expect(await read()).toMatchObject({ instancePlan: null, usedUsd: 0 });
  });

  it("keeps the Cloud plan budget on minddy Cloud", async () => {
    h.managedAi = true;
    h.sharedAi = "cloud_plan";
    h.plan = { id: PLAN_ID, name: "Test", aiAccess: true, monthlyCapUsd: 0.05 };
    expect(await read()).toMatchObject({ managedAi: true, instancePlan: null, includedUsd: 10, usedUsd: 0.04 });
  });
});
