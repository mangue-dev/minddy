import { accessSync, constants, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { isSharedOnRequest } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLIS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_AGENT_EXECUTABLES,
  CODE_AGENT_INSTALL_FOLDERS,
  CODE_AGENT_KEY_VARIABLES,
  CODE_AGENT_STATUS_ARGS,
  windowsInstallFolders,
  parseCliAccountEmail,
  parseCliSignedIn,
  parseCliVersion,
} from "@/lib/code-agent/cli-detection";
import { customAgentLine, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { findWindowsExecutable, windowsProgramFile } from "@/lib/desktop/local-installer";
import { codeAccountEnv, codeAccountPath, listCodeAccounts, openCodeAccount } from "./accounts";
import { readAcpSignIn } from "./acp";
import { customAgentProgram, isCodeCliShared, isCustomAgentShared, readCustomAgent } from "./custom-agents";
import { codeEngineHost } from "./host";
import { forgetLoginPath, runTool, toolEnvironment } from "./tools";

/**
 * Which code agent CLIs this computer has (MIN-1132): the executable on the
 * login shell's PATH, else in its installer's folder, its version and
 * whether it is signed in, with each of its accounts. The result is
 * kept until the person asks again (Refresh, or after a sign-in).
 */

const CHECK_TIMEOUT_MS = 15_000;

let cached: Promise<CodeCliStatus[]> | null = null;

/** Copilot has no command that tells whether it is signed in: it takes starting it, for seconds. */
let copilotSignIn: { at: number; signedIn: boolean | null; files: string } | null = null;
/** A sign-in that changes none of the files below shows by then. */
const SIGNED_OUT_KEPT_MS = 5 * 60_000;

/** The dates of the files that a sign-in to Copilot, or to the GitHub CLI whose account it takes, writes to. */
function copilotSignInFiles(env: NodeJS.ProcessEnv): string {
  const copilot = env.COPILOT_HOME || path.join(os.homedir(), ".copilot");
  const gh = env.GH_CONFIG_DIR || path.join(env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "gh");
  return [path.join(copilot, "config.json"), path.join(gh, "hosts.yml")]
    .map((file) => statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0).join();
}

async function readCopilotSignIn(keptMs: number): Promise<boolean | null> {
  const env = await toolEnvironment();
  // Someone may be signing in, and waits to see it: signed out is kept for less, and only while nothing was written.
  const kept = copilotSignIn?.signedIn === false
    ? (copilotSignIn.files === copilotSignInFiles(env) ? Math.min(keptMs, SIGNED_OUT_KEPT_MS) : 0) : keptMs;
  if (!copilotSignIn || Date.now() - copilotSignIn.at >= kept) {
    const signedIn = await readAcpSignIn("copilot", CHECK_TIMEOUT_MS).catch(() => null);
    copilotSignIn = { at: Date.now(), signedIn, files: copilotSignInFiles(env) };
  }
  return copilotSignIn.signedIn;
}

function isExecutableFile(candidate: string): boolean {
  try {
    if (!statSync(candidate).isFile()) return false;
    if (process.platform !== "win32") accessSync(candidate, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

const variable = (env: NodeJS.ProcessEnv, key: string) => env[Object.keys(env).find((name) => name.toUpperCase() === key) ?? key];

/** A program on the login PATH, else in one of the folders given, or null. */
async function findProgram(name: string, folders?: (env: NodeJS.ProcessEnv) => readonly string[]): Promise<string | null> {
  return findOnPath(name, await toolEnvironment(), folders);
}

/** The same, on the PATH of an environment. */
export function findOnPath(name: string, env: NodeJS.ProcessEnv, folders: (env: NodeJS.ProcessEnv) => readonly string[] = () => []): string | null {
  const pathValue = variable(env, "PATH");
  if (process.platform === "win32") {
    // An npm install leaves `<name>.cmd` and `<name>.ps1`; the native installers a `.exe`.
    return findWindowsExecutable(name, [pathValue, ...folders(env)].filter(Boolean).join(";"), isExecutableFile, variable(env, "PATHEXT"));
  }
  for (const folder of [...(pathValue ?? "").split(path.delimiter), ...folders(env)]) {
    if (!path.isAbsolute(folder)) continue;
    const candidate = path.join(folder, name);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

/** The CLI's executable on the login PATH, else in its installer's folder, or null. */
export async function findCodeCli(cli: CodeAgentCli): Promise<string | null> {
  const name = CODE_AGENT_EXECUTABLES[cli];
  if (!name) return null;
  return findProgram(name, (env) => (process.platform === "win32"
    ? windowsInstallFolders(cli, os.homedir(), variable(env, "APPDATA"), variable(env, "LOCALAPPDATA"))
    : CODE_AGENT_INSTALL_FOLDERS[cli].map((folder) => path.join(os.homedir(), folder))));
}

/** The program of an agent the person added, or null when this machine does not have it. */
export async function findCustomAgent(agent: CustomAgentCommand): Promise<string | null> {
  const program = customAgentProgram(agent);
  if (!/[\\/]/.test(program)) return findProgram(program);
  if (process.platform === "win32") return windowsProgramFile(program, isExecutableFile, variable(await toolEnvironment(), "PATHEXT"));
  return isExecutableFile(program) ? program : null;
}

/** Whether a CLI is signed in with an account, and as whom when it says so. */
async function readSignIn(cli: CodeAgentCli, executable: string, folder: string | null, keptMs: number): Promise<{ signedIn: boolean | null; email?: string }> {
  const key = CODE_AGENT_KEY_VARIABLES[cli];
  if (key && (await toolEnvironment())[key]) return { signedIn: true };
  if (cli === "copilot") return { signedIn: await readCopilotSignIn(keptMs) };
  const status = await runTool([executable, ...CODE_AGENT_STATUS_ARGS[cli]], { timeoutMs: CHECK_TIMEOUT_MS, env: codeAccountEnv(cli, folder) });
  if (status.failure === "timeout") return { signedIn: null };
  const email = parseCliAccountEmail(cli, status);
  return { signedIn: parseCliSignedIn(cli, status), ...(email ? { email } : {}) };
}

/** The agents the person added: each stands or falls with its program, and none says whether it is signed in. */
async function detectCustomAgents(): Promise<CodeCliStatus> {
  const data = codeEngineHost().dataFolder();
  const accounts = await Promise.all((data ? listCodeAccounts(data, "acp") : []).map(async (account) => {
    const agent = readCustomAgent(codeAccountPath(data!, account));
    const found = agent && await findCustomAgent(agent);
    return { id: account.id, name: account.name, signedIn: found ? null : false, ...(agent ? { command: customAgentLine(agent) } : {}),
      ...(isCustomAgentShared(codeAccountPath(data!, account)) ? { shared: true } : {}) };
  }));
  return { cli: "acp", installed: accounts.some(({ signedIn }) => signedIn !== false), version: null, signedIn: null,
    ...(accounts.length > 0 ? { accounts } : {}) };
}

async function detect(cli: CodeAgentCli, keptMs: number): Promise<CodeCliStatus> {
  if (cli === "acp") return detectCustomAgents();
  const executable = await findCodeCli(cli);
  if (!executable) return { cli, installed: false, version: null, signedIn: null };
  const data = codeEngineHost().dataFolder();
  const [version, main, accounts] = await Promise.all([
    runTool([executable, "--version"], { timeoutMs: CHECK_TIMEOUT_MS }),
    readSignIn(cli, executable, null, keptMs),
    Promise.all((data ? listCodeAccounts(data, cli) : []).map(async ({ id, name }) => {
      const account = await openCodeAccount(cli, id).catch(() => null);
      return { id, name, ...(account ? await readSignIn(cli, executable, account.folder, keptMs) : { signedIn: null }) };
    })),
  ]);
  // AWS has a command of the same name.
  if (cli === "copilot" && version.ok && !/github copilot/i.test(version.output)) return { cli, installed: false, version: null, signedIn: null };
  return {
    cli,
    installed: true,
    version: parseCliVersion(version.output),
    ...main,
    ...(data && isSharedOnRequest(cli) && isCodeCliShared(data, cli) ? { shared: true } : {}),
    ...(accounts.length > 0 ? { accounts } : {}),
  };
}

/** `keptMs`: how old an answer that takes starting an agent may be, for a caller that checks every minute. */
export function detectCodeClis(refresh = false, keptMs = 0): Promise<CodeCliStatus[]> {
  if (refresh || !cached) {
    // The person asks again: a program installed since may be in a folder its installer added to PATH.
    if (refresh && keptMs === 0) forgetLoginPath();
    const pending = Promise.all(CODE_AGENT_CLIS.map((cli) => detect(cli, keptMs)));
    cached = pending;
    // A failed detection is not kept: the next call tries again.
    pending.catch(() => {
      if (cached === pending) cached = null;
    });
  }
  return cached;
}
