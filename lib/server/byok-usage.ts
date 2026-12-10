import "server-only";

import { modelCatalogCapabilityForKey, providerSupportsModelKey } from "@/lib/model-catalog-capability";
import type { AiSurface, ByokModelKey } from "@/lib/ai-surfaces";
import { getUserByok } from "@/lib/server/agent/model";

/**
 * Whether the account's own provider keys serve every call type a feature
 * needs, so the managed usage budget does not apply to it. A surface with no
 * required call type asks about its text route only; a provider that lacks one
 * of the model families leaves that call on Minddy's managed allowance.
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
  const credentials = await Promise.all(
    required.map((modelKey) =>
      getUserByok(userId, surface, modelCatalogCapabilityForKey(modelKey), modelKey),
    ),
  );
  return credentials.every(
    (byok, index) =>
      !!byok && providerSupportsModelKey(byok.provider, required[index]!),
  );
}
