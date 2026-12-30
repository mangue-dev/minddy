import {
  CODE_AGENT_CLIS, isCodeAgentCli, isCodePermissionKind, type CodeAgentCli, type CodePermissionKind,
} from "./capabilities";
import { codeAccountsOf } from "./accounts";
import type { CodeCliStatus } from "./desktop";

/**
 * The coding CLI a new code agent session starts with (MIN-1132): the one
 * last picked on this computer when it is still usable, else the first
 * signed-in CLI, the model and thinking level last used with each CLI, the
 * permission mode last picked, by its kind, which every CLI offers, and
 * whether the last one asked for a worktree (MIN-1233).
 * Read from `localStorage`, so a composer has them before the account loads,
 * and kept on the account under `CODE_PREFERENCES_META_KEY`
 * (`CodePreferencesSync`): a sign-out sweeps this copy and the next sign-in,
 * on this computer or another, brings them back.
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

/** Whether the Worktree switch was last on. */
export const CODE_WORKTREE_PREFERENCE_KEY = "minddy.code-agent.worktree";

/** The same picks on the account, in `user_metadata`. */
export const CODE_PREFERENCES_META_KEY = "code_agent_preferences";

export interface CodeModelChoice {
  model: string | null;
  effort: string | null;
  /** Fast mode, kept only when on: a choice saved before it existed reads off. */
  fast?: boolean;
}

export interface CodePreferences {
  cli: CodeAgentCli | null;
  models: Partial<Record<CodeAgentCli, CodeModelChoice>>;
  /** Null until one is picked: a conversation then starts in the person's own CLI settings. */
  permission: CodePermissionKind | null;
  /** Null until the switch is used: a conversation then works in the repository folder, as when it is off. */
  worktree: boolean | null;
}

const NO_PREFERENCES: CodePreferences = { cli: null, models: {}, permission: null, worktree: null };

const label = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 && value.length <= 200 ? value : null;

function modelsOf(parsed: unknown): CodePreferences["models"] {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const out: CodePreferences["models"] = {};
  for (const [cli, value] of Object.entries(parsed)) {
    if (!isCodeAgentCli(cli) || !value || typeof value !== "object") continue;
    const entry = value as Record<string, unknown>;
    out[cli] = { model: label(entry.model), effort: label(entry.effort), ...(entry.fast === true ? { fast: true } : {}) };
  }
  return out;
}

function parseModels(raw: string | null): CodePreferences["models"] {
  try {
    return modelsOf(JSON.parse(raw ?? "{}"));
  } catch {
    return {};
  }
}

/** The picks kept on the account; null when it has none or they do not parse. */
export function parseCodePreferences(value: unknown): CodePreferences | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entry = value as Record<string, unknown>;
  return {
    cli: isCodeAgentCli(entry.cli) ? entry.cli : null,
    models: modelsOf(entry.models),
    permission: isCodePermissionKind(entry.permission) ? entry.permission : null,
    worktree: typeof entry.worktree === "boolean" ? entry.worktree : null,
  };
}

export function hasCodePreferences(value: CodePreferences): boolean {
  return value.cli !== null || value.permission !== null || value.worktree !== null || Object.keys(value.models).length > 0;
}

export function sameCodePreferences(a: CodePreferences | null, b: CodePreferences | null): boolean {
  if (!a || !b) return a === b;
  if (a.cli !== b.cli || a.permission !== b.permission || a.worktree !== b.worktree) return false;
  const clis = new Set([...Object.keys(a.models), ...Object.keys(b.models)]) as Set<CodeAgentCli>;
  for (const cli of clis) {
    const left = a.models[cli];
    const right = b.models[cli];
    if (left?.model !== right?.model || left?.effort !== right?.effort ||
      (left?.fast === true) !== (right?.fast === true)) return false;
  }
  return true;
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

function writeRaw(key: string, value: string | null): void {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Kept in memory above.
  }
}

let cached: {
  cli: string | null; models: string | null; permission: string | null; worktree: string | null; value: CodePreferences;
} | null = null;

/** This computer's picks; the same object until one changes, as `useSyncExternalStore` needs. */
export function readCodePreferences(): CodePreferences {
  if (typeof window === "undefined") return NO_PREFERENCES;
  const cli = readRaw(CODE_CLI_PREFERENCE_KEY);
  const models = readRaw(CODE_MODEL_PREFERENCE_KEY);
  const permission = readRaw(CODE_PERMISSION_PREFERENCE_KEY);
  const worktree = readRaw(CODE_WORKTREE_PREFERENCE_KEY);
  if (cached && cached.cli === cli && cached.models === models && cached.permission === permission &&
    cached.worktree === worktree) return cached.value;
  const value = {
    cli: isCodeAgentCli(cli) ? cli : null,
    models: parseModels(models),
    permission: isCodePermissionKind(permission) ? permission : null,
    worktree: worktree === "true" ? true : worktree === "false" ? false : null,
  };
  cached = { cli, models, permission, worktree, value };
  return value;
}

export const serverCodePreferences = (): CodePreferences => NO_PREFERENCES;

const listeners = new Set<() => void>();

/** Calls `listener` whenever a pick changes, in this window or another. */
export function subscribeCodePreferences(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CODE_CLI_PREFERENCE_KEY || event.key === CODE_MODEL_PREFERENCE_KEY ||
      event.key === CODE_PERMISSION_PREFERENCE_KEY || event.key === CODE_WORKTREE_PREFERENCE_KEY) listener();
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

export function writeCodeCliPreference(cli: CodeAgentCli): void {
  if (readCodePreferences().cli === cli) return;
  writeRaw(CODE_CLI_PREFERENCE_KEY, cli);
  changed();
}

export function writeCodeModelPreference(cli: CodeAgentCli, choice: CodeModelChoice): void {
  const next = { model: label(choice.model), effort: label(choice.effort), ...(choice.fast === true ? { fast: true } : {}) };
  const current = readCodePreferences().models;
  const previous = current[cli];
  if (previous && previous.model === next.model && previous.effort === next.effort &&
    (previous.fast === true) === (choice.fast === true)) return;
  writeRaw(CODE_MODEL_PREFERENCE_KEY, JSON.stringify({ ...current, [cli]: next }));
  changed();
}

export function writeCodePermissionPreference(kind: CodePermissionKind): void {
  if (readCodePreferences().permission === kind) return;
  writeRaw(CODE_PERMISSION_PREFERENCE_KEY, kind);
  changed();
}

export function writeCodeWorktreePreference(worktree: boolean): void {
  if (readCodePreferences().worktree === worktree) return;
  writeRaw(CODE_WORKTREE_PREFERENCE_KEY, String(worktree));
  changed();
}

/** Replaces this computer's picks with the account's. */
export function applyCodePreferences(value: CodePreferences): void {
  if (sameCodePreferences(readCodePreferences(), value)) return;
  writeRaw(CODE_CLI_PREFERENCE_KEY, value.cli);
  writeRaw(CODE_MODEL_PREFERENCE_KEY, Object.keys(value.models).length > 0 ? JSON.stringify(value.models) : null);
  writeRaw(CODE_PERMISSION_PREFERENCE_KEY, value.permission);
  writeRaw(CODE_WORKTREE_PREFERENCE_KEY, value.worktree === null ? null : String(value.worktree));
  changed();
}

/** The CLI to preselect among what this computer has. */
export function defaultCodeCli(statuses: readonly CodeCliStatus[], preferred: CodeAgentCli | null): CodeAgentCli | null {
  const installed = statuses.filter((status) => status.installed);
  if (preferred && installed.some((status) => status.cli === preferred)) return preferred;
  const signedIn = CODE_AGENT_CLIS.find((cli) => installed.some((status) => status.cli === cli
    && codeAccountsOf(status).some((account) => account.signedIn !== false)));
  return signedIn ?? installed[0]?.cli ?? null;
}
