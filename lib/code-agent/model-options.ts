import type { CodeAgentCapabilities, CodeAgentModel } from "./capabilities";
import { formatModelName } from "@/lib/model-display";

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

/** Levels below the standard one: never chosen for the person. */
const LIGHT_EFFORTS = new Set(["none", "off", "minimal", "low"]);

/**
 * The thinking level a model starts with when nothing was chosen: the
 * standard one (`medium`), else the model's own default unless it is a light
 * one, else its first level above those, else its default.
 */
export function codeDefaultEffort(model: CodeAgentModel | null): string | null {
  if (!model || model.efforts.length === 0) return null;
  if (model.efforts.includes("medium")) return "medium";
  const own = model.defaultEffort && model.efforts.includes(model.defaultEffort) ? model.defaultEffort : null;
  if (own && !LIGHT_EFFORTS.has(own)) return own;
  return model.efforts.find((level) => !LIGHT_EFFORTS.has(level)) ?? own ?? model.efforts[0] ?? null;
}

/**
 * The thinking level to keep when the model changes: the chosen one if the
 * new model accepts it, else its starting level (`codeDefaultEffort`).
 */
export function codeEffortFor(model: CodeAgentModel | null, effort: string | null): string | null {
  if (!model || model.efforts.length === 0) return null;
  if (effort && model.efforts.includes(effort)) return effort;
  return codeDefaultEffort(model);
}

/**
 * The model and thinking level a new conversation starts with: the ones last
 * used with this CLI on this computer when the CLI still declares the model,
 * else the CLI's default model at its starting level.
 */
export function restoreCodeChoice(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  stored: { model: string | null; effort: string | null } | null): { model: string | null; effort: string | null } {
  if (!capabilities) return { model: null, effort: null };
  const kept = stored?.model ? capabilities.models.find((model) => model.id === stored.model) ?? null : null;
  // A model the CLI no longer offers takes its level with it.
  const gone = stored?.model != null && kept === null;
  const model = kept?.id ?? null;
  return { model, effort: codeEffortFor(codeModelOf(capabilities, model), gone ? null : stored?.effort ?? null) };
}

/**
 * A model's full name, for a list or a turn: "Claude Opus 5.5" rather than
 * the "Opus" alias Claude Code's picker uses. The id the alias runs on when
 * the CLI says it, else the CLI's own label when it is more than the id,
 * else the id written out. Null for the CLI's default when it names none.
 */
export function codeModelFullName(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  modelId: string | null): string | null {
  const model = codeModelOf(capabilities, modelId);
  if (model?.resolvedId) return formatModelName(model.resolvedId);
  if (model && model.label !== model.id) return model.label;
  const id = model?.id ?? modelId;
  return id ? formatModelName(id) : null;
}
