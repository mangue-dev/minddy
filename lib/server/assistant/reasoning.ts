import "server-only";

import { getAppConfigValues } from "@/lib/server/app-config";
import { isReasoningLevel, toReasoningLevel, type ReasoningLevel } from "@/lib/agent-reasoning";
import { aiModelFallback, legacyKeysOf } from "@/lib/ai-model-config";
import { AI_TIER_REASONING_KEYS, AUTO_DEFAULT_TIER, byokTierReasoningKey, type AiTaskTier } from "@/lib/ai-router";

/**
 * The instance's reasoning level for a task tier (MIN-1097), which Numo's
 * turns of that tier run at: the tier's own level, then the single level of
 * MIN-954, then the built-in default.
 */
export async function getAssistantReasoningLevel(tier: AiTaskTier = AUTO_DEFAULT_TIER): Promise<ReasoningLevel> {
  const key = AI_TIER_REASONING_KEYS[tier];
  const keys = [key, ...legacyKeysOf(key)];
  const values = await getAppConfigValues(keys);
  const configured = keys.map((row) => values[row]?.trim()).find(Boolean);
  return toReasoningLevel(configured || aiModelFallback(key));
}

/**
 * The reasoning level the administrator set for a personal-key provider's
 * tier (MIN-1097), or null when none is set: the member's turns of that tier
 * then follow the instance's level. Providers without known levels have no
 * such setting.
 */
export async function getByokDefaultReasoningLevel(
  provider: string,
  tier: AiTaskTier = AUTO_DEFAULT_TIER,
): Promise<ReasoningLevel | null> {
  const key = byokTierReasoningKey(provider, tier);
  const value = (await getAppConfigValues([key]))[key]?.trim();
  return isReasoningLevel(value) ? value : null;
}
