import "server-only";
import { getServiceClient } from "@/lib/supabase-service";
import { DEFAULT_AGENT_PROVIDER } from "@/lib/agent-providers";
import { SHARED_AI_PROVIDER, type AiProviderChoice } from "@/lib/ai-surfaces";
import { resolveByokFeatureDefaultModel } from "@/lib/server/model-defaults";
import { getAiProviderOptions, getAiRoutes } from "@/lib/server/ai-routes";
import type { AiProviderOption } from "@/lib/ai-provider-options";
import { DatabaseOperationError } from "@/lib/server/failure-diagnostics";
import { isReasoningLevel, type ReasoningLevel } from "@/lib/agent-reasoning";
import { AI_TASK_TIERS, AUTO_DEFAULT_TIER, type AiTaskTier } from "@/lib/ai-router";
import { getAssistantReasoningLevel, getByokDefaultReasoningLevel } from "@/lib/server/assistant/reasoning";

/**
 * The columns of each task tier (MIN-1097). The standard tier keeps the
 * columns of the single model of MIN-954, which the previous release reads;
 * the migration copied that choice into the other two.
 */
const TIER_COLUMNS: Record<AiTaskTier, { model: string; reasoning: string }> = {
  light: { model: "light_model", reasoning: "light_reasoning_level" },
  standard: { model: "model", reasoning: "reasoning_level" },
  complex: { model: "complex_model", reasoning: "complex_reasoning_level" },
};
const PREFERENCE_COLUMNS = ["provider", ...AI_TASK_TIERS.flatMap((tier) =>
  [TIER_COLUMNS[tier].model, TIER_COLUMNS[tier].reasoning])].join(", ");

/**
 * Numo's account defaults (MIN-826): the provider is the route of Numo
 * conversations (`assistant_model`), and each personal provider keeps its own
 * default model, since every provider has its own model namespace. Since
 * MIN-954 the instance's provider takes no default model: rows saved under
 * `minddy` (or under `openrouter` before MIN-826) are no longer read for it.
 */
export async function getNumoDefaultModel(
  userId: string,
  provider: AiProviderChoice,
  tier: AiTaskTier = AUTO_DEFAULT_TIER,
): Promise<string | null> {
  return (await getNumoProviderPreference(userId, provider, tier)).model;
}

/** What the account chose for one provider's language model, for one tier. */
export interface NumoProviderPreference {
  model: string | null;
  /** Null follows the instance's reasoning level for the tier. */
  reasoningLevel: ReasoningLevel | null;
}

/** The account's model and reasoning level for one provider and one tier. */
export async function getNumoProviderPreference(
  userId: string,
  provider: AiProviderChoice,
  tier: AiTaskTier = AUTO_DEFAULT_TIER,
): Promise<NumoProviderPreference> {
  return (await getNumoProviderTiers(userId, provider))[tier];
}

/** The account's model and reasoning level of each tier, for one provider. */
export async function getNumoProviderTiers(
  userId: string,
  provider: AiProviderChoice,
): Promise<Record<AiTaskTier, NumoProviderPreference>> {
  const { data, error, status } = await getServiceClient().from("user_numo_preferences")
    .select(PREFERENCE_COLUMNS).eq("user_id", userId).in("provider", [provider]);
  if (error) throw new DatabaseOperationError("read_numo_preferences", error, status);
  const rows = (data ?? []) as unknown as Array<Record<string, string | null>>;
  const row = rows.find((entry) => entry.provider === provider);
  const tierOf = (tier: AiTaskTier): NumoProviderPreference => {
    const reasoning = row?.[TIER_COLUMNS[tier].reasoning];
    return {
      model: row?.[TIER_COLUMNS[tier].model] ?? null,
      reasoningLevel: isReasoningLevel(reasoning) ? reasoning : null,
    };
  };
  return { light: tierOf("light"), standard: tierOf("standard"), complex: tierOf("complex") };
}

/**
 * Whether the instance, not the account, sets Numo's model (MIN-954). On
 * Minddy Cloud, or on a self-hosted instance's own key, Numo runs the model
 * and reasoning level the administrator configured for `assistant_model`, as
 * Smart Assign and Smart Fill do. Only a personal key (BYOK) keeps the choice.
 */
export function numoModelIsInstanceDefined(provider: AiProviderChoice | null | undefined): boolean {
  return provider === SHARED_AI_PROVIDER;
}

/**
 * Numo's default provider: the route of the Numo usage, or `null` on an
 * instance without shared AI where no credential serves it yet (MIN-862).
 */
export async function getNumoProvider(userId: string): Promise<AiProviderChoice | null> {
  return (await getAiRoutes(userId)).assistant_model;
}

/** The model a provider runs for a tier when the account chose none. */
export function numoApplicationModel(
  provider: AiProviderChoice,
  tier: AiTaskTier = AUTO_DEFAULT_TIER,
): Promise<string | null> {
  return resolveByokFeatureDefaultModel(
    provider === SHARED_AI_PROVIDER ? DEFAULT_AGENT_PROVIDER : provider,
    "assistant_model",
    tier,
  );
}

/**
 * The reasoning level a provider's tier runs when the account chose none:
 * a personal key's provider default (MIN-1097), then the instance's level.
 * The instance's provider and an OpenRouter key follow the instance.
 */
async function numoApplicationReasoningLevel(
  provider: AiProviderChoice,
  tier: AiTaskTier,
): Promise<ReasoningLevel> {
  const byok = provider === SHARED_AI_PROVIDER || provider === "openrouter"
    ? null
    : await getByokDefaultReasoningLevel(provider, tier);
  return byok ?? await getAssistantReasoningLevel(tier);
}

/** One tier of the language model, as the account settings show it. */
export interface NumoTierPreference {
  /** Null while the instance sets the model, or when the account follows the default. */
  model: string | null;
  reasoning_level: ReasoningLevel | null;
  application_model: string | null;
  /**
   * The level a null `reasoning_level` runs at: the administrator's default
   * for the provider's tier, then the instance's level for the tier.
   */
  application_reasoning_level: ReasoningLevel;
}

export interface NumoPreferences {
  /** Numo's default provider: the route of Numo conversations; null when none exists. */
  provider: AiProviderChoice | null;
  /**
   * The standard tier's model, which a Numo request that is not sorted runs.
   * Null while the instance sets the model: a saved choice is ignored.
   */
  default_model: string | null;
  /** The account's reasoning level for the language model; null follows the
      instance's, and so does every provider the instance sets. */
  reasoning_level: ReasoningLevel | null;
  application_model: string | null;
  /** True when the instance sets the model and reasoning (MIN-954). */
  model_locked: boolean;
  /** The model and reasoning level of each task tier (MIN-1097). */
  tiers: Record<AiTaskTier, NumoTierPreference>;
  /** Providers the account can choose for Numo. */
  providers: AiProviderOption[];
}

export async function getNumoPreferences(userId: string): Promise<NumoPreferences> {
  const [routes, providers] = await Promise.all([
    getAiRoutes(userId),
    getAiProviderOptions(userId, "assistant_model"),
  ]);
  const provider = routes.assistant_model;
  const locked = numoModelIsInstanceDefined(provider);
  // A choice saved before MIN-954 under the instance provider stays in the
  // table for the previous release, but is no longer read. Without a
  // provider there is no model to describe, only the instance's levels.
  const [preferences, applicationModels, applicationLevels] = await Promise.all([
    locked || !provider ? Promise.resolve(null) : getNumoProviderTiers(userId, provider),
    Promise.all(AI_TASK_TIERS.map((tier) => provider ? numoApplicationModel(provider, tier) : null)),
    Promise.all(AI_TASK_TIERS.map((tier) => provider
      ? numoApplicationReasoningLevel(provider, tier)
      : getAssistantReasoningLevel(tier))),
  ]);
  const tiers = Object.fromEntries(AI_TASK_TIERS.map((tier, index) => [tier, {
    model: preferences?.[tier].model ?? null,
    reasoning_level: preferences?.[tier].reasoningLevel ?? null,
    application_model: applicationModels[index] ?? null,
    application_reasoning_level: applicationLevels[index]!,
  }])) as Record<AiTaskTier, NumoTierPreference>;
  return {
    provider,
    default_model: tiers.standard.model,
    reasoning_level: tiers.standard.reasoning_level,
    application_model: tiers.standard.application_model,
    model_locked: locked,
    tiers,
    providers,
  };
}

/**
 * Saves the model and reasoning level of one provider's tier; `null` follows
 * the application default model and the instance's reasoning level. The
 * other tiers keep theirs. Without a tier, every tier takes the choice.
 */
export async function saveNumoDefaultModel(
  userId: string,
  provider: AiProviderChoice,
  model: string | null,
  reasoningLevel: ReasoningLevel | null = null,
  tier: AiTaskTier | null = null,
): Promise<void> {
  const columns: Record<string, string | null> = {};
  for (const target of tier ? [tier] : AI_TASK_TIERS) {
    columns[TIER_COLUMNS[target].model] = model;
    columns[TIER_COLUMNS[target].reasoning] = reasoningLevel;
  }
  const { error, status } = await getServiceClient().from("user_numo_preferences").upsert({
    user_id: userId, provider, ...columns, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,provider" });
  if (error) throw new DatabaseOperationError("save_numo_preferences", error, status);
}
