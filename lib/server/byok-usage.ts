import "server-only";

import { modelCatalogCapabilityForKey, providerSupportsModelKey } from "@/lib/model-catalog-capability";
import type { AiSurface, ByokModelKey } from "@/lib/ai-surfaces";
import { getUserByok, type UserByok } from "@/lib/server/agent/model";
import { resolveByokModel } from "@/lib/server/model-defaults";

/**
 * Whether the account's own provider keys serve every call type a feature
 * needs, so the managed usage budget does not apply to it. A surface with no
 * required call type asks about its text route only; a provider that lacks one
 * of the model families leaves that call on Minddy's managed allowance.
 *
 * "Serves" means the call will run on the key, by the rule `resolveAiRuntime`
 * applies: the key must also name a model for the call type. A generic
 * endpoint without a chosen model, or a native provider without a default for
 * that family, leaves the call on the shared AI, which the budget then caps.
 */
export async function usesByokForSurface(
  userId: string,
  surface: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  const required = modelKeys
    ? Array.isArray(modelKeys)
      ? modelKeys
      : [modelKeys]
    : [];
  if (required.length === 0)
    return (await getUserByok(userId, surface, "text")) !== null;
  const served = await Promise.all(
    required.map(async (modelKey) => {
      const byok = await getUserByok(userId, surface, modelCatalogCapabilityForKey(modelKey), modelKey);
      return !!byok && providerSupportsModelKey(byok.provider, modelKey) &&
        (await namesModel(userId, byok, modelKey));
    }),
  );
  return served.every(Boolean);
}

/**
 * An OpenRouter key runs the platform model of the call type, so it always
 * has one; any other key needs the account's choice or the provider's default.
 */
async function namesModel(userId: string, byok: UserByok, modelKey: ByokModelKey): Promise<boolean> {
  if (byok.provider === "openrouter") return true;
  const model = await resolveByokModel({ userId, byok, modelKey, modelOverride: null, platformDefault: "" });
  return model !== null;
}
