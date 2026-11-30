import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  billing: {
    planId: "cloud",
    plan: { id: "cloud" },
    source: "admin_override" as "admin_override" | "stripe",
    stripeConfigured: true,
    account: {
      admin_override_expires_at: "2026-09-29T12:00:00.000Z",
      stripe_plan_id: "cloud",
      stripe_subscription_status: "active",
      stripe_subscription_id: "sub_123",
      stripe_cancel_at_period_end: false,
      stripe_current_period_end: "2026-09-10T12:00:00.000Z",
    },
  },
}));

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1" } }),
  getAuthedUserAlongside: async (_request: unknown, alongside: (verified: { user: { id: string } }) => Promise<unknown>) => ({
    ok: true,
    user: { id: "user-1" },
    alongside: await alongside({ user: { id: "user-1" } }).then((value) => ({ value }), (error: unknown) => ({ error })),
  }),
}));

vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: async () => mocks.billing,
  readBillingAccountRow: async () => null,
  resolveBasePlanFromBillingAccount: (account: {
    stripe_plan_id: "free" | "cloud" | null;
    stripe_subscription_status: string | null;
  }) => ({
    planId:
      account.stripe_subscription_status === "active"
        ? (account.stripe_plan_id ?? "free")
        : "free",
    source: account.stripe_subscription_status === "active" ? "stripe" : "default",
  }),
}));

vi.mock("@/lib/managed-services", () => ({
  managedServices: () => ({ billing: true, ai: true }),
}));

const STRIPE_PRICES = {
  free: { month: 0, year: 0 },
  go: { month: 9, year: 99 },
  pro: { month: 24, year: 264 },
};

vi.mock("@/lib/server/plan-prices", () => ({
  getPlanPrices: async () => STRIPE_PRICES,
}));

const { GET } = await import("@/app/api/billing/route");

describe("GET /api/billing", () => {
  beforeEach(() => {
    mocks.billing.source = "admin_override";
  });

  it("returns the active override deadline and underlying plan", async () => {
    const response = await GET(new NextRequest("https://minddy.app/api/billing"));

    expect(await response.json()).toMatchObject({
      planId: "cloud",
      source: "admin_override",
      adminOverride: {
        expiresAt: "2026-09-29T12:00:00.000Z",
        basePlanId: "cloud",
      },
      subscription: {
        cancelAtPeriodEnd: false,
        currentPeriodEnd: "2026-09-10T12:00:00.000Z",
      },
    });
  });

  it("omits override details when the effective plan has another source", async () => {
    mocks.billing.source = "stripe";

    const response = await GET(new NextRequest("https://minddy.app/api/billing"));

    expect((await response.json()).adminOverride).toBeNull();
  });

  it("returns the plan prices read from Stripe, for the plan cards to display", async () => {
    const response = await GET(new NextRequest("https://minddy.app/api/billing"));

    expect((await response.json()).planPrices).toEqual(STRIPE_PRICES);
  });
});
