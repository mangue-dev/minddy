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

/** The entry Claude Code lists first for "whatever I would run": a setting, not a model. */
const DEFAULT_ENTRY_ID = "default";

/**
 * The models a person picks from (MIN-1234), without the CLI's "Default"
 * entry: the model it stands for is listed under its own name. When the CLI
 * lists that model nowhere else, the entry stays and takes the model's name.
 */
export function codePickableModels(models: readonly CodeAgentModel[]): CodeAgentModel[] {
  return models.flatMap((model) => {
    if (model.id !== DEFAULT_ENTRY_ID) return [model];
    const { resolvedId } = model;
    if (!resolvedId || models.some((other) => other !== model && isModel(other, resolvedId))) return [];
    return [{ ...model, label: formatModelName(resolvedId) }];
  });
}

const isModel = (model: CodeAgentModel, id: string) => model.id === id || model.resolvedId === id;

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

/**
 * The declared model a session uses: its own choice, else the one the CLI's
 * default stands for. Null when the CLI names no default (OpenCode without
 * one in its configuration).
 */
export function codeModelOf(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  modelId: string | null): CodeAgentModel | null {
  if (!capabilities) return null;
  const asked = modelId ?? capabilities.defaultModel;
  if (!asked) return null;
  const id = asked === DEFAULT_ENTRY_ID
    ? capabilities.models.find((model) => model.id === asked)?.resolvedId ?? asked : asked;
  return codePickableModels(capabilities.models).find((model) => isModel(model, id)) ?? null;
}

/** A model's label, or its raw id when the CLI no longer declares it. */
export function codeModelLabel(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  modelId: string): string {
  return codeModelOf(capabilities, modelId)?.label ?? modelId;
}

/** The CLI lists models and none is in effect: the person picks one before the first message. */
export function needsCodeModel(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  modelId: string | null): boolean {
  return modelId === null && capabilities !== null && codeModelOf(capabilities, null) === null &&
    codePickableModels(capabilities.models).length > 0;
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
 * else the model the CLI's default stands for, by its own id, at its starting
 * level. No model when the CLI names no default (`needsCodeModel`).
 */
export function restoreCodeChoice(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null,
  stored: { model: string | null; effort: string | null } | null): { model: string | null; effort: string | null } {
  if (!capabilities) return { model: null, effort: null };
  const kept = stored?.model ? codeModelOf(capabilities, stored.model) : null;
  // A model the CLI no longer offers takes its level with it.
  const gone = stored?.model != null && kept === null;
  const model = kept ?? codeModelOf(capabilities, null);
  return { model: model?.id ?? null, effort: codeEffortFor(model, gone ? null : stored?.effort ?? null) };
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
