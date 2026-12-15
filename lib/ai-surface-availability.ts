import type { SharedAiSource } from "@/lib/shared-ai";
import { ROLE_USAGE_KEYS, surfaceForModelKey, type AiModelRole, type AiSurface } from "@/lib/ai-surfaces";

/** Browser-safe subset of a sanitized account AI key. */
export interface AiSurfaceKey {
  validated_at: string | null;
  enabled_surfaces: AiSurface[];
}

/**
 * Where the account's AI comes from (MIN-851), as the browser sees it: the
 * plan's managed AI, the instance AI (MIN-860), a validated personal key
 * routed to at least one surface, or nothing. Mirrors `aiAvailabilityFor` on
 * the server.
 */
export type AiAvailabilitySource = "plan" | "instance" | "own_key" | "none";

/**
 * The shared AI as it serves this account: the instance AI is gone for an
 * account whose usage plan gives it no access (MIN-864), which the keys
 * response reports as `shared_ai: false`. Unknown reads as served, as on the
 * server when the plan cannot be read.
 */
export function accountSharedAi(
  sharedAi: SharedAiSource | null,
  servesAccount: boolean | undefined,
): SharedAiSource | null {
  return sharedAi === "instance" && servesAccount === false ? null : sharedAi;
}

export function aiAvailabilitySource(
  sharedAi: SharedAiSource | null,
  keys: readonly AiSurfaceKey[],
): AiAvailabilitySource {
  if (sharedAi === "cloud_plan") return "plan";
  if (sharedAi === "instance") return "instance";
  return keys.some((key) => key.validated_at !== null && key.enabled_surfaces.length > 0)
    ? "own_key"
    : "none";
}

/** The shared AI (plan or instance) or a validated, surface-enabled BYOK key can serve the request. */
export function isAiSurfaceAvailable(
  managedAi: boolean,
  keys: readonly AiSurfaceKey[],
  surface: AiSurface,
): boolean {
  return managedAi || keys.some(
    (key) => key.validated_at !== null && key.enabled_surfaces.includes(surface),
  );
}

/**
 * Whether the account can run one model role (MIN-954): the LLM (Numo, Smart
 * Fill and every text task), embeddings or speech to text. A key's routes are
 * stored per role, under the role's call type, so a key serves a role when it
 * is enabled for that call type's surface. `sharedRoles` lists the roles the
 * shared AI runs; `undefined` means all of them (minddy Cloud).
 */
export function isAiRoleAvailable(
  managedAi: boolean,
  keys: readonly AiSurfaceKey[],
  role: AiModelRole,
  sharedRoles?: readonly AiModelRole[],
): boolean {
  // The shared AI serves only the roles its providers run (MIN-1182): an
  // instance on Anthropic alone has no embeddings and no speech to text.
  const sharedServes = managedAi && (sharedRoles === undefined || sharedRoles.includes(role));
  return isAiSurfaceAvailable(sharedServes, keys, surfaceForModelKey(ROLE_USAGE_KEYS[role]));
}
