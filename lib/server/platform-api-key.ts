import "server-only";

import { isManagedAiEnabled, managedAiKeyMode } from "@/lib/managed-services";
import { readPlatformApiKey } from "@/lib/platform-key";
import { PlanLimitError } from "@/lib/server/plan-limit-error";

/** A managed OpenRouter key, and whose it is. */
export interface PlatformApiKey {
  apiKey: string;
  managedKeyOwner?: string;
}

/**
 * The OpenRouter key a managed call pays with (MIN-761): on Minddy Cloud, the
 * billed account's own capped key, or the daily-capped public key for a call
 * that bills no account; elsewhere the single `OPENROUTER_API_KEY`. `null`
 * when managed AI is off. Throws when Cloud cannot provide the account key:
 * there is no fallback to the uncapped shared key.
 */
export async function resolvePlatformApiKey(
  billedUserId: string | null,
): Promise<PlatformApiKey | null> {
  if (!isManagedAiEnabled()) return null;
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

/** The shared key, only while managed AI is on; `null` otherwise. */
export function sharedPlatformApiKey(): string | null {
  return isManagedAiEnabled() ? readPlatformApiKey() || null : null;
}

/** The shared key as a managed key, for reads that spend nothing (model catalog). */
export function sharedPlatformKey(): PlatformApiKey | null {
  const apiKey = sharedPlatformApiKey();
  return apiKey ? { apiKey } : null;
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
