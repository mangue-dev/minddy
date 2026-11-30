import "server-only";

import {
  BILLING_PLANS,
  defaultPlanPrices,
  type BillingInterval,
  type PlanPrices,
} from "@/lib/billing-plans";
import {
  fetchStripePrice,
  getStripePriceIdForPlan,
  isStripeConfigured,
  type StripePrice,
} from "@/lib/server/stripe";

/**
 * The plan prices the interface displays, read from Stripe.
 *
 * Stripe charges the amount of its own price object, so a figure written in
 * the code could only drift from it. Reading the four prices
 * (`STRIPE_PRICE_ID_*`) keeps the pricing cards, the structured data and the
 * Markdown pricing page on what a buyer actually pays, before tax.
 *
 * The defaults of lib/billing-plans.ts remain for an instance without managed
 * billing and for a Stripe outage: a pricing page must render either way.
 */

const FRESH_MS = 10 * 60 * 1000;
/** A failed read is retried sooner than a successful one is refreshed. */
const RETRY_MS = 60 * 1000;

let cached: { prices: PlanPrices; expiresAt: number } | null = null;
let inflight: Promise<PlanPrices> | null = null;

/** The before-tax amount in EUR, or null when the price cannot be displayed as one. */
function displayAmountEur(price: StripePrice, interval: BillingInterval): number | null {
  if (price.currency !== "eur" || price.unit_amount === null) return null;
  if (price.recurring?.interval !== interval || price.recurring.interval_count !== 1) {
    return null;
  }
  return price.unit_amount / 100;
}

async function readStripePrices(): Promise<PlanPrices> {
  const prices = defaultPlanPrices();
  const reads: Promise<void>[] = [];
  for (const plan of BILLING_PLANS) {
    for (const interval of ["month", "year"] as const) {
      const priceId = getStripePriceIdForPlan(plan.id, interval);
      if (!priceId) continue;
      reads.push(
        fetchStripePrice(priceId).then((price) => {
          const amount = displayAmountEur(price, interval);
          if (amount === null) {
            throw new Error(
              `Stripe price ${price.id} is not a ${interval}ly EUR price with a fixed amount.`,
            );
          }
          prices[plan.id][interval] = amount;
        }),
      );
    }
  }
  await Promise.all(reads);
  return prices;
}

export async function getPlanPrices(): Promise<PlanPrices> {
  if (!isStripeConfigured()) return defaultPlanPrices();
  const now = Date.now();
  if (cached && cached.expiresAt > now) return cached.prices;
  if (inflight) return inflight;

  inflight = readStripePrices()
    .then((prices) => {
      cached = { prices, expiresAt: Date.now() + FRESH_MS };
      return prices;
    })
    .catch((error: unknown) => {
      console.error("[billing] plan prices unavailable:", (error as Error).message);
      // The last prices Stripe gave stay closer to the truth than the defaults.
      const prices = cached?.prices ?? defaultPlanPrices();
      cached = { prices, expiresAt: Date.now() + RETRY_MS };
      return prices;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Test seam: forget the cached prices. */
export function resetPlanPricesCache(): void {
  cached = null;
  inflight = null;
}
