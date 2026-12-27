import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { defaultPlanPrices } from "@/lib/billing-plans";
import { getPlanPrices, resetPlanPricesCache } from "./plan-prices";

/**
 * The displayed prices follow Stripe, which is what charges the buyer. These
 * cases cover the two ways that can go wrong: showing a figure Stripe does not
 * charge, and failing to render a pricing page when Stripe cannot answer.
 */

const fetchMock = vi.fn();

const STRIPE_PRICES: Record<string, { amount: number; interval: string; currency?: string; tax?: string }> = {
  price_cloud_month: { amount: 1440, interval: "month" },
  price_cloud_year: { amount: 14400, interval: "year" },
};

function answerFromStripe() {
  fetchMock.mockImplementation(async (url: URL) => {
    const id = url.pathname.split("/").pop() ?? "";
    const price = STRIPE_PRICES[id];
    return new Response(
      JSON.stringify({
        id,
        active: true,
        currency: price.currency ?? "eur",
        unit_amount: price.amount,
        tax_behavior: price.tax ?? "inclusive",
        recurring: { interval: price.interval, interval_count: 1 },
      }),
    );
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("MINDDY_EDITION", "cloud");
  vi.stubEnv("MINDDY_MANAGED_BILLING", "1");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_fixture");
  vi.stubEnv("STRIPE_PRICE_ID_CLOUD", "price_cloud_month");
  vi.stubEnv("STRIPE_PRICE_ID_CLOUD_YEARLY", "price_cloud_year");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  resetPlanPricesCache();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getPlanPrices", () => {
  it("returns the amounts of the configured Stripe prices, in euros", async () => {
    answerFromStripe();

    const prices = await getPlanPrices();

    expect(prices.cloud).toEqual({ month: 14.4, year: 144 });
    expect(prices.free).toEqual({ month: 0, year: 0 });
  });

  it("reads Stripe once while the prices are fresh, then again after they expire", async () => {
    answerFromStripe();

    await getPlanPrices();
    await getPlanPrices();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(11 * 60 * 1000);
    await getPlanPrices();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("falls back to the default prices when Stripe cannot be reached", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    expect(await getPlanPrices()).toEqual(defaultPlanPrices());
  });

  it("keeps the last Stripe prices through a later outage", async () => {
    answerFromStripe();
    await getPlanPrices();

    vi.advanceTimersByTime(11 * 60 * 1000);
    fetchMock.mockRejectedValue(new Error("network down"));

    expect((await getPlanPrices()).cloud).toEqual({ month: 14.4, year: 144 });
  });

  it("refuses a price it cannot display as a monthly or yearly EUR amount", async () => {
    STRIPE_PRICES.price_cloud_month.currency = "usd";
    answerFromStripe();

    try {
      expect(await getPlanPrices()).toEqual(defaultPlanPrices());
    } finally {
      delete STRIPE_PRICES.price_cloud_month.currency;
    }
  });

  it.each(["exclusive", "unspecified"])("never displays a price whose tax is %s", async (tax) => {
    Object.assign(STRIPE_PRICES.price_cloud_month, { amount: 1200, tax });
    answerFromStripe();

    try {
      expect((await getPlanPrices()).cloud.month).toBe(14.4);
    } finally {
      STRIPE_PRICES.price_cloud_month = { amount: 1440, interval: "month" };
    }
  });

  it.each([
    ["production", 1],
    ["development", 0],
  ])("reports a price it cannot display in %s %i time(s)", async (environment, reports) => {
    vi.stubEnv("NODE_ENV", environment);
    STRIPE_PRICES.price_cloud_month.currency = "usd";
    answerFromStripe();

    try {
      expect(await getPlanPrices()).toEqual(defaultPlanPrices());
      expect(console.error).toHaveBeenCalledTimes(reports);
    } finally {
      delete STRIPE_PRICES.price_cloud_month.currency;
    }
  });

  it("still reports an unreachable Stripe in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    fetchMock.mockRejectedValue(new Error("network down"));

    await getPlanPrices();
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("does not call Stripe on an instance without managed billing", async () => {
    vi.stubEnv("MINDDY_MANAGED_BILLING", "");

    expect(await getPlanPrices()).toEqual(defaultPlanPrices());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
