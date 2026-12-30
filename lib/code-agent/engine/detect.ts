import { accessSync, constants, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { CODE_AGENT_CLIS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_AGENT_EXECUTABLES,
  CODE_AGENT_INSTALL_FOLDERS,
  CODE_AGENT_STATUS_ARGS,
  windowsInstallFolders,
  parseCliAccountEmail,
  parseCliSignedIn,
  parseCliVersion,
} from "@/lib/code-agent/cli-detection";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { findWindowsExecutable } from "@/lib/desktop/local-installer";
import { codeAccountEnv, listCodeAccounts, openCodeAccount } from "./accounts";
import { codeEngineHost } from "./host";
import { runTool, toolEnvironment } from "./tools";

/**
 * Which code agent CLIs this computer has (MIN-1132): the executable on the
 * login shell's PATH, else in its installer's folder, its version and
 * whether it is signed in, with each of its accounts. The result is
 * kept until the person asks again (Refresh, or after a sign-in).
 */

const CHECK_TIMEOUT_MS = 15_000;

let cached: Promise<CodeCliStatus[]> | null = null;

function isExecutableFile(candidate: string): boolean {
  try {
    if (!statSync(candidate).isFile()) return false;
    if (process.platform !== "win32") accessSync(candidate, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** The CLI's executable on the login PATH, else in its installer's folder, or null. */
export async function findCodeCli(cli: CodeAgentCli): Promise<string | null> {
  const env = await toolEnvironment();
  const value = (key: string) => env[Object.keys(env).find((name) => name.toUpperCase() === key) ?? key];
  const pathValue = value("PATH");
  const name = CODE_AGENT_EXECUTABLES[cli];
  if (process.platform === "win32") {
    // An npm install leaves `<name>.cmd` and `<name>.ps1`; the native installers a `.exe`.
    const folders = windowsInstallFolders(cli, os.homedir(), value("APPDATA"));
    return findWindowsExecutable(name, [pathValue, ...folders].filter(Boolean).join(";"), isExecutableFile, value("PATHEXT"));
  }
  for (const folder of (pathValue ?? "").split(path.delimiter)) {
    if (!path.isAbsolute(folder)) continue;
    const candidate = path.join(folder, name);
    if (isExecutableFile(candidate)) return candidate;
  }
  for (const folder of CODE_AGENT_INSTALL_FOLDERS[cli]) {
    const candidate = path.join(os.homedir(), folder, name);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

/** Whether a CLI is signed in with an account, and as whom when it says so. */
async function readSignIn(cli: CodeAgentCli, executable: string, folder: string | null): Promise<{ signedIn: boolean | null; email?: string }> {
  const status = await runTool([executable, ...CODE_AGENT_STATUS_ARGS[cli]], { timeoutMs: CHECK_TIMEOUT_MS, env: codeAccountEnv(cli, folder) });
  if (status.failure === "timeout") return { signedIn: null };
  const email = parseCliAccountEmail(cli, status);
  return { signedIn: parseCliSignedIn(cli, status), ...(email ? { email } : {}) };
}

async function detect(cli: CodeAgentCli): Promise<CodeCliStatus> {
  const executable = await findCodeCli(cli);
  if (!executable) return { cli, installed: false, version: null, signedIn: null };
  const data = codeEngineHost().dataFolder();
  const [version, main, accounts] = await Promise.all([
    runTool([executable, "--version"], { timeoutMs: CHECK_TIMEOUT_MS }),
    readSignIn(cli, executable, null),
    Promise.all((data ? listCodeAccounts(data, cli) : []).map(async ({ id, name }) => {
      const account = await openCodeAccount(cli, id).catch(() => null);
      return { id, name, ...(account ? await readSignIn(cli, executable, account.folder) : { signedIn: null }) };
    })),
  ]);
  return {
    cli,
    installed: true,
    version: parseCliVersion(version.output),
    ...main,
    ...(accounts.length > 0 ? { accounts } : {}),
  };
}

export function detectCodeClis(refresh = false): Promise<CodeCliStatus[]> {
  if (refresh || !cached) {
    const pending = Promise.all(CODE_AGENT_CLIS.map(detect));
    cached = pending;
    // A failed detection is not kept: the next call tries again.
    pending.catch(() => {
      if (cached === pending) cached = null;
    });
  }
  return cached;
}
