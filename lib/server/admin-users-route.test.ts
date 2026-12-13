import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), admin: vi.fn(), lookup: vi.fn(), usage: vi.fn(), rpc: vi.fn(), listUsers: vi.fn(), getUserById: vi.fn(),
  usagePlan: vi.fn(),
}));
vi.mock("server-only", () => ({}));
// `getAuthedAdmin` is `getAuthedUser` followed by `isAdminUser`; its single
// authorization lookup is covered by admin.test.ts.
vi.mock("@/lib/server/admin", () => ({
  getAuthedAdmin: async (request: unknown) => {
    const auth = await mocks.auth(request);
    if (!auth.ok) return auth;
    if (!(await mocks.admin(auth.user, auth.claims))) {
      const { NextResponse } = await import("next/server");
      return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }
    return auth;
  },
  hasAdminRole: (user: { app_metadata?: { role?: string } }) => user?.app_metadata?.role === "admin",
  isAdminEmail: (email: string | undefined) => email === "support@example.test",
}));
vi.mock("@/lib/server/usage", () => ({ getUserUsage: mocks.usage }));
const managedAi = vi.hoisted(() => ({ enabled: true, selfHosted: false, shared: "cloud_plan" as "cloud_plan" | "instance" | null }));
vi.mock("@/lib/managed-services", () => ({
  isManagedAiEnabled: () => managedAi.enabled,
  sharedAiSource: () => managedAi.shared,
}));
vi.mock("@/lib/server/instance-usage-plans", () => ({
  instanceUsagePlansSupported: () => managedAi.selfHosted,
  effectiveInstanceUsagePlan: mocks.usagePlan,
}));
// `get_admin_account` answers the exact lookup; every other RPC is the month's usage.
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: async (name: string, args: unknown) => {
      if (name !== "get_admin_account") return mocks.rpc(name, args);
      const account = await mocks.lookup(args);
      return {
        data: account
          ? [{
              user_id: account.userId, email: account.email, name: account.name, email_confirmed: account.emailConfirmed,
              acquisition_source: account.acquisition?.source ?? null, acquisition_source_detail: account.acquisition?.detail ?? null,
            }]
          : [],
        error: null,
      };
    },
    auth: { admin: { listUsers: mocks.listUsers, getUserById: mocks.getUserById } },
  }),
}));
vi.mock("@/lib/server/billing-accounts", () => ({ activeAdminOverride: () => "cloud" }));

const { GET, POST } = await import("@/app/api/admin/users/route");
const { GET: overview } = await import("@/app/api/admin/overview/route");
const userId = "11111111-1111-4111-8111-111111111111";
const account = { userId, name: "Support fixture", email: "support@example.test", emailConfirmed: true };
const request = (method: string, body?: unknown, suffix = "") => new NextRequest(`https://minddy.app/api/admin/users${suffix}`, {
  method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
});

beforeEach(() => {
  vi.clearAllMocks();
  managedAi.enabled = true;
  managedAi.selfHosted = false;
  managedAi.shared = "cloud_plan";
  mocks.usagePlan.mockResolvedValue(null);
  mocks.auth.mockResolvedValue({ ok: true, user: { id: "admin" }, claims: { aal: "aal2" } });
  mocks.admin.mockResolvedValue(true);
  mocks.lookup.mockResolvedValue(account);
  mocks.rpc.mockResolvedValue({ data: { total_cost: "12.5" }, error: null });
  mocks.listUsers.mockResolvedValue({ data: { users: [{ id: "first" }], total: 42 }, error: null });
  mocks.getUserById.mockResolvedValue({ data: { user: { id: userId, email: "support@example.test", app_metadata: {} } }, error: null });
  mocks.usage.mockResolvedValue({
    usedUsd: 4, billing: {
      planId: "cloud", source: "admin_override", plan: { includedUsageUsd: 20 },
      account: { admin_override_note: "Support credit", admin_override_expires_at: "2027-01-01T00:00:00Z", stripe_plan_id: "cloud", stripe_subscription_status: "active", email: "private@example.test", stripe_customer_id: "private-stripe-id" },
    },
  });
});

describe("admin support routes", () => {
  it("looks up a normalised exact address without reading billing or usage", async () => {
    const response = await POST(request("POST", { email: " SUPPORT@EXAMPLE.TEST " }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ account });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.lookup).toHaveBeenCalledWith({ p_email: "support@example.test", p_user_id: null });
    expect(mocks.usage).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("returns how the account heard about minddy when it answered", async () => {
    const answered = { ...account, acquisition: { source: "other", detail: "Product Hunt" } };
    mocks.lookup.mockResolvedValueOnce(answered);
    expect(await (await POST(request("POST", { email: "support@example.test" }))).json()).toEqual({ account: answered });
  });

  it.each([null, {}, { email: "" }, { email: "support" }, { email: "%" }, { email: ["support@example.test"] }])("rejects directory or partial lookup input %j", async (body) => {
    expect((await POST(request("POST", body))).status).toBe(400);
    expect(mocks.lookup).not.toHaveBeenCalled();
  });

  it("returns no account for an unknown address", async () => {
    mocks.lookup.mockResolvedValueOnce(null);
    expect(await (await POST(request("POST", { email: "missing@example.test" }))).json()).toEqual({ account: null });
  });

  it("reads only billing and quota details for a selected account", async () => {
    const response = await GET(request("GET", undefined, `?userId=${userId}`));
    const { user } = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.lookup).toHaveBeenCalledWith({ p_email: null, p_user_id: userId });
    expect(mocks.usage).toHaveBeenCalledWith(userId);
    expect(user).toEqual({ ...account, administrator: { role: false, allowlisted: true }, billing: {
      planId: "cloud", source: "admin_override", override: "cloud", overrideNote: "Support credit", overrideExpiresAt: "2027-01-01T00:00:00Z", stripePlanId: "cloud", stripeStatus: "active",
    }, usage: { budgetUsd: 20, spentUsd: 4, spentMonthUsd: 12.5, blocked: false } });
    expect(JSON.stringify(user)).not.toMatch(/private|onboarding|projects|issues|lastActivity|lastSignIn|internal/);
  });

  it("flags an account over its budget as blocked only where managed AI enforces it", async () => {
    mocks.usage.mockResolvedValue({ usedUsd: 25, billing: { planId: "cloud", source: "admin_override", plan: { includedUsageUsd: 20 }, account: null } });
    const blockedOf = async () => (await (await GET(request("GET", undefined, `?userId=${userId}`))).json()).user.usage.blocked;
    expect(await blockedOf()).toBe(true);
    managedAi.enabled = false;
    expect(await blockedOf()).toBe(false);
  });

  it("measures a self-hosted account against its usage plan, or not at all (MIN-864)", async () => {
    managedAi.enabled = false;
    managedAi.selfHosted = true;
    managedAi.shared = "instance";
    const usageOf = async () => (await (await GET(request("GET", undefined, `?userId=${userId}`))).json()).user;
    expect(await usageOf()).toMatchObject({ usagePlanId: null, usage: { budgetUsd: null, blocked: false } });
    mocks.usagePlan.mockResolvedValue({ id: "plan-1", name: "Test", aiAccess: true, monthlyCapUsd: 4 });
    expect(await usageOf()).toMatchObject({ usagePlanId: "plan-1", usage: { budgetUsd: 4, spentUsd: 4, blocked: true } });
    mocks.usagePlan.mockResolvedValue({ id: "plan-2", name: "Guests", aiAccess: false, monthlyCapUsd: null });
    expect(await usageOf()).toMatchObject({ usagePlanId: "plan-2", usage: { budgetUsd: 0, blocked: true } });
    mocks.usagePlan.mockRejectedValue(new Error("database unreachable"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const unreadable = await usageOf();
    expect(unreadable.usage).toMatchObject({ budgetUsd: null, blocked: false });
    expect(unreadable).not.toHaveProperty("usagePlanId");
  });

  it.each(["", "?search=support@example.test", "?userId=invalid"])("rejects the previous directory API %s", async (suffix) => {
    expect((await GET(request("GET", undefined, suffix))).status).toBe(400);
    expect(mocks.lookup).not.toHaveBeenCalled();
  });

  it("does not calculate usage for a deleted or missing account", async () => {
    mocks.lookup.mockResolvedValueOnce(null);
    expect((await GET(request("GET", undefined, `?userId=${userId}`))).status).toBe(404);
    expect(mocks.usage).not.toHaveBeenCalled();
  });

  it.each(["billing", "month", "lookup"])("does not fabricate balances after a %s failure", async (dependency) => {
    if (dependency === "billing") mocks.usage.mockRejectedValueOnce(new Error("Billing failed"));
    if (dependency === "month") mocks.rpc.mockResolvedValueOnce({ error: { message: "Unavailable" } });
    if (dependency === "lookup") mocks.lookup.mockRejectedValueOnce(new Error("Unavailable"));
    const response = await GET(request("GET", undefined, `?userId=${userId}`));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Query failed" });
  });

  it.each([GET, POST])("rechecks admin authorization before any account operation", async (handler) => {
    mocks.admin.mockResolvedValueOnce(false);
    expect((await handler(request("POST", { email: account.email, userId }))).status).toBe(403);
    expect(mocks.lookup).not.toHaveBeenCalled();
    expect(mocks.usage).not.toHaveBeenCalled();
  });

  it("preserves an authentication denial before the admin check", async () => {
    mocks.auth.mockResolvedValueOnce({ ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) });
    expect((await POST(request("POST", { email: account.email }))).status).toBe(401);
    expect(mocks.admin).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/overview (MIN-829)", () => {
  it("counts accounts from a one-row page, without listing them", async () => {
    const response = await overview(request("GET"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ totalAccounts: 42 });
    expect(mocks.listUsers).toHaveBeenCalledWith({ page: 1, perPage: 1 });
  });

  it("forbids a non-admin", async () => {
    mocks.admin.mockResolvedValueOnce(false);
    expect((await overview(request("GET"))).status).toBe(403);
    expect(mocks.listUsers).not.toHaveBeenCalled();
  });
});
