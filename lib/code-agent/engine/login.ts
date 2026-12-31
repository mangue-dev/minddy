import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { hasCodeAccounts } from "@/lib/code-agent/accounts";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_AGENT_LOGIN_COMMANDS,
  CODE_AGENT_LOGOUT_ARGS,
  loginCommandLine,
  macTerminalScript,
  terminalLaunch,
  windowsLoginCommandLine,
} from "@/lib/code-agent/cli-detection";
import type { CodeLoginResult } from "@/lib/code-agent/desktop";
import { codeAccountEnv, deleteCodeAccount, openCodeAccount } from "./accounts";
import { findCodeCli } from "./detect";
import { codeEngineHost } from "./host";
import { runTool } from "./tools";

const LOGOUT_TIMEOUT_MS = 15_000;

/** The command to type in PowerShell when no console could be opened. */
function windowsManualLogin(cli: CodeAgentCli, env: Readonly<Record<string, string | undefined>>): string {
  const variables = Object.entries(env).flatMap(([key, value]) => (value === undefined ? [] : [`$env:${key}='${value.replaceAll("'", "''")}'`]));
  return [...variables, CODE_AGENT_LOGIN_COMMANDS[cli]].join("; ");
}

/**
 * Opens the CLI's own sign-in in the system's terminal (MIN-1132). The
 * person signs in there, through the CLI's flow; minddy sees no credential.
 * Where no terminal can be opened, the page shows the command to run. Null when
 * the account is not on this machine.
 */
export async function openCodeCliLogin(cli: CodeAgentCli, accountId: string | null = null): Promise<CodeLoginResult | null> {
  const account = await openCodeAccount(cli, accountId);
  // An agent the person added signs in its own way, which minddy does not know.
  if (!account || !CODE_AGENT_LOGIN_COMMANDS[cli]) return null;
  const env = codeAccountEnv(cli, account.folder);
  const windows = process.platform === "win32";
  const command = windows ? windowsManualLogin(cli, env) : loginCommandLine(cli, null, env);
  // The terminal's shell may not have the CLI's folder on its PATH.
  const executable = await findCodeCli(cli);
  const run = windows ? windowsLoginCommandLine(cli, executable) : loginCommandLine(cli, executable, env);
  let script: string | null = null;
  if (process.platform === "darwin") {
    script = path.join(mkdtempSync(path.join(os.tmpdir(), "minddy-login-")), `${cli}-login.command`);
    writeFileSync(script, macTerminalScript(run), { mode: 0o700 });
  }
  const launch = terminalLaunch(process.platform, run, script);
  if (!launch) return { opened: false, command };
  const opened = await new Promise<boolean>((resolve) => {
    const child = spawn(launch.command, launch.args, {
      stdio: "ignore",
      detached: true,
      windowsHide: false,
      // A Windows console starts with it; the other terminals read the account's folder on the line.
      env: { ...process.env, ...env },
      windowsVerbatimArguments: launch.windowsVerbatimArguments,
    });
    child.once("error", () => resolve(false));
    child.once("spawn", () => {
      child.unref();
      resolve(true);
    });
  });
  return { opened, command };
}

/**
 * Removes an account added to a CLI: signs it out, so its credentials end with
 * the CLI's provider and leave the system's keychain, then deletes its folder.
 * One that cannot be signed out (offline, no CLI any more) goes all the same.
 */
export async function removeCodeCliAccount(cli: CodeAgentCli, accountId: string): Promise<boolean> {
  const data = codeEngineHost().dataFolder();
  if (!data || !hasCodeAccounts(cli)) return false;
  const account = await openCodeAccount(cli, accountId);
  const executable = await findCodeCli(cli);
  const logout = CODE_AGENT_LOGOUT_ARGS[cli];
  if (account?.folder && executable && logout) {
    await runTool([executable, ...logout], { timeoutMs: LOGOUT_TIMEOUT_MS, env: codeAccountEnv(cli, account.folder) });
  }
  return deleteCodeAccount(data, cli, accountId);
}
