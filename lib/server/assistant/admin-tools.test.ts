import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Numo's instance administration (MIN-829): only an administrator session
 * earns the tools, the session is re-verified before every call, and the
 * writes go through the same checks as the admin screen.
 */

const h = vi.hoisted(() => ({
  isAdminUser: vi.fn(),
  checkAiConfigValue: vi.fn(),
  writeAiConfigValue: vi.fn(),
  readAiConfigValues: vi.fn(),
  fetchAdminAccount: vi.fn(),
  fetchAdminUserDetails: vi.fn(),
  setAdminPlanOverride: vi.fn(),
  importAiConfigFile: vi.fn(),
  readAttachment: vi.fn(),
  getFinanceSummary: vi.fn(),
  usagePlansSupported: vi.fn(),
  getUsagePlansState: vi.fn(),
  assignUsagePlan: vi.fn(),
}));

vi.mock("@/lib/server/admin", async (original) => ({
  ...await original<typeof import("@/lib/server/admin")>(),
  isAdminUser: h.isAdminUser,
}));
vi.mock("@/lib/server/admin-model-config", () => ({
  checkAiConfigValue: h.checkAiConfigValue,
  writeAiConfigValue: h.writeAiConfigValue,
  readAiConfigValues: h.readAiConfigValues,
  importAiConfigFile: h.importAiConfigFile,
}));
vi.mock("@/lib/server/finance", () => ({ getFinanceSummary: h.getFinanceSummary }));
vi.mock("@/lib/server/instance-usage-plans", () => ({
  instanceUsagePlansSupported: h.usagePlansSupported,
  getInstanceUsagePlansState: h.getUsagePlansState,
  assignInstanceUsagePlan: h.assignUsagePlan,
}));
vi.mock("./conversation-attachments", () => ({ readConversationAttachmentText: h.readAttachment }));
vi.mock("@/lib/server/admin-users", () => ({
  fetchAdminAccount: h.fetchAdminAccount,
  fetchAdminUserDetails: h.fetchAdminUserDetails,
  setAdminPlanOverride: h.setAdminPlanOverride,
}));

const { adminGrantForRequest, executeAdminTool } = await import("./admin-tools");

const USER = "82900000-0000-4000-8000-000000000001";
const SESSION = "82900000-0000-4000-8000-000000000002";
const PLAN = "86400000-0000-4000-8000-0000000000b1";
const grant = { sessionId: SESSION, aal: "aal2" as const, amr: [{ method: "totp", timestamp: 1 }] };
const admin = { id: USER, email: "admin@example.test", app_metadata: { role: "admin" } };
const claims = { sub: USER, aal: "aal2", session_id: SESSION, amr: grant.amr };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ADMIN_EMAILS", "");
  h.isAdminUser.mockResolvedValue(true);
  h.checkAiConfigValue.mockResolvedValue({ ok: true, value: "x" });
  h.writeAiConfigValue.mockImplementation(async (key: string, value: string) => ({ ok: true, key, value, released: [] }));
  h.fetchAdminAccount.mockResolvedValue({ userId: USER, name: "Support", email: "s@example.test", emailConfirmed: true });
  h.usagePlansSupported.mockReturnValue(true);
});

describe("adminGrantForRequest", () => {
  it("grants the session an administrator chats from", async () => {
    await expect(adminGrantForRequest(admin, claims)).resolves.toEqual(grant);
    expect(h.isAdminUser).toHaveBeenCalledWith(admin, claims);
  });

  it("never runs the live lookup for a member who is not an administrator", async () => {
    const member = { id: USER, email: "member@example.test", app_metadata: {} };
    await expect(adminGrantForRequest(member, claims)).resolves.toBeNull();
    expect(h.isAdminUser).not.toHaveBeenCalled();
  });

  it("refuses a session without two-factor authentication", async () => {
    await expect(adminGrantForRequest(admin, { ...claims, aal: "aal1" })).resolves.toBeNull();
    expect(h.isAdminUser).not.toHaveBeenCalled();
  });

  it("refuses when the live check fails", async () => {
    h.isAdminUser.mockResolvedValue(false);
    await expect(adminGrantForRequest(admin, claims)).resolves.toBeNull();
  });
});

describe("executeAdminTool", () => {
  it("refuses without a grant, before reading anything", async () => {
    const result = await executeAdminTool("admin_get_account", { user_id: USER }, { userId: USER });
    expect(result.success).toBe(false);
    expect(h.isAdminUser).not.toHaveBeenCalled();
    expect(h.fetchAdminUserDetails).not.toHaveBeenCalled();
  });

  it("re-verifies the recorded session on every call", async () => {
    h.isAdminUser.mockResolvedValueOnce(false);
    const result = await executeAdminTool("admin_set_account_plan", { user_id: USER, plan_id: "cloud" }, { userId: USER, adminGrant: grant });
    expect(result.success).toBe(false);
    expect(h.isAdminUser).toHaveBeenCalledWith(
      { id: USER },
      { sub: USER, aal: "aal2", session_id: SESSION, amr: grant.amr },
    );
    expect(h.setAdminPlanOverride).not.toHaveBeenCalled();
  });

  it("writes no model setting when one of them is refused", async () => {
    h.checkAiConfigValue
      .mockResolvedValueOnce({ ok: true, value: "openai/gpt-5-mini" })
      .mockResolvedValueOnce({ ok: false, status: 400, error: "Model is not a decision model" });
    const result = await executeAdminTool(
      "admin_update_instance_models",
      { changes: [{ key: "category_automations_model", value: "openai/gpt-5-mini" }, { key: "jev_model", value: "openai/gpt-5" }] },
      { userId: USER, adminGrant: grant },
    );
    expect(result.success).toBe(false);
    expect(h.writeAiConfigValue).not.toHaveBeenCalled();
  });

  it("applies checked model changes", async () => {
    const result = await executeAdminTool(
      "admin_update_instance_models",
      { changes: [{ key: "category_automations_model", value: "openai/gpt-5-mini" }] },
      { userId: USER, adminGrant: grant },
    );
    expect(result.success).toBe(true);
    expect(h.writeAiConfigValue).toHaveBeenCalledWith("category_automations_model", "openai/gpt-5-mini", expect.anything());
  });

  it("writes a role's provider before its model, checking the model against it (MIN-852)", async () => {
    const result = await executeAdminTool(
      "admin_update_instance_models",
      { changes: [{ key: "llm_model_light", value: "gpt-5.2-mini" }, { key: "llm_provider", value: "openai" }] },
      { userId: USER, adminGrant: grant },
    );
    expect(result.success).toBe(true);
    const pending = { llm_model_light: "gpt-5.2-mini", llm_provider: "openai" };
    expect(h.checkAiConfigValue).toHaveBeenCalledWith("llm_model_light", "gpt-5.2-mini", { pending });
    expect(h.writeAiConfigValue.mock.calls.map(([key]) => key)).toEqual(["llm_provider", "llm_model_light"]);
  });

  it("finds an account only by its complete address", async () => {
    const partial = await executeAdminTool("admin_find_account", { email: "support" }, { userId: USER, adminGrant: grant });
    expect(partial.success).toBe(false);
    expect(h.fetchAdminAccount).not.toHaveBeenCalled();
    await executeAdminTool("admin_find_account", { email: " S@Example.test " }, { userId: USER, adminGrant: grant });
    expect(h.fetchAdminAccount).toHaveBeenCalledWith({ email: "s@example.test" });
  });

  it("refuses an unknown plan or duration before writing", async () => {
    const plan = await executeAdminTool("admin_set_account_plan", { user_id: USER, plan_id: "enterprise" }, { userId: USER, adminGrant: grant });
    const duration = await executeAdminTool("admin_set_account_plan", { user_id: USER, plan_id: "cloud", duration: "2w" }, { userId: USER, adminGrant: grant });
    expect(plan.success).toBe(false);
    expect(duration.success).toBe(false);
    expect(h.setAdminPlanOverride).not.toHaveBeenCalled();
  });

  it("imports the configuration file attached to the conversation, like the Import button", async () => {
    h.readAttachment.mockResolvedValue({ fileName: "models.json", text: '{"format":"minddy.instance-models","version":1}' });
    h.importAiConfigFile.mockResolvedValue({ ok: true, applied: false, changes: [], ignored: [], upgraded: false });
    const ctx = { userId: USER, adminGrant: grant, supabase: {}, service: {}, conversationId: "c1" } as never;
    const result = await executeAdminTool("admin_import_instance_models", { attachment_id: "m1:0", apply: false }, ctx);
    expect(result.success).toBe(true);
    expect(h.readAttachment).toHaveBeenCalledWith(ctx, "m1:0", expect.any(Number));
    expect(h.importAiConfigFile).toHaveBeenCalledWith('{"format":"minddy.instance-models","version":1}', false);
  });

  it("reads the costs like the Costs tab, filters and previous period included", async () => {
    const row = (day: string, feature: string, model: string, costUsd: number) => ({
      day, feature, model, costUsd, calls: 2, promptTokens: 100, completionTokens: 50, cachedTokens: 25,
    });
    h.getFinanceSummary.mockResolvedValue({
      windowDays: 2,
      windowStartDay: "2026-10-28",
      fetchedAt: "2026-10-29T12:00:00.000Z",
      breakdown: [
        row("2026-10-26", "numo_chat", "a/x", 1),
        row("2026-10-28", "numo_chat", "a/x", 3),
        row("2026-10-29", "smart_fill", "b/y", 1),
        row("2026-10-29", "numo_chat", "c/z", 5),
      ],
    });
    const result = await executeAdminTool("admin_get_costs", { days: 2, model: "a/x" }, { userId: USER, adminGrant: grant });
    expect(h.getFinanceSummary).toHaveBeenCalledWith({ days: 2 });
    expect(result.success).toBe(true);
    const costs = result.result as {
      totals: { spend_usd: number; requests: number };
      change_vs_previous: { spend: number };
      top_models: Array<{ model: string; spend_usd: number }>;
      by_family: Array<{ family: string; spend_usd: number }>;
      spend_per_day_usd: Array<{ day: string; spend: number }>;
    };
    // The other models are filtered out; the previous period held $1.
    expect(costs.totals).toMatchObject({ spend_usd: 3, requests: 2 });
    expect(costs.change_vs_previous.spend).toBe(2);
    expect(costs.top_models).toEqual([expect.objectContaining({ model: "a/x", spend_usd: 3 })]);
    expect(costs.by_family.map((entry) => entry.family)).toEqual(["numo"]);
    expect(costs.spend_per_day_usd).toEqual([{ day: "2026-10-28", spend: 3 }, { day: "2026-10-29", spend: 0 }]);
  });

  it("splits the costs by provider and counts the calls without a known price (MIN-852)", async () => {
    const row = (provider: string, costUsd: number, unknownCostCalls = 0) => ({
      day: "2026-10-29", feature: "numo_chat", model: provider === "openai" ? "gpt-5.2" : "a/x", provider, costUsd,
      calls: 2, promptTokens: 100, completionTokens: 50, cachedTokens: 0, unknownCostCalls, computedCostCalls: 0,
    });
    h.getFinanceSummary.mockResolvedValue({
      windowDays: 2,
      windowStartDay: "2026-10-28",
      fetchedAt: "2026-10-29T12:00:00.000Z",
      breakdown: [row("openrouter", 3), row("openai", 1, 2)],
    });
    const all = await executeAdminTool("admin_get_costs", { days: 2 }, { userId: USER, adminGrant: grant });
    const costs = all.result as {
      totals: { unknown_cost_requests: number };
      by_provider: Array<{ provider: string; spend_usd: number }>;
    };
    expect(costs.totals.unknown_cost_requests).toBe(2);
    expect(costs.by_provider.map((entry) => [entry.provider, entry.spend_usd])).toEqual([["openrouter", 3], ["openai", 1]]);
    const openai = await executeAdminTool("admin_get_costs", { days: 2, provider: "openai" }, { userId: USER, adminGrant: grant });
    expect((openai.result as { totals: { spend_usd: number } }).totals.spend_usd).toBe(1);
  });

  it("never reads the costs without a live administrator session", async () => {
    h.isAdminUser.mockResolvedValueOnce(false);
    const result = await executeAdminTool("admin_get_costs", {}, { userId: USER, adminGrant: grant });
    expect(result.success).toBe(false);
    expect(h.getFinanceSummary).not.toHaveBeenCalled();
  });

  it("gifts a plan through the support write", async () => {
    h.setAdminPlanOverride.mockResolvedValue({ userId: USER, planId: "cloud" });
    const result = await executeAdminTool(
      "admin_set_account_plan",
      { user_id: USER, plan_id: "cloud", duration: "1m", note: "Support credit" },
      { userId: USER, adminGrant: grant },
    );
    expect(result.success).toBe(true);
    expect(h.setAdminPlanOverride).toHaveBeenCalledWith({ userId: USER, planId: "cloud", duration: "1m", note: "Support credit" });
  });

  it("reads the usage plans of a self-hosted instance (MIN-864)", async () => {
    h.getUsagePlansState.mockResolvedValue({
      plans: [{ id: PLAN, name: "Test", aiAccess: true, monthlyCapUsd: 0.05, members: 3, createdAt: "", updatedAt: "" }],
      newAccountPlanId: PLAN,
    });
    const result = await executeAdminTool("admin_get_usage_plans", {}, { userId: USER, adminGrant: grant });
    expect(result).toEqual({
      success: true,
      result: {
        currency: "USD",
        plans: [{ id: PLAN, name: "Test", ai_access: true, monthly_cap_usd: 0.05, accounts: 3 }],
        new_accounts_plan_id: PLAN,
      },
    });
  });

  it("gives one account a usage plan in the administrator's name", async () => {
    h.assignUsagePlan.mockResolvedValue({ id: PLAN, name: "Test" });
    const result = await executeAdminTool("admin_set_usage_plan", { user_id: USER, plan_id: PLAN }, { userId: USER, adminGrant: grant });
    expect(result).toMatchObject({ success: true, result: { usage_plan: { id: PLAN, name: "Test" } } });
    expect(h.assignUsagePlan).toHaveBeenCalledWith({ userId: USER, planId: PLAN, actorId: USER });
  });

  it("refuses a malformed plan, an unknown account and minddy Cloud before writing", async () => {
    const run = (args: Record<string, unknown>) => executeAdminTool("admin_set_usage_plan", args, { userId: USER, adminGrant: grant });
    expect((await run({ user_id: USER, plan_id: "team" })).success).toBe(false);
    h.fetchAdminAccount.mockResolvedValueOnce(null);
    expect((await run({ user_id: USER, plan_id: null })).success).toBe(false);
    h.usagePlansSupported.mockReturnValue(false);
    expect((await run({ user_id: USER, plan_id: null })).success).toBe(false);
    expect((await executeAdminTool("admin_get_usage_plans", {}, { userId: USER, adminGrant: grant })).success).toBe(false);
    expect(h.assignUsagePlan).not.toHaveBeenCalled();
  });

  it("filters the costs by usage plan", async () => {
    h.getFinanceSummary.mockResolvedValue({ windowDays: 2, windowStartDay: "2026-10-28", fetchedAt: "", breakdown: [] });
    const result = await executeAdminTool("admin_get_costs", { days: 2, usage_plan: "none" }, { userId: USER, adminGrant: grant });
    expect(h.getFinanceSummary).toHaveBeenCalledWith({ days: 2, usagePlan: "none" });
    expect((result.result as { filters: { usage_plan: string } }).filters.usage_plan).toBe("none");
    expect((await executeAdminTool("admin_get_costs", { usage_plan: "team" }, { userId: USER, adminGrant: grant })).success).toBe(false);
  });
});
