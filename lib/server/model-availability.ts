import "server-only";

import { AI_MODEL_CONFIG_FIELDS, stripModelSuffix } from "@/lib/ai-model-config";
import { listOpenRouterIndex } from "@/lib/server/agent/openrouter-index";
import { resolveFromValues } from "@/lib/server/model-config";
import { sharedAiProviders } from "@/lib/managed-services";

/**
 * The model roles whose saved OpenRouter model OpenRouter no longer lists
 * (MIN-1193): a withdrawn `:free` variant, a retired id. The runtime replays
 * their calls on the role's built-in model (`fetchAiChat`), so the AI keeps
 * working; this tells the administrator which setting to change, and keeps the
 * stale id out of the models minddy Cloud recommends.
 *
 * The check is exact: `getCachedOpenRouterModelInfo` reads a `:free` id as its
 * paid base, which is right for prices and wrong here. Only a routing shortcut
 * (`:nitro`, `:floor`, `:exacto`) is the same model as its base. An empty or
 * unreadable catalog flags nothing.
 */
export async function unservedModelKeys(
  values: Record<string, string | null | undefined>,
): Promise<string[]> {
  const catalog = await listOpenRouterIndex();
  if (catalog.length === 0) return [];
  const listed = new Set(catalog.map((model) => model.id));
  const providers = sharedAiProviders();
  const unserved: string[] = [];
  for (const field of AI_MODEL_CONFIG_FIELDS) {
    if (field.kind !== "model") continue;
    const saved = values[field.key]?.trim();
    if (!saved) continue;
    const { model, provider } = resolveFromValues(field.key, values, null, providers, {});
    // A saved model another provider runs is outside OpenRouter's catalog.
    if (provider !== "openrouter" || model !== saved) continue;
    if (!listed.has(saved) && !listed.has(stripModelSuffix(saved))) unserved.push(field.key);
  }
  return unserved;
}
