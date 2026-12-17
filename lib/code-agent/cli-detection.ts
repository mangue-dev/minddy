/**
 * How the desktop shell finds each CLI, asks whether it is signed in and
 * opens its sign-in (MIN-1132). Pure: the shell runs the commands, these
 * functions decide what to run and read what came back. Every check is a
 * local command that starts no model and costs nothing.
 *
 * minddy never sees a credential: sign-in is the CLI's own command, run by
 * the person in a terminal.
 */

import { posixQuote } from "@/lib/desktop/local-runtime-platform";
import type { CodeAgentCli } from "./capabilities";

export interface CliCommandOutput {
  ok: boolean;
  stdout: string;
  /** stdout and stderr together, as the shell collects them. */
  output: string;
}

/** The executable each CLI installs. */
export const CODE_AGENT_EXECUTABLES: Readonly<Record<CodeAgentCli, string>> = {
  claude: "claude",
  codex: "codex",
  opencode: "opencode",
};

/**
 * Where each CLI's own installer puts it, under the home folder (POSIX). The
 * login shell's PATH misses these when the installer only edited `.zshrc`
 * (OpenCode's script does), so they are looked at after PATH.
 */
export const CODE_AGENT_INSTALL_FOLDERS: Readonly<Record<CodeAgentCli, readonly string[]>> = {
  claude: [".local/bin", ".claude/local"],
  codex: [".local/bin"],
  opencode: [".opencode/bin", ".local/bin"],
};

/** The command that tells whether the CLI is signed in, after the executable. */
export const CODE_AGENT_STATUS_ARGS: Readonly<Record<CodeAgentCli, readonly string[]>> = {
  claude: ["auth", "status"],
  codex: ["login", "status"],
  opencode: ["auth", "list"],
};

/** The CLI's own sign-in command, as a person types it. */
export const CODE_AGENT_LOGIN_COMMANDS: Readonly<Record<CodeAgentCli, string>> = {
  claude: "claude auth login",
  codex: "codex login",
  opencode: "opencode auth login",
};

// eslint-disable-next-line no-control-regex -- Strips the ESC colour sequences CLIs print.
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

/** The first version number a `--version` output carries (`2.1.300 (Claude Code)`, `codex-cli 0.178.0`). */
export function parseCliVersion(output: string): string | null {
  return /\b(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)\b/.exec(output.replace(ANSI, ""))?.[1] ?? null;
}

/**
 * Whether the CLI is signed in, from its status command. `claude auth status`
 * prints JSON with `loggedIn` and exits 1 when signed out; `codex login status`
 * exits 0 or 1; `opencode auth list` always exits 0 and counts its stored
 * credentials, plus a section for providers found in the environment.
 */
export function parseCliSignedIn(cli: CodeAgentCli, result: CliCommandOutput): boolean | null {
  switch (cli) {
    case "claude": {
      try {
        const status = JSON.parse(result.stdout) as { loggedIn?: unknown };
        if (typeof status.loggedIn === "boolean") return status.loggedIn;
      } catch {
        // An older CLI printed text: the exit code still says it.
      }
      return result.ok;
    }
    case "codex": {
      const text = result.output.replace(ANSI, "");
      if (/not logged in/i.test(text)) return false;
      if (/logged in/i.test(text)) return true;
      return result.ok ? true : null;
    }
    case "opencode": {
      if (!result.ok) return null;
      const text = result.output.replace(ANSI, "");
      // OpenCode 2 prints one row per credential, ending in "stored".
      if (/\bstored\s*$/im.test(text)) return true;
      const counted = /(\d+)\s+credentials?/i.exec(text);
      if (/\bEnvironment\b/.test(text)) return true;
      return counted ? Number(counted[1]) > 0 : null;
    }
  }
}

/** Double-quoted for `cmd.exe`, which reads `%` and `"` itself. */
function cmdQuote(value: string): string {
  return /^[A-Za-z0-9_./:\\-]+$/.test(value) ? value : `"${value.replaceAll('"', '""')}"`;
}

/**
 * How to open a terminal that runs a sign-in command and stays open. macOS
 * opens a `.command` file the shell writes first (`script`); Windows starts a
 * console that keeps its window; Linux uses the system's default terminal.
 * `null` when the platform has no known way, and the page shows the command.
 */
export function terminalLaunch(platform: NodeJS.Platform, command: string,
  script: string | null): { command: string; args: string[] } | null {
  switch (platform) {
    case "darwin":
      return script ? { command: "open", args: ["-a", "Terminal", script] } : null;
    case "win32":
      return { command: "cmd.exe", args: ["/c", "start", '""', "cmd.exe", "/k", ...command.split(" ").map(cmdQuote)] };
    case "linux":
      return { command: "x-terminal-emulator", args: ["-e", "sh", "-c", `${command}; exec "\${SHELL:-sh}"`] };
    default:
      return null;
  }
}

/** The `.command` file macOS opens in Terminal: a login shell, so the CLI is on PATH. */
/**
 * The sign-in command a terminal runs: from the executable minddy found,
 * since the terminal's shell may not have the CLI's folder on its PATH.
 */
export function loginCommandLine(cli: CodeAgentCli, executable: string | null): string {
  const command = CODE_AGENT_LOGIN_COMMANDS[cli];
  if (!executable) return command;
  return [posixQuote(executable), ...command.split(" ").slice(1)].join(" ");
}

export function macTerminalScript(command: string): string {
  return `#!/bin/zsh -l\n${command}\nrm -f "$0"\n`;
}
