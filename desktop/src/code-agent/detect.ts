import { accessSync, constants, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { CODE_AGENT_CLIS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_AGENT_EXECUTABLES,
  CODE_AGENT_INSTALL_FOLDERS,
  CODE_AGENT_STATUS_ARGS,
  windowsInstallFolders,
  parseCliSignedIn,
  parseCliVersion,
} from "@/lib/code-agent/cli-detection";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { findWindowsExecutable } from "@/lib/desktop/local-installer";
import { runTool, toolEnvironment } from "../local-toolchain";

/**
 * Which code agent CLIs this computer has (MIN-1132): the executable on the
 * login shell's PATH, else in its installer's folder, its version and
 * whether it is signed in. The result is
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

async function detect(cli: CodeAgentCli): Promise<CodeCliStatus> {
  const executable = await findCodeCli(cli);
  if (!executable) return { cli, installed: false, version: null, signedIn: null };
  const [version, status] = await Promise.all([
    runTool([executable, "--version"], { timeoutMs: CHECK_TIMEOUT_MS }),
    runTool([executable, ...CODE_AGENT_STATUS_ARGS[cli]], { timeoutMs: CHECK_TIMEOUT_MS }),
  ]);
  return {
    cli,
    installed: true,
    version: parseCliVersion(version.output),
    signedIn: status.failure === "timeout" ? null : parseCliSignedIn(cli, status),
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
