import type { CodeAgentCapabilities, CodeAgentModel } from "./capabilities";

/**
 * The model and thinking choices the code chat offers (MIN-1132), all read
 * from what the CLI declared. OpenCode can declare hundreds of models from
 * several providers, so the list groups them by provider and searches the
 * provider and the model alike.
 */

export interface CodeModelGroup {
  /** Null for models a CLI declares without a provider. */
  provider: { id: string; label: string } | null;
  models: CodeAgentModel[];
}

const words = (query: string) => query.toLocaleLowerCase().split(/\s+/).filter(Boolean);

/** Models matching every word of `query`, grouped by provider in the CLI's order. */
export function groupCodeModels(models: readonly CodeAgentModel[], query = ""): CodeModelGroup[] {
  const terms = words(query);
  const groups = new Map<string, CodeModelGroup>();
  for (const model of models) {
    if (terms.length > 0) {
      const haystack = [model.provider?.label, model.provider?.id, model.label, model.id]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      if (!terms.every((term) => haystack.includes(term))) continue;
    }
    const key = model.provider?.id ?? "";
    const group = groups.get(key);
    if (group) group.models.push(model);
    else groups.set(key, { provider: model.provider ?? null, models: [model] });
  }
  return [...groups.values()];
}

/** The declared model a session uses: its own choice, else the CLI's default. */
export function codeModelOf(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  modelId: string | null): CodeAgentModel | null {
  if (!capabilities) return null;
  const id = modelId ?? capabilities.defaultModel;
  if (!id) return null;
  return capabilities.models.find((model) => model.id === id || model.resolvedId === id) ?? null;
}

/**
 * The thinking level to keep when the model changes: the chosen one if the
 * new model accepts it, else the model's default, else none.
 */
export function codeEffortFor(model: CodeAgentModel | null, effort: string | null): string | null {
  if (!model || model.efforts.length === 0) return null;
  if (effort && model.efforts.includes(effort)) return effort;
  return model.defaultEffort && model.efforts.includes(model.defaultEffort) ? model.defaultEffort : null;
}
