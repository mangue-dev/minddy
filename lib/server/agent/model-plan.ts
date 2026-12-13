import "server-only";

import type { ModelPricing } from "@/lib/model-multiplier";
import { PRICING_BASELINE_CONFIG_KEY, stripModelSuffix } from "@/lib/ai-model-config";
import { resolveConfiguredModel } from "@/lib/server/model-config";
import { getOpenRouterModelInfo } from "./openrouter-index";
import { openRouterModelId } from "@/lib/instance-ai-providers";

/**
 * Minddy's default model price — the origin (×1) of the cost scale the model
 * picker displays. The model is the one the admin picked for Numo, read on
 * each call (behind the 60 s `app_config` cache) so a dashboard change moves
 * the scale without a deploy. A routing suffix typed in the id is dropped: the
 * index prices the bare model, and a model of another provider under its
 * OpenRouter id (MIN-852).
 *
 * The scale informs the choice and limits nothing: no plan caps the model an
 * account may pick, and the usage budget is the only ceiling.
 */
export async function getBaselinePricing(): Promise<ModelPricing | null> {
  const { model, provider } = await resolveConfiguredModel(PRICING_BASELINE_CONFIG_KEY);
  return (await getOpenRouterModelInfo(openRouterModelId(provider, stripModelSuffix(model))))?.pricing ?? null;
}
