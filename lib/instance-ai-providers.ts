/**
 * The providers the instance AI of a self-hosted instance can run on
 * (MIN-852): exactly those an account can connect in its own AI settings
 * (`lib/agent-providers.ts`), with the same base URLs, request profiles and
 * model listings. Shared by the server (which credential pays a call) and the
 * admin screens (which providers are configured): no server-only import and
 * no secret here.
 *
 * The administrator adds the providers in Administration → AI, where they
 * are stored encrypted (`lib/server/instance-ai-credentials.ts`). That store
 * publishes the ids of the providers it holds in `MINDDY_INSTANCE_AI_PROVIDERS`
 * so every environment-based reader (capabilities, managed services) sees
 * them. `OPENROUTER_API_KEY` in the environment file still configures
 * OpenRouter, as it did before the AI tab.
 *
 * Minddy Cloud's plan AI stays on OpenRouter: its keys are issued per billed
 * account by OpenRouter itself (MIN-761).
 */
import {
  AGENT_PROVIDERS,
  isKnownAgentProvider,
  type AgentProviderId,
} from "@/lib/agent-providers";
import { AI_MODEL_ROLES, ROLE_USAGE_KEYS, type AiModelRole } from "@/lib/ai-surfaces";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";

export type InstanceAiProviderId = AgentProviderId;

/** The environment variable listing the providers the AI tab configured. */
export const INSTANCE_AI_PROVIDERS_ENV = "MINDDY_INSTANCE_AI_PROVIDERS";

/** The environment file's own key, for OpenRouter only. */
export const OPENROUTER_FILE_KEY = "OPENROUTER_API_KEY";

/** Every provider, in the personal-key registry's order: the preference order. */
export const INSTANCE_AI_PROVIDER_IDS: readonly InstanceAiProviderId[] =
  AGENT_PROVIDERS.map((entry) => entry.id);

export function isInstanceAiProvider(value: unknown): value is InstanceAiProviderId {
  return typeof value === "string" && isKnownAgentProvider(value);
}

/** The providers configured in `env`, in preference order. */
export function instanceAiProvidersIn(env: Record<string, string | undefined>): InstanceAiProviderId[] {
  const listed = new Set((env[INSTANCE_AI_PROVIDERS_ENV] ?? "").split(",").map((id) => id.trim()));
  if (env[OPENROUTER_FILE_KEY]?.trim()) listed.add("openrouter");
  return INSTANCE_AI_PROVIDER_IDS.filter((id) => listed.has(id));
}

/**
 * The model roles these providers can run (MIN-1182): the LLM, embeddings
 * and speech to text, each when at least one provider offers that model
 * family. Anthropic alone runs the LLM only, so the features built on
 * embeddings (search by meaning) or speech to text (dictation) stay hidden.
 */
export function instanceAiRoles(providers: readonly InstanceAiProviderId[]): AiModelRole[] {
  return AI_MODEL_ROLES.filter((role) =>
    providers.some((provider) => providerSupportsModelKey(provider, ROLE_USAGE_KEYS[role])));
}

/**
 * The provider a role runs on when the administrator chose none: OpenRouter
 * when it is configured (a model saved before providers could be chosen is an
 * OpenRouter id), else the first configured provider that serves the role.
 * `null` when no configured provider serves it (MIN-1180): the caller decides
 * what that means rather than reading a provider the instance does not have.
 */
export function defaultInstanceAiProvider(
  configured: readonly InstanceAiProviderId[],
  modelKey?: string,
): InstanceAiProviderId | null {
  const serving = modelKey ? configured.filter((id) => providerSupportsModelKey(id, modelKey)) : configured;
  return serving.includes("openrouter") ? "openrouter" : serving[0] ?? null;
}

/**
 * Whether a model saved without a provider reads as an OpenRouter id, as it
 * did before providers could be chosen (MIN-1180). Only when OpenRouter is a
 * provider of the instance, or the instance lists none (minddy Cloud's plan
 * AI runs on OpenRouter); otherwise the saved id belongs to no provider the
 * instance has and the role takes its default provider's model.
 */
export function savedModelReadsAsOpenRouter(configured: readonly InstanceAiProviderId[]): boolean {
  return configured.length === 0 || configured.includes("openrouter");
}

/**
 * The OpenRouter id of a model of `provider`: the catalog OpenRouter
 * publishes lists the native providers' models under `<provider>/<model>`,
 * with their prices and context windows. Used to read that metadata, and by
 * an account's OpenRouter key that follows the instance's model.
 *
 * Anthropic's native ids write versions with dashes and may end with a
 * snapshot date (`claude-sonnet-4-5-20250929`); OpenRouter writes them with
 * a dot (`anthropic/claude-sonnet-4.5`).
 */
export function openRouterModelId(provider: AgentProviderId | (string & {}), model: string): string {
  if (provider === "openrouter" || model.includes("/")) return model;
  if (provider === "anthropic") {
    const bare = model.replace(/-\d{8}$/, "").replace(/(?<=-)(\d+)-(\d{1,2})(?=-|$)/, "$1.$2");
    return `anthropic/${bare}`;
  }
  return `${provider}/${model}`;
}
