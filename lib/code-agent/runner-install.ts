import type { CodeAgentCli } from "./capabilities";
import { CODE_AGENT_LOGIN_COMMANDS } from "./cli-detection";
import type { CodeMachinePlatform } from "./remote";
import { formatPairingCode } from "./runner-protocol";

/**
 * How a machine gets the runner (MIN-1212): one command, pasted in a terminal
 * on the machine or over SSH, which fetches the install script from this
 * instance (so a self-hosted instance installs its own), installs Node 24 in
 * the runner's folder when the machine has none, installs the runner, pairs it
 * with the code and starts it as a service. The same steps, written for an
 * agent already on the machine, make the prompt.
 */

/** The install script of a system, as this instance serves it. */
export function runnerInstallScriptUrl(origin: string, platform: CodeMachinePlatform): string {
  return `${origin.replace(/\/+$/, "")}/runner/${platform === "win32" ? "install.ps1" : "install.sh"}`;
}

/** The command to paste on the machine. */
export function runnerInstallCommand(origin: string, platform: CodeMachinePlatform, code: string): string {
  const url = runnerInstallScriptUrl(origin, platform);
  const pairing = formatPairingCode(code);
  return platform === "win32"
    ? `& ([scriptblock]::Create((irm ${url}))) -Pair ${pairing}`
    : `curl -fsSL ${url} | sh -s -- --pair ${pairing}`;
}

/**
 * The command that signs a CLI in, on the machine itself, often over SSH with
 * no browser: Codex then signs in with a code shown in the terminal.
 */
export function runnerCliLoginCommand(cli: CodeAgentCli): string {
  return cli === "codex" ? "codex login --device-auth" : CODE_AGENT_LOGIN_COMMANDS[cli];
}

/** What to paste in a coding agent already running on the machine. */
export function runnerAgentPrompt(origin: string, platform: CodeMachinePlatform, code: string): string {
  const shell = platform === "win32" ? "PowerShell (no administrator rights needed)" : "a shell";
  return [
    "Install the minddy runner on this machine, so minddy can run code agent conversations here.",
    "",
    `1. Run this command in ${shell}:`,
    "",
    `   ${runnerInstallCommand(origin, platform, code)}`,
    "",
    `   It installs the runner, pairs it with my minddy account (the pairing code works once, for 15 minutes) and starts it as a service of my user account.`,
    "2. Read the end of its output: it lists the coding agents found on the machine, which of them are ready, and the command that signs in each of the others.",
    "3. Tell me which CLIs are ready, and give me the sign-in commands of the others: I run them myself. Never ask me for a password or a token, and never read or copy the CLIs' credentials.",
    "",
    "Do not change anything else on the machine.",
  ].join("\n");
}
