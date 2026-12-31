import type { CodeAgentModel } from "./capabilities";
import { obj, str } from "./codex-parser";

/**
 * The settings an ACP agent exposes for a session (MIN-1281): its models, its
 * thinking levels and its modes. The protocol has had two forms for them, and
 * agents answer with either or both: `configOptions`, set through
 * `session/set_config_option`, and the older `models` and `modes`, each with a
 * method of its own. Everything else reads this one shape.
 *
 * The desktop shell bundles this file: no zod.
 */

type Json = Record<string, unknown>;

export interface AcpSettingValue {
  value: string;
  name: string;
  /** The group an agent files the value under, such as a model's provider. */
  group?: { id: string; label: string };
}

export interface AcpSetting {
  id: string;
  category: string;
  current: string | null;
  values: AcpSettingValue[];
  /** The request that sets it. */
  method: "session/set_config_option" | "session/set_model" | "session/set_mode";
}

const list = (value: unknown): Json[] => (Array.isArray(value) ? value.map(obj) : []);

/** The levels an agent may write at the end of a model's id. */
const EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];

export class AcpSettings {
  private settings: AcpSetting[] = [];
  /** `<model>-<effort>` ids of the older list, the only place where Antigravity says the levels of each model. */
  private modelVariants: string[] = [];

  /** The answer to `session/new`, `session/resume`, `session/load` or `session/fork`. */
  opened(result: Json): void {
    const models = obj(result.models);
    const modes = obj(result.modes);
    const available = list(models.availableModels);
    // An answer that says nothing of them leaves those announced just before it.
    if (!available.length && !list(modes.availableModes).length && !list(result.configOptions).length) return;
    this.modelVariants = available.flatMap((model) => str(model.modelId) ?? []);
    this.settings = list(result.configOptions).flatMap((option) => settingOf(option) ?? []);
    if (!this.of("model") && available.length) {
      this.settings.push({ id: "model", category: "model", method: "session/set_model",
        current: str(models.currentModelId) ?? null, values: valuesOf(available, "modelId") });
    }
    const modeList = list(modes.availableModes);
    if (!this.of("mode") && modeList.length) {
      this.settings.push({ id: "mode", category: "mode", method: "session/set_mode",
        current: str(modes.currentModeId) ?? null, values: valuesOf(modeList, "id") });
    }
  }

  /** `config_option_update`, or the answer to a change: the whole list again. */
  replaced(configOptions: unknown): void {
    const next = list(configOptions).flatMap((option) => settingOf(option) ?? []);
    if (!next.length) return;
    const legacy = this.settings.filter((setting) => setting.method !== "session/set_config_option" &&
      !next.some((candidate) => candidate.category === setting.category));
    this.settings = [...next, ...legacy];
  }

  /** `current_mode_update`, which an agent with either form may send. */
  modeChanged(mode: unknown): void {
    const setting = this.of("mode");
    const value = str(mode);
    if (setting && value) setting.current = value;
  }

  /** A setting by its category, or by its own id. */
  of(name: string): AcpSetting | null {
    return this.settings.find((setting) => setting.category === name) ?? this.settings.find((setting) => setting.id === name) ?? null;
  }

  get defaultModel(): string | null {
    return this.of("model")?.current ?? null;
  }

  models(): CodeAgentModel[] {
    const setting = this.of("model");
    if (!setting) return [];
    const levels = this.of("thought_level");
    const order = levels?.values.map(({ value }) => value) ?? [];
    return setting.values.map(({ value, name, group }) => {
      const current = value === setting.current;
      // An agent lists the levels of the model in use alone; asking for the others would change the session.
      const efforts = current && levels ? order : this.effortsOf(value, order);
      return { id: value, label: name, efforts,
        ...(current && levels?.current ? { defaultEffort: levels.current } : {}),
        ...(group ? { provider: group } : {}) };
    });
  }

  private effortsOf(model: string, order: readonly string[]): string[] {
    const found = this.modelVariants.flatMap((id) => (id.startsWith(`${model}-`) ? id.slice(model.length + 1) : []))
      .filter((effort) => EFFORTS.includes(effort));
    const rank = (effort: string) => (order.includes(effort) ? order.indexOf(effort) : order.length + EFFORTS.indexOf(effort));
    return [...new Set(found)].sort((a, b) => rank(a) - rank(b));
  }
}

function settingOf(option: Json): AcpSetting | null {
  const id = str(option.id);
  if (!id || option.type !== "select") return null;
  return { id, category: str(option.category) ?? id, current: str(option.currentValue) ?? null,
    values: valuesOf(list(option.options), "value"), method: "session/set_config_option" };
}

function valuesOf(items: readonly Json[], key: string, group?: { id: string; label: string }): AcpSettingValue[] {
  return items.flatMap((item): AcpSettingValue[] => {
    if (Array.isArray(item.options)) {
      const id = str(item.group) ?? str(item.name) ?? "";
      return valuesOf(list(item.options), key, id ? { id, label: str(item.name) ?? id } : undefined);
    }
    const value = str(item[key]);
    return value ? [{ value, name: str(item.name) ?? value, ...(group ? { group } : {}) }] : [];
  });
}
