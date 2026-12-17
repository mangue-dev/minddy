import { CODE_AGENT_CLIS, isCodeAgentCli, type CodeAgentCli } from "./capabilities";
import type { CodeCliStatus } from "./desktop";

/**
 * The coding CLI a new code agent session starts with (MIN-1132): the one
 * last picked on this computer when it is still usable, else the first
 * signed-in CLI. Kept in `localStorage` and listed in `DEVICE_STORAGE_KEYS`,
 * since it describes the computer, not the account.
 */

export const CODE_CLI_PREFERENCE_KEY = "minddy.code-agent.cli";

export function readCodeCliPreference(): CodeAgentCli | null {
  try {
    const stored = window.localStorage.getItem(CODE_CLI_PREFERENCE_KEY);
    return isCodeAgentCli(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeCodeCliPreference(cli: CodeAgentCli): void {
  try {
    window.localStorage.setItem(CODE_CLI_PREFERENCE_KEY, cli);
  } catch {
    // Storage can be blocked; the choice then lasts for this page only.
  }
}

/** The CLI to preselect among what this computer has. */
export function defaultCodeCli(statuses: readonly CodeCliStatus[], preferred: CodeAgentCli | null): CodeAgentCli | null {
  const installed = statuses.filter((status) => status.installed);
  if (preferred && installed.some((status) => status.cli === preferred)) return preferred;
  const signedIn = CODE_AGENT_CLIS.find((cli) => installed.some((status) => status.cli === cli && status.signedIn !== false));
  return signedIn ?? installed[0]?.cli ?? null;
}
