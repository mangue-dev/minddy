import { declaredCodeAccounts, declaredCodeCapabilities, defaultCodeAccount } from "./accounts";
import { CODE_AGENT_CLIS } from "./capabilities";
import type { CodePreferences } from "./cli-preference";
import { needsCodeModel, restoreCodeChoice } from "./model-options";
import type { CodeDevice } from "./remote";
import type { CodeRoutineSettings } from "./routine-settings";

/**
 * The settings of a routine's agent on this computer (MIN-1362), from what it
 * last declared: those of `kept` it still offers, else the CLI and model the
 * person last used. A new routine works in a worktree, away from what the
 * person has open in the project's folder, and catches up.
 */
export function codeRoutineChoice(device: Pick<CodeDevice, "id" | "clis" | "capabilities" | "accounts">,
  preferences: Pick<CodePreferences, "cli" | "models">, kept: CodeRoutineSettings | null = null): CodeRoutineSettings {
  const cli = [kept?.cli, preferences.cli].find((candidate) => candidate && device.clis.includes(candidate))
    ?? CODE_AGENT_CLIS.find((candidate) => device.clis.includes(candidate)) ?? kept?.cli ?? preferences.cli ?? CODE_AGENT_CLIS[0];
  const last = kept?.cli === cli ? kept : preferences.models[cli] ?? null;
  const accountId = defaultCodeAccount(declaredCodeAccounts(device.accounts, cli), kept?.cli === cli ? kept.accountId ?? null : undefined);
  const capabilities = declaredCodeCapabilities(device, cli, accountId);
  // Without a declaration, the choice stands until the computer says otherwise.
  const { model, effort } = capabilities ? restoreCodeChoice(capabilities, last) : { model: last?.model ?? null, effort: last?.effort ?? null };
  return {
    cli, ...(accountId ? { accountId } : {}), deviceId: device.id, model, effort,
    fastMode: kept?.cli === cli ? kept.fastMode : preferences.models[cli]?.fast === true,
    worktree: kept?.worktree ?? true,
    catchUp: kept?.catchUp ?? true,
  };
}

/** What is still to choose before a routine can use these settings; null when nothing is. */
export function codeRoutineMissing(settings: CodeRoutineSettings | null,
  device: Pick<CodeDevice, "clis" | "capabilities" | "accounts"> | null): "machine" | "agent" | "model" | null {
  if (!settings || !device) return "machine";
  if (!device.clis.includes(settings.cli)
    || !declaredCodeAccounts(device.accounts, settings.cli).some((account) => account.id === (settings.accountId ?? null))) return "agent";
  return needsCodeModel(declaredCodeCapabilities(device, settings.cli, settings.accountId ?? null), settings.model) ? "model" : null;
}
