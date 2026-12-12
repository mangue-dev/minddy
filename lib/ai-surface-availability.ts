import { ROLE_USAGE_KEYS, surfaceForModelKey, type AiModelRole, type AiSurface } from "@/lib/ai-surfaces";

/** Browser-safe subset of a sanitized account AI key. */
export interface AiSurfaceKey {
  validated_at: string | null;
  enabled_surfaces: AiSurface[];
}

/**
 * Where the account's AI comes from (MIN-851), as the browser sees it: the
 * plan's managed AI, a validated personal key routed to at least one
 * surface, or nothing. Mirrors `aiAvailabilityFor` on the server.
 */
export type AiAvailabilitySource = "plan" | "own_key" | "none";

export function aiAvailabilitySource(
  managedAi: boolean,
  keys: readonly AiSurfaceKey[],
): AiAvailabilitySource {
  if (managedAi) return "plan";
  return keys.some((key) => key.validated_at !== null && key.enabled_surfaces.length > 0)
    ? "own_key"
    : "none";
}

/** A managed quota or a validated, surface-enabled BYOK key can serve the request. */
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
 * is enabled for that call type's surface.
 */
export function isAiRoleAvailable(
  managedAi: boolean,
  keys: readonly AiSurfaceKey[],
  role: AiModelRole,
): boolean {
  return isAiSurfaceAvailable(managedAi, keys, surfaceForModelKey(ROLE_USAGE_KEYS[role]));
}
