import "server-only";

import { ROLE_USAGE_KEYS, surfaceForModelKey, type AiModelRole } from "@/lib/ai-surfaces";
import { sharedAiRoles, sharedAiSource } from "@/lib/managed-services";
import { rolesServedByOwnKeys, sharedAiServesAccount } from "@/lib/server/ai-routes";
import { ManagedAiUnavailableError } from "@/lib/server/ai-runtime";
import { usesByokForSurface } from "@/lib/server/byok-usage";

/**
 * Where an account's AI comes from (MIN-851): the plan's managed AI on
 * minddy Cloud, the instance AI an administrator shares with every account of
 * a self-hosted instance (MIN-860), or the account's own provider key. `none`
 * means no AI feature may run for it, and none is shown to it.
 *
 * The answer is per account: on an instance without shared AI, an account
 * with its own key keeps Numo while an account without one has no AI at all.
 */
export type AiAvailabilitySource = "plan" | "instance" | "own_key" | "none";

/**
 * The source that serves one model role of an account (the LLM by default:
 * Numo, Smart Fill, dictation's polish and every other text task).
 *
 * A usage plan without access to the instance AI (MIN-864) takes the
 * instance AI away from the account: it keeps only its own keys. A plan
 * that cannot be read leaves the instance AI in place, as budget checks do.
 *
 * The instance AI counts for a role only when one of its providers runs it:
 * Anthropic alone gives no embeddings and no speech to text (MIN-1182).
 *
 * A key counts once its route names it and it can name a model for the
 * role: a generic endpoint without a chosen model leaves the call on the
 * shared AI (`resolveAiRuntime`), so it gives no AI of its own.
 */
export async function aiAvailabilityFor(
  userId: string,
  role: AiModelRole = "llm",
): Promise<AiAvailabilitySource> {
  const shared = sharedAiSource();
  if (shared === "cloud_plan") return "plan";
  // The instance AI serves only the roles its providers run (MIN-1182).
  if (shared === "instance" && sharedAiRoles().includes(role) && (await sharedAiServesAccount(userId))) {
    return "instance";
  }
  const served = await rolesServedByOwnKeys(userId);
  if (!served.has(role)) return "none";
  const usageKey = ROLE_USAGE_KEYS[role];
  return (await usesByokForSurface(userId, surfaceForModelKey(usageKey), usageKey)) ? "own_key" : "none";
}

/** True when the account has any AI for this role. */
export async function hasAi(userId: string, role: AiModelRole = "llm"): Promise<boolean> {
  return (await aiAvailabilityFor(userId, role)) !== "none";
}

/**
 * Refuses AI work for an account without AI, before anything is written or
 * sent. Callers already answer `ManagedAiUnavailableError` with
 * `ai_provider_unavailable`.
 */
export async function assertAiAvailable(userId: string, role: AiModelRole = "llm"): Promise<void> {
  if (!(await hasAi(userId, role))) throw new ManagedAiUnavailableError();
}
