import { realpathSync } from "node:fs";
import path from "node:path";

import { readyCodeClis } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { detectCodeClis } from "@/lib/code-agent/engine/detect";
import { setCodeEngineHost } from "@/lib/code-agent/engine/host";
import { gitTopLevel, linkCodeRepo } from "@/lib/code-agent/engine/repo-store";
import { runTool } from "@/lib/code-agent/engine/tools";
import { CODE_MACHINE_PLATFORMS, type CodeMachinePlatform } from "@/lib/code-agent/remote";
import { runnerCliLoginCommand } from "@/lib/code-agent/runner-install";
import { normalizePairingCode } from "@/lib/code-agent/runner-protocol";
import { accountLines, runAccountCommand } from "./accounts";
import { agentLines, readyAgentNames, runAgentCommand } from "./agents";
import { RunnerApi, RunnerOutdatedError, RunnerRevokedError, pairRunner } from "./api";
import { readCredentials, removeCredentials, writeCredentials, type RunnerCredentials } from "./credentials";
import { createRunnerMachine } from "./engine";
import { createRunnerLog } from "./log";
import { RunnerLoop } from "./loop";
import { runnerPaths } from "./paths";
import { parseRemote } from "./repos";
import {
  EXIT_RESTART, EXIT_STOP, installService, restartOutsideService, serviceInstalled, uninstallService,
} from "./service";
import { holdRunnerLock, runnerLockAddress } from "./single-instance";
import { installLatestRunner } from "./update";

/**
 * `minddy-runner` (MIN-1212): minddy's code agent engine without a window, on
 * a machine its owner keeps for it. Its output is the runner's own words,
 * in English, as the CLIs it drives speak.
 */

declare const __RUNNER_VERSION__: string;
const VERSION = typeof __RUNNER_VERSION__ === "string" ? __RUNNER_VERSION__ : "0.0.0";

const paths = runnerPaths();
const script = (() => {
  try {
    return realpathSync(process.argv[1] ?? "");
  } catch {
    return path.resolve(process.argv[1] ?? "");
  }
})();

setCodeEngineHost({ version: () => VERSION, extraToolPaths: () => [], dataFolder: () => paths.config });

function platform(): CodeMachinePlatform {
  const current = process.platform as string;
  if (!(CODE_MACHINE_PLATFORMS as readonly string[]).includes(current)) {
    throw new Error(`minddy-runner does not run on ${process.platform}.`);
  }
  return current as CodeMachinePlatform;
}

const USAGE = `minddy-runner ${VERSION}: minddy's code agent on this machine.

Usage:
  minddy-runner pair <code> --server <url>     Pair this machine with your minddy account
  minddy-runner start                          Run in the foreground
  minddy-runner service install|uninstall      Start with the machine, as this account
  minddy-runner status                         Show the pairing, the CLIs and the service
  minddy-runner account list                   Show the accounts added to Claude Code and Codex
  minddy-runner account add <cli> <name>       Add another account to claude or codex and sign it in
  minddy-runner account login <cli> <name>     Sign in an added account again
  minddy-runner account remove <cli> <name>    Sign an added account out and remove it
  minddy-runner agent list                     Show the agents added by their command, and those shared
  minddy-runner agent add <name> <command> [arguments]
                                               Add any agent that speaks the Agent Client Protocol
  minddy-runner agent share <name>             Let the members this machine is shared with run it:
                                               antigravity, copilot, kimi or an added agent
  minddy-runner agent unshare <name>           Keep it to yourself again
  minddy-runner agent remove <name>            Remove an added agent
  minddy-runner repo add <folder>              Use a folder already cloned here for its projects
  minddy-runner update                         Install the latest version
  minddy-runner logout                         Remove this machine from minddy and forget its token
`;

function requireCredentials(): RunnerCredentials {
  const credentials = readCredentials(paths.credentials);
  if (!credentials) {
    console.error("This machine is not paired. In minddy, open Settings, Computers, Add a computer, then run: minddy-runner pair <code>");
    process.exit(78);
  }
  return credentials;
}

function apiFor(credentials: RunnerCredentials): RunnerApi {
  return new RunnerApi({ ...credentials, version: VERSION });
}

function serverOption(args: string[]): string {
  const index = args.indexOf("--server");
  // No default: the runner pairs with the instance that gave the code, Cloud or self-hosted.
  const value = index >= 0 ? args[index + 1] : process.env.MINDDY_SERVER;
  if (!value) throw new Error("Give the address of your minddy: minddy-runner pair <code> --server <url>");
  const url = new URL(value);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("The server must use https.");
  }
  return url.origin;
}

function pairedWith(credentials: Pick<RunnerCredentials, "origin" | "account">): string {
  return credentials.account ? `${credentials.origin} as ${credentials.account}` : credentials.origin;
}

async function pair(args: string[]): Promise<void> {
  const code = normalizePairingCode(args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--server") ?? "");
  if (!code) throw new Error("Give the pairing code minddy shows, like ABCD-2345.");
  const origin = serverOption(args);
  // Pairing over it would leave the first machine's token working, with nothing here to end it.
  const held = readCredentials(paths.credentials);
  if (held && !await apiFor(held).revoked()) {
    throw new Error(`This machine is already paired with ${pairedWith(held)}. Run "minddy-runner logout" first.`);
  }
  let pairing;
  try {
    pairing = await pairRunner(origin, { code, platform: platform(), version: VERSION });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_code") {
      throw new Error("This pairing code is wrong, already used or expired. Get a new one in minddy.");
    }
    throw error;
  }
  writeCredentials(paths.credentials, { origin, ...pairing });
  console.log(`Paired with ${pairedWith({ origin, ...pairing })}.`);
  if (pairing.account) console.log("Not your account? Run \"minddy-runner logout\": conversations started from it run commands on this machine.");
  await printClis();
}

async function printClis(): Promise<void> {
  const statuses = await detectCodeClis(true);
  const { clis: ready } = readyCodeClis(statuses);
  const names = ready.flatMap((cli) => cli === "acp" ? readyAgentNames(statuses) : [CODE_AGENT_CLI_LABELS[cli]]);
  console.log(names.length > 0
    ? `Ready: ${names.join(", ")}.`
    : "No coding agent CLI is ready yet.");
  for (const status of statuses) {
    // An added agent signs in its own way, which minddy does not know.
    if (!status.installed || status.cli === "acp") continue;
    if (status.signedIn === false) {
      console.log(`${CODE_AGENT_CLI_LABELS[status.cli]} is installed but not signed in. Run: ${runnerCliLoginCommand(status.cli)}`);
    }
  }
  for (const line of [...accountLines(statuses), ...agentLines(statuses)]) console.log(line);
  if (statuses.every((status) => !status.installed)) {
    console.log("Install Claude Code, Codex, OpenCode, Antigravity, GitHub Copilot or Kimi Code on this machine, sign in, and minddy sees it within a minute.");
  }
  if (process.platform === "win32" && !(await runTool(["git", "--version"], { timeoutMs: 10_000 })).ok) {
    console.log("Git for Windows is missing: Claude Code and the runner need it. Install it from https://git-scm.com/download/win");
  }
}

async function start(): Promise<void> {
  const credentials = requireCredentials();
  const api = apiFor(credentials);
  const log = createRunnerLog(paths.log, process.stdout.isTTY ? (line) => process.stdout.write(line) : () => {});
  // The service at boot, a start by hand, an update: one runner at a time.
  if (!await holdRunnerLock(runnerLockAddress(paths.config))) {
    log("Another minddy runner already runs for this account on this machine: this one stops.");
    process.exit(EXIT_STOP);
  }
  const machine = createRunnerMachine({ config: paths.config, api });
  const loop = new RunnerLoop({
    api, machine, version: VERSION, platform: platform(), log,
    repositories: { config: paths.config, repositories: paths.repositories },
    update: () => installLatestRunner(script),
    exit: (code) => {
      if (code === EXIT_RESTART) restartOutsideService(paths.config);
      process.exit(code);
    },
  });
  log(`minddy-runner ${VERSION} started for ${credentials.origin}.`);
  loop.start();
  let stopping = false;
  const stop = (signal: string) => {
    if (stopping) return;
    stopping = true;
    log(`Stopping (${signal}).`);
    void loop.stop().finally(() => process.exit(EXIT_STOP));
  };
  process.on("SIGTERM", () => stop("SIGTERM"));
  process.on("SIGINT", () => stop("SIGINT"));
  // Windows sends no SIGTERM: a console that closes or a task that ends sends SIGBREAK or SIGHUP.
  process.on("SIGHUP", () => stop("SIGHUP"));
  if (process.platform === "win32") process.on("SIGBREAK", () => stop("SIGBREAK"));
}

async function status(): Promise<void> {
  console.log(`minddy-runner ${VERSION}`);
  const credentials = readCredentials(paths.credentials);
  console.log(credentials ? `Paired with ${pairedWith(credentials)}, machine ${credentials.deviceId}.` : "Not paired.");
  console.log(`Service: ${serviceInstalled(paths.config) ? "installed" : "not installed"}.`);
  console.log(`Settings and log: ${paths.config}`);
  console.log(`Clones: ${paths.repositories}`);
  await printClis();
  if (credentials) {
    try {
      // A read only: a heartbeat from here would replace the service's own report.
      await apiFor(credentials).workingSessions();
      console.log(`${credentials.origin} accepts this machine.`);
    } catch (error) {
      if (error instanceof RunnerOutdatedError) console.log("This version is too old for your minddy. Run: minddy-runner update");
      else if (error instanceof RunnerRevokedError) console.log("This machine was removed from minddy. Pair it again: minddy-runner pair <code>");
      else console.log(`Could not reach ${credentials.origin}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

async function repoAdd(args: string[]): Promise<void> {
  const folder = args[0];
  if (!folder) throw new Error("Give the folder of a git repository: minddy-runner repo add <folder>");
  const top = await gitTopLevel(path.resolve(folder));
  if (!top) throw new Error(`${folder} is not in a git repository, which this command finds the project from. To use a folder without git, choose it in minddy, under the message field of a new conversation.`);
  const remote = await runTool(["git", "remote", "get-url", "origin"], { cwd: top, timeoutMs: 10_000 });
  const parsed = remote.ok ? parseRemote(remote.stdout) : null;
  if (!parsed) throw new Error("Its origin remote is not a GitHub or GitLab repository.");
  const projectIds = await apiFor(requireCredentials()).projectsOf(parsed.provider, parsed.fullName);
  if (projectIds.length === 0) throw new Error(`None of your minddy projects links ${parsed.fullName}.`);
  for (const projectId of projectIds) await linkCodeRepo(paths.config, projectId, top);
  console.log(`${top} is now used for ${projectIds.length} project${projectIds.length === 1 ? "" : "s"} linked to ${parsed.fullName}.`);
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case "pair":
      return pair(args);
    case "start":
      return start();
    case "service": {
      if (args[0] === "install") {
        requireCredentials();
        const notes = installService({ node: process.execPath, script, pathEnv: process.env.PATH ?? "" }, paths.config);
        console.log("The runner is installed as a service and started.");
        for (const note of notes) console.log(note);
        return;
      }
      if (args[0] === "uninstall") {
        uninstallService(paths.config);
        console.log("The service is removed. The machine stays paired.");
        return;
      }
      break;
    }
    case "status":
      return status();
    case "account":
      return runAccountCommand(paths.config, args, () => detectCodeClis(true));
    case "agent":
      return runAgentCommand(paths.config, args, () => detectCodeClis(true));
    case "repo":
      if (args[0] === "add") return repoAdd(args.slice(1));
      break;
    case "update": {
      const outcome = await installLatestRunner(script);
      if (!outcome.ok) throw new Error(outcome.message ?? "The update failed.");
      console.log("Updated.");
      if (serviceInstalled(paths.config)) {
        installService({ node: process.execPath, script, pathEnv: process.env.PATH ?? "" }, paths.config);
        console.log("The service runs the new version.");
      }
      return;
    }
    case "logout": {
      const credentials = readCredentials(paths.credentials);
      uninstallService(paths.config);
      const removed = credentials ? await apiFor(credentials).remove() : true;
      removeCredentials(paths.credentials);
      console.log(removed
        ? "This machine is removed from minddy and its token is forgotten."
        : "This machine's token is forgotten here, but minddy could not be reached: remove the computer in minddy's settings, or its token keeps working.");
      return;
    }
    case "--version":
    case "-v":
      console.log(VERSION);
      return;
    default:
      break;
  }
  console.log(USAGE);
  if (command && command !== "help" && command !== "--help") process.exitCode = 64;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
