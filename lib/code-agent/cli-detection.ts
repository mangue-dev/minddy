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
import type { CodeAccountCli } from "./accounts";
import type { CodeAgentCli } from "./capabilities";

export interface CliCommandOutput {
  ok: boolean;
  stdout: string;
  /** stdout and stderr together, as the shell collects them. */
  output: string;
}

/** The executable each CLI installs. The agents a person adds (`acp`) each have their own (custom-agents.ts). */
export const CODE_AGENT_EXECUTABLES: Readonly<Record<CodeAgentCli, string>> = {
  claude: "claude",
  codex: "codex",
  opencode: "opencode",
  antigravity: "agy",
  copilot: "copilot",
  kimi: "kimi",
  acp: "",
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
  antigravity: [".local/bin"],
  copilot: [".local/bin"],
  kimi: [".kimi-code/bin", ".local/bin"],
  acp: [],
};

/**
 * Where a Windows install puts each CLI, looked at after PATH: npm's global
 * folder (`%APPDATA%\\npm`), Claude Code's native installer
 * (`%USERPROFILE%\\.local\\bin`), Antigravity's
 * (`%LOCALAPPDATA%\\agy\\bin`) and Kimi Code's
 * (`%USERPROFILE%\\.kimi-code\\bin`). PATH may miss them when the CLI was
 * installed after the app started.
 */
export function windowsInstallFolders(cli: CodeAgentCli, home: string, appData: string | undefined, localAppData?: string): string[] {
  const join = (base: string, folder: string) => `${base.replace(/[\\/]+$/, "")}\\${folder}`;
  const folders = appData ? [join(appData, "npm")] : [];
  if (cli === "claude") folders.push(join(home, ".local\\bin"));
  if (cli === "antigravity" && localAppData) folders.push(join(localAppData, "agy\\bin"));
  if (cli === "kimi") folders.push(join(home, ".kimi-code\\bin"));
  return folders;
}

/**
 * The command that tells whether the CLI is signed in, after the executable.
 * Empty for one that has none: GitHub Copilot is asked over its own protocol
 * (`readAcpSignIn`).
 */
export const CODE_AGENT_STATUS_ARGS: Readonly<Record<CodeAgentCli, readonly string[]>> = {
  claude: ["auth", "status"],
  codex: ["login", "status"],
  opencode: ["auth", "list"],
  antigravity: ["login", "--status"],
  copilot: [],
  kimi: ["provider", "list"],
  acp: [],
};

/** A key in the environment that a CLI runs on without a sign-in, which its status command does not count. */
export const CODE_AGENT_KEY_VARIABLES: Readonly<Partial<Record<CodeAgentCli, string>>> = {
  antigravity: "GEMINI_API_KEY",
};

/** The CLI's own sign-in command, as a person types it. Empty for an agent the person added: only they know it. */
export const CODE_AGENT_LOGIN_COMMANDS: Readonly<Record<CodeAgentCli, string>> = {
  claude: "claude auth login",
  codex: "codex login",
  opencode: "opencode auth login",
  antigravity: "agy login",
  copilot: "copilot login",
  kimi: "kimi login",
  acp: "",
};

// eslint-disable-next-line no-control-regex -- Strips the ESC colour sequences CLIs print.
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;

/** The first version number a `--version` output carries (`2.1.300 (Claude Code)`, `codex-cli 0.178.0`, `opencode v2.6.1`). */
export function parseCliVersion(output: string): string | null {
  return /\bv?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)\b/.exec(output.replace(ANSI, ""))?.[1] ?? null;
}

/**
 * Whether the CLI is signed in, from its status command. `claude auth status`
 * prints JSON with `loggedIn` and exits 1 when signed out; `codex login status`
 * exits 0 or 1; `opencode auth list` always exits 0 and counts its stored
 * credentials, plus a section for providers found in the environment.
 * `agy login --status` exits 0 or 1; `kimi provider list` always exits 0 and
 * lists what a sign-in or the settings added.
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
    case "antigravity":
      if (/not signed in/i.test(result.output)) return false;
      return result.ok ? true : null;
    case "kimi":
      if (/no providers? configured/i.test(result.output)) return false;
      return result.ok && result.stdout.trim() !== "" ? true : null;
    case "copilot":
    case "acp":
      return null;
  }
}

/** The address of the account a CLI is signed in with, where its status says it: Claude Code's. */
export function parseCliAccountEmail(cli: CodeAgentCli, result: CliCommandOutput): string | null {
  if (cli !== "claude") return null;
  try {
    const { loggedIn, email } = JSON.parse(result.stdout) as { loggedIn?: unknown; email?: unknown };
    return loggedIn === true && typeof email === "string" && email.length <= 320 ? email : null;
  } catch {
    return null;
  }
}

/** The command that signs a CLI out of an account that goes away, after the executable. */
export const CODE_AGENT_LOGOUT_ARGS: Readonly<Partial<Record<CodeAccountCli, readonly string[]>>> = {
  claude: ["auth", "logout"],
  codex: ["logout"],
};

/**
 * How to open a terminal that runs a sign-in command and stays open. macOS
 * opens a `.command` file the shell writes first (`script`); Windows starts a
 * console that keeps its window; Linux uses the system's default terminal.
 * `null` when the platform has no known way, and the page shows the command.
 */
export function terminalLaunch(platform: NodeJS.Platform, command: string,
  script: string | null): { command: string; args: string[]; windowsVerbatimArguments?: true } | null {
  switch (platform) {
    case "darwin":
      return script ? { command: "open", args: ["-a", "Terminal", script] } : null;
    case "win32":
      // One command line, kept as it is: `start` gives the console its own
      // window, and `/k` keeps it open once the sign-in ends.
      return { command: "cmd.exe", args: ["/d", "/c", "start", '""', "cmd.exe", "/k", `"${command}"`], windowsVerbatimArguments: true };
    case "linux":
      return { command: "x-terminal-emulator", args: ["-e", "sh", "-c", `${command}; exec "\${SHELL:-sh}"`] };
    default:
      return null;
  }
}

/**
 * The ways to open the system's terminal in a folder (MIN-1278), the first
 * that starts being the one. Windows and Linux terminals open in the folder
 * they are started from, so its name never goes through a shell. There, a
 * program named without its path could be one the repository holds: Windows
 * looks in the current folder first.
 */
export function folderTerminalLaunches(platform: NodeJS.Platform, folder: string,
  systemRoot = "C:\\Windows"): Array<{ command: string; args: string[]; windowsVerbatimArguments?: true }> {
  switch (platform) {
    case "darwin":
      return [{ command: "/usr/bin/open", args: ["-a", "Terminal", folder] }];
    case "win32": {
      const system = `${systemRoot}\\System32`;
      return [{
        command: `${system}\\cmd.exe`,
        args: ["/d", "/c", "start", '""', `"${system}\\WindowsPowerShell\\v1.0\\powershell.exe"`, "-NoLogo"],
        windowsVerbatimArguments: true,
      }];
    }
    case "linux":
      return ["x-terminal-emulator", "xdg-terminal-exec", "gnome-terminal", "konsole", "xterm"].map((command) => ({ command, args: [] }));
    default:
      return [];
  }
}

/**
 * The sign-in command a Windows console runs, from the executable minddy
 * found (its PATH may miss the CLI's folder). The executable is quoted for
 * the console that runs it; the characters `cmd.exe` reads outside quotes are
 * escaped for the one that starts it, which sees the path unquoted.
 */
export function windowsLoginCommandLine(cli: CodeAgentCli, executable: string | null): string {
  const command = CODE_AGENT_LOGIN_COMMANDS[cli];
  if (!executable) return command;
  return [`"${executable.replace(/([&|<>^])/g, "^$1")}"`, ...command.split(" ").slice(1)].join(" ");
}

/**
 * The sign-in command a terminal runs: from the executable minddy found,
 * since the terminal's shell may not have the CLI's folder on its PATH.
 */
export function loginCommandLine(cli: CodeAgentCli, executable: string | null,
  env: Readonly<Record<string, string | undefined>> = {}): string {
  const [name, ...args] = CODE_AGENT_LOGIN_COMMANDS[cli].split(" ");
  // The terminal starts from its own environment: an account's folder is said on the line itself.
  const variables = Object.entries(env).flatMap(([key, value]) => (value === undefined ? [] : [`${key}=${posixQuote(value)}`]));
  return [...variables, executable ? posixQuote(executable) : name, ...args].join(" ");
}

/** The `.command` file macOS opens in Terminal: a login shell, so the CLI is on PATH. */
export function macTerminalScript(command: string): string {
  return `#!/bin/zsh -l\n${command}\nrm -f "$0"\n`;
}
