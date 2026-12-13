import "server-only";

import { openRouterModelId } from "@/lib/instance-ai-providers";
import { getOpenRouterModelInfo } from "@/lib/server/agent/openrouter-index";

/**
 * The cost of a call whose provider returns tokens but no price (MIN-852):
 * OpenAI and the other native providers of the instance AI. OpenRouter
 * returns the cost of each call itself (`usage.cost`).
 *
 * The prices come from the catalog OpenRouter publishes, which lists the
 * native providers' models under `<provider>/<model>` at their own price,
 * input, output and prompt cache apart. It is refreshed every hour with the
 * shared index (`openrouter-index.ts`), so no price table ships with the app
 * or goes stale in it. A model the catalog does not price has no cost
 * (`null`): the ledger keeps the call, and the Costs tab counts it as a call
 * of unknown cost rather than as a free one.
 */

export interface CallTokens {
  promptTokens: number | null;
  completionTokens: number | null;
  /** Prompt tokens read from the provider's cache; part of `promptTokens`. */
  cachedTokens: number | null;
  /** Prompt tokens written to the provider's cache; part of `promptTokens`. */
  cacheWriteTokens: number | null;
}

/** USD for these tokens at the published prices, or `null` when unknown. */
export async function computeCallCost(
  provider: string,
  model: string,
  tokens: CallTokens,
): Promise<number | null> {
  if (tokens.promptTokens == null && tokens.completionTokens == null) return null;
  const info = await getOpenRouterModelInfo(openRouterModelId(provider, model));
  if (!info?.pricing) return null;
  return costFromPrices(tokens, info.pricing, info.cachePricing);
}

/**
 * The arithmetic, apart for its tests. Cache reads and writes are priced at
 * their own rate when the catalog publishes one, at the input rate otherwise.
 */
export function costFromPrices(
  tokens: CallTokens,
  pricing: { inputUsdPerMTok: number; outputUsdPerMTok: number },
  cachePricing: { readUsdPerMTok: number; writeUsdPerMTok: number } | null,
): number {
  const prompt = tokens.promptTokens ?? 0;
  const cached = Math.min(tokens.cachedTokens ?? 0, prompt);
  const written = Math.min(tokens.cacheWriteTokens ?? 0, prompt - cached);
  const fresh = prompt - cached - written;
  const usd =
    fresh * pricing.inputUsdPerMTok +
    cached * (cachePricing?.readUsdPerMTok ?? pricing.inputUsdPerMTok) +
    written * (cachePricing?.writeUsdPerMTok ?? pricing.inputUsdPerMTok) +
    (tokens.completionTokens ?? 0) * pricing.outputUsdPerMTok;
  // The ledger stores six decimals (`numeric(12,6)`).
  return Math.round((usd / 1_000_000) * 1e6) / 1e6;
}
