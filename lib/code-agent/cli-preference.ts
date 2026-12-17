import {
  CODE_AGENT_CLIS, isCodeAgentCli, isCodePermissionKind, type CodeAgentCli, type CodePermissionKind,
} from "./capabilities";
import type { CodeCliStatus } from "./desktop";

/**
 * The coding CLI a new code agent session starts with (MIN-1132): the one
 * last picked on this computer when it is still usable, else the first
 * signed-in CLI, the model and thinking level last used with each CLI, and
 * the permission mode last picked, by its kind, which every CLI offers.
 * Kept in `localStorage` and listed in `DEVICE_STORAGE_KEYS`, since they
 * describe the computer's CLIs, not the account.
 *
 * A pick applies at once everywhere: every composer of this window reads the
 * same store (`subscribeCodePreferences`), and other windows hear of it
 * through the `storage` event.
 */

export const CODE_CLI_PREFERENCE_KEY = "minddy.code-agent.cli";

/** The model and thinking level last used with each CLI on this computer. */
export const CODE_MODEL_PREFERENCE_KEY = "minddy.code-agent.models";

/** The kind of permission mode last picked, whatever the CLI. */
export const CODE_PERMISSION_PREFERENCE_KEY = "minddy.code-agent.permission";

export interface CodeModelChoice {
  model: string | null;
  effort: string | null;
}

export interface CodePreferences {
  cli: CodeAgentCli | null;
  models: Partial<Record<CodeAgentCli, CodeModelChoice>>;
  /** Null until one is picked: a conversation then starts in the person's own CLI settings. */
  permission: CodePermissionKind | null;
}

const NO_PREFERENCES: CodePreferences = { cli: null, models: {}, permission: null };

const label = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 && value.length <= 200 ? value : null;

function parseModels(raw: string | null): CodePreferences["models"] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    const out: CodePreferences["models"] = {};
    for (const [cli, value] of Object.entries(parsed)) {
      if (!isCodeAgentCli(cli) || !value || typeof value !== "object") continue;
      const entry = value as Record<string, unknown>;
      out[cli] = { model: label(entry.model), effort: label(entry.effort) };
    }
    return out;
  } catch {
    return {};
  }
}

// Storage can be blocked: the picks then live in memory, for this page.
const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeRaw(key: string, value: string): void {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Kept in memory above.
  }
}

let cached: { cli: string | null; models: string | null; permission: string | null; value: CodePreferences } | null = null;

/** This computer's picks; the same object until one changes, as `useSyncExternalStore` needs. */
export function readCodePreferences(): CodePreferences {
  if (typeof window === "undefined") return NO_PREFERENCES;
  const cli = readRaw(CODE_CLI_PREFERENCE_KEY);
  const models = readRaw(CODE_MODEL_PREFERENCE_KEY);
  const permission = readRaw(CODE_PERMISSION_PREFERENCE_KEY);
  if (cached && cached.cli === cli && cached.models === models && cached.permission === permission) return cached.value;
  const value = {
    cli: isCodeAgentCli(cli) ? cli : null,
    models: parseModels(models),
    permission: isCodePermissionKind(permission) ? permission : null,
  };
  cached = { cli, models, permission, value };
  return value;
}

export const serverCodePreferences = (): CodePreferences => NO_PREFERENCES;

const listeners = new Set<() => void>();

/** Calls `listener` whenever a pick changes, in this window or another. */
export function subscribeCodePreferences(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CODE_CLI_PREFERENCE_KEY || event.key === CODE_MODEL_PREFERENCE_KEY ||
      event.key === CODE_PERMISSION_PREFERENCE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function changed(): void {
  for (const listener of listeners) listener();
}

export function readCodeCliPreference(): CodeAgentCli | null {
  return readCodePreferences().cli;
}

export function writeCodeCliPreference(cli: CodeAgentCli): void {
  if (readCodePreferences().cli === cli) return;
  writeRaw(CODE_CLI_PREFERENCE_KEY, cli);
  changed();
}

/** The model and thinking level last used with `cli` here; null when none was. */
export function readCodeModelPreference(cli: CodeAgentCli): CodeModelChoice | null {
  return readCodePreferences().models[cli] ?? null;
}

export function writeCodeModelPreference(cli: CodeAgentCli, choice: CodeModelChoice): void {
  const next = { model: label(choice.model), effort: label(choice.effort) };
  const current = readCodePreferences().models;
  const previous = current[cli];
  if (previous && previous.model === next.model && previous.effort === next.effort) return;
  writeRaw(CODE_MODEL_PREFERENCE_KEY, JSON.stringify({ ...current, [cli]: next }));
  changed();
}

/** The kind of permission mode last picked here; null when none was. */
export function readCodePermissionPreference(): CodePermissionKind | null {
  return readCodePreferences().permission;
}

export function writeCodePermissionPreference(kind: CodePermissionKind): void {
  if (readCodePreferences().permission === kind) return;
  writeRaw(CODE_PERMISSION_PREFERENCE_KEY, kind);
  changed();
}

/** The CLI to preselect among what this computer has. */
export function defaultCodeCli(statuses: readonly CodeCliStatus[], preferred: CodeAgentCli | null): CodeAgentCli | null {
  const installed = statuses.filter((status) => status.installed);
  if (preferred && installed.some((status) => status.cli === preferred)) return preferred;
  const signedIn = CODE_AGENT_CLIS.find((cli) => installed.some((status) => status.cli === cli && status.signedIn !== false));
  return signedIn ?? installed[0]?.cli ?? null;
}
