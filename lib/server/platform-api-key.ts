import "server-only";

import { managedAiKeyMode, sharedAiProviders, sharedAiSource } from "@/lib/managed-services";
import { readPlatformApiKey } from "@/lib/platform-key";
import { instanceAiCredential } from "@/lib/server/instance-ai-credentials";
import type { InstanceAiProviderId } from "@/lib/instance-ai-providers";
import { PlanLimitError } from "@/lib/server/plan-limit-error";

/** A shared AI key, and whose it is. */
export interface PlatformApiKey {
  apiKey: string;
  managedKeyOwner?: string;
  /** The endpoint of an instance AI provider that takes one (generic). */
  baseUrl?: string;
}

/**
 * The key a managed call to `provider` pays with (MIN-761): on Minddy Cloud,
 * the billed account's own capped OpenRouter key, or the daily-capped public
 * key for a call that bills no account; elsewhere the instance key of that
 * provider. `null` when the shared AI does not run on `provider`. Throws when
 * Cloud cannot provide the account key: there is no fallback to the uncapped
 * shared key.
 *
 * The instance AI of a self-hosted instance (MIN-860) serves its accounts
 * only: a call that bills no account (the public dictation demo, FAQ answers)
 * gets `null`, so anonymous visitors never spend the administrator's key.
 * Callers that speak only OpenRouter (web search, decision models) keep the
 * default provider.
 */
export async function resolvePlatformApiKey(
  billedUserId: string | null,
  provider: InstanceAiProviderId = "openrouter",
): Promise<PlatformApiKey | null> {
  const source = sharedAiSource();
  if (!source || !sharedAiProviders().includes(provider)) return null;
  if (source === "instance") return billedUserId ? sharedPlatformKey(provider) : null;
  if (managedAiKeyMode() === "per_user") {
    // Loaded on demand: the key module pulls in billing and the usage ledger,
    // which a call on a personal key or the shared key never needs.
    const managed = await import("@/lib/server/managed-ai-key");
    return billedUserId
      ? { apiKey: await managed.resolveUserAiKey(billedUserId), managedKeyOwner: billedUserId }
      : { apiKey: await managed.resolvePublicAiKey(), managedKeyOwner: "public" };
  }
  return sharedPlatformKey();
}

/**
 * The shared key of `provider` (OpenRouter by default), only while the shared
 * AI runs on it (plan or instance AI); `null` otherwise. minddy Cloud's plan
 * key is the environment's; an instance AI provider's is the one the AI tab
 * stores (MIN-852), the same credential an account would connect.
 */
export function sharedPlatformApiKey(provider: InstanceAiProviderId = "openrouter"): string | null {
  return sharedPlatformKey(provider)?.apiKey ?? null;
}

/** The shared key as a managed key, for reads that spend nothing (model catalog). */
export function sharedPlatformKey(provider: InstanceAiProviderId = "openrouter"): PlatformApiKey | null {
  const source = sharedAiSource();
  if (!source || !sharedAiProviders().includes(provider)) return null;
  if (source === "cloud_plan") {
    const apiKey = readPlatformApiKey()?.trim();
    return apiKey ? { apiKey } : null;
  }
  const credential = instanceAiCredential(provider);
  return credential ? { apiKey: credential.apiKey, baseUrl: credential.baseUrl } : null;
}

/**
 * Reacts to OpenRouter refusing a per-account key, for any caller that reads
 * the response itself. 401: the key was deleted or revoked outside Minddy, so it
 * is discarded and the next call issues a new one. 402, or a 403 about the key
 * limit: the provider cap held where our pre-flight did not, and the caller
 * shows the same "budget reached" error, never the provider's.
 */
export async function handleManagedKeyRejection(
  key: PlatformApiKey,
  status: number,
  detail = "",
): Promise<void> {
  const owner = key.managedKeyOwner;
  if (!owner || (status !== 401 && status !== 402 && status !== 403)) return;
  if (status === 401) {
    const managed = await import("@/lib/server/managed-ai-key");
    await managed.discardManagedAiKey(owner, key.apiKey);
    return;
  }
  if (status === 403 && !/limit/i.test(detail)) return;
  console.warn(`[ai-runtime] OpenRouter refused a managed key at its cap (HTTP ${status})`);
  if (owner !== "public") throw new PlanLimitError("usage_budget_exceeded");
}
