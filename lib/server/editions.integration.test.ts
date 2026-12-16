import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const edition = process.env.MINDDY_TEST_EDITION;
const byok = process.env.MINDDY_TEST_BYOK === "1";
const expectBilling = process.env.MINDDY_TEST_EXPECT_BILLING === "1";
const expectAi = process.env.MINDDY_TEST_EXPECT_AI === "1";
// A self-hosted instance whose operator set OPENROUTER_API_KEY (MIN-860).
const expectInstanceAi = process.env.MINDDY_TEST_EXPECT_INSTANCE_AI === "1";

const getResolvedBilling = vi.fn(async (userId: string) => ({
  plan: {
    id: "free",
    allowAgents: userId !== "entitlement-user-id",
    includedUsageUsd: 0,
    maxProjects: 0,
    maxIssuesPerProject: 0,
    maxMembersPerProject: 0,
  },
}));
const getUserUsage = vi.fn(async () => ({
  usedUsd: 0,
  byFeature: {},
  period: { start: "2026-08-01T00:00:00.000Z", end: "2026-09-01T00:00:00.000Z" },
}));

vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling,
  upsertBillingAccount: vi.fn(),
  findUserIdForStripeIdentifiers: vi.fn(),
  syncSubscriptionToBillingAccount: vi.fn(),
}));
vi.mock("@/lib/server/usage", () => ({
  getUserUsage,
  hasUsageBudget: vi.fn(async () => false),
}));
vi.mock("@/lib/server/agent/model", () => ({
  getUserByok: vi.fn(async () => byok
    ? {
        provider: "openrouter",
        apiKey: "fake-operator-byok-key",
        baseUrl: "https://openrouter.ai/api/v1",
        featureModels: {},
      }
    : null),
  userHasByokKey: vi.fn(async () => byok),
  resolveProviderDefaultModel: vi.fn(async () => null),
}));
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: vi.fn(async (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, "fake/model"])),
  ),
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ maybeSingle: vi.fn(async () => ({ data: null, error: null })) })),
      })),
    })),
  })),
}));
// Per-account keys (MIN-761) are issued through OpenRouter's management API,
// which this matrix never reaches: the account key is a fixed fake.
vi.mock("@/lib/server/managed-ai-key", () => ({
  resolveUserAiKey: vi.fn(async () => "fake-minddy-account-key"),
  resolvePublicAiKey: vi.fn(async () => "fake-minddy-public-key"),
  reconcileUserAiKey: vi.fn(async () => {}),
}));
vi.mock("@/lib/server/posthog", () => ({
  captureServerEventAfter: () => {},
  captureServerEvent: vi.fn(),
  identifyServerUser: vi.fn(),
}));

const { resolveCapabilities } = await import("@/lib/capabilities");
const { managedServices } = await import("@/lib/managed-services");
const { ensureAgentsAllowed } = await import("@/lib/server/entitlements");
const { isStripeConfigured } = await import("@/lib/server/stripe");
const { POST: stripeWebhook } = await import("@/app/api/stripe/webhook/route");
const { resolveAiRuntime } = await import("@/lib/server/ai-runtime");

const matrix = edition ? describe : describe.skip;

matrix(`edition matrix: ${edition ?? "no fixture"}`, () => {
  it("resolves services and clearly announces partial capabilities", () => {
    expect(managedServices()).toMatchObject({
      billing: expectBilling,
      ai: expectAi,
      forge: false,
    });

    const capabilities = resolveCapabilities(process.env);
    expect(capabilities.managedBilling.configured).toBe(expectBilling);
    expect(capabilities.managedAi.configured).toBe(expectAi);
    // The instance AI is never Cloud's plan AI: no quota, billing or Cloud key.
    expect(managedServices().sharedAi).toBe(expectAi ? "cloud_plan" : expectInstanceAi ? "instance" : null);
    expect(capabilities.instanceAi.configured).toBe(expectInstanceAi);

    // The managed-forge fixture is a SELF-HOSTED instance using the relay:
    // it operates no managed service itself, but its git providers are
    // announced as served by the relay, never by a local app variable.
    if (edition === "managed-forge") {
      for (const id of ["github", "gitlab"] as const) {
        expect(capabilities[id]).toMatchObject({
          requirement: "replaceable",
          state: "ready",
          configured: true,
        });
        expect(capabilities[id].diagnostic).toContain("managed forge relay");
      }
    }

    const partial = process.env.MINDDY_TEST_PARTIAL;
    if (partial === "billing") {
      expect(capabilities.managedBilling).toMatchObject({ state: "incomplete" });
      expect(capabilities.managedBilling.missing).toContain("STRIPE_WEBHOOK_SECRET");
    }
    if (partial === "ai") {
      expect(capabilities.managedAi).toMatchObject({
        state: "incomplete",
        missing: ["OPENROUTER_API_KEY"],
      });
    }
  });

  it("applique les gardes de plan uniquement au billing Cloud", async () => {
    getResolvedBilling.mockClear();
    if (expectBilling) {
      await expect(ensureAgentsAllowed("entitlement-user-id")).rejects.toMatchObject({
        name: "PlanLimitError",
      });
      expect(getResolvedBilling).toHaveBeenCalledWith("entitlement-user-id");
    } else {
      await expect(ensureAgentsAllowed("entitlement-user-id")).resolves.toBeUndefined();
      expect(getResolvedBilling).not.toHaveBeenCalled();
    }
  });

  it("enables Stripe and its webhook only with the complete Cloud configuration", async () => {
    expect(isStripeConfigured()).toBe(expectBilling);
    const response = await stripeWebhook(new Request("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "invalid" },
    }) as Parameters<typeof stripeWebhook>[0]);
    // 400 means the active webhook checked the signature; 503 that it is unavailable.
    expect(response.status).toBe(expectBilling ? 400 : 503);
  });

  it("chooses the right AI payer without falling back to the platform key", async () => {
    const runtime = resolveAiRuntime({ userId: "fake-user-id", modelKey: "assistant_model" });
    if (byok) {
      await expect(runtime).resolves.toMatchObject({
        mode: "byok",
        apiKey: "fake-operator-byok-key",
      });
    } else if (expectAi) {
      // Billed Cloud calls pay with the account's own capped key, never
      // with the shared platform key.
      await expect(runtime).resolves.toMatchObject({
        mode: "platform",
        apiKey: expectBilling ? "fake-minddy-account-key" : "fake-minddy-platform-key",
      });
    } else if (expectInstanceAi) {
      // The instance AI pays with the operator's own key, never a Cloud one.
      await expect(runtime).resolves.toMatchObject({
        mode: "platform",
        apiKey: "fake-instance-ai-key",
      });
    } else {
      await expect(runtime).rejects.toMatchObject({ name: "ManagedAiUnavailableError" });
    }
  });

});
