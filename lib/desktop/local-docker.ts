/**
 * Docker, as the desktop app drives it for the local instance (MIN-1147).
 *
 * The person never opens Docker: the app installs it, starts it in the
 * background, checks its version and says in plain words what is wrong. This
 * module reads what the `docker` client reports and decides what to do; it is
 * pure so every state can be tested. `desktop/src/local-docker.ts` runs it.
 */

import type { ProbeOutput } from "./local-installer";

/**
 * The oldest Docker Engine the local instance supports: the same floor as the
 * server installation (`deploy/self-hosted/compatibility.json`,
 * `containerRuntime.dockerEngineMinimum`). A test keeps the two equal.
 */
export const DOCKER_ENGINE_MINIMUM = "27.0.0";

/** `docker version` answers for both ends; the server side needs the daemon. */
export const DOCKER_VERSION_PROBE = ["docker", "version", "--format", "{{.Client.Version}}|{{.Server.Version}}"];

/**
 * - `missing`: no `docker` client on this computer.
 * - `stopped`: the client is there, the engine does not answer.
 * - `permission`: Linux, the engine runs but this account may not use it.
 * - `outdated`: the engine answers but is older than the supported floor.
 * - `ready`: the instance can start.
 */
export type DockerState = "missing" | "stopped" | "permission" | "outdated" | "ready";

export interface DockerStatus {
  state: DockerState;
  /** The engine's version when it answered, else the client's. */
  version?: string;
}

function versionParts(version: string): number[] {
  return (version.match(/\d+(?:\.\d+){0,2}/)?.[0] ?? "0").split(".").map(Number);
}

/** Whether `version` is at least `minimum`, comparing major, minor and patch. */
export function versionAtLeast(version: string, minimum: string): boolean {
  const have = versionParts(version);
  const want = versionParts(minimum);
  for (let index = 0; index < 3; index += 1) {
    const a = have[index] ?? 0;
    const b = want[index] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}

/**
 * Reads `docker version`. The client prints its own half even when the engine
 * is away, and says why on stderr; a refused socket on Linux is a missing
 * `docker` group, not a stopped engine, and has its own remedy.
 */
export function evaluateDocker(probe: ProbeOutput & { output?: string }): DockerStatus {
  const [client = "", server = ""] = probe.stdout.trim().split("|");
  const output = probe.output ?? probe.stdout;
  if (!probe.ok && !client.trim()) {
    return /permission denied/i.test(output) ? { state: "permission" } : { state: "missing" };
  }
  if (!probe.ok || !server.trim()) {
    if (/permission denied/i.test(output)) return { state: "permission", version: client.trim() || undefined };
    return { state: "stopped", version: client.trim() || undefined };
  }
  const version = server.trim();
  if (!versionAtLeast(version, DOCKER_ENGINE_MINIMUM)) return { state: "outdated", version };
  return { state: "ready", version };
}

/** What the app does about Docker before the instance starts. */
export type DockerAction = "none" | "install" | "start" | "upgrade" | "grant";

/**
 * The action for each state. Docker Desktop (macOS, Windows) upgrades through
 * its own installer, which the app downloads and runs; on Linux the engine
 * comes from the distribution's packages, through the same `pkexec` prompt as
 * the installation.
 */
export function dockerAction(state: DockerState): DockerAction {
  switch (state) {
    case "ready":
      return "none";
    case "missing":
      return "install";
    case "stopped":
      return "start";
    case "outdated":
      return "upgrade";
    case "permission":
      return "grant";
  }
}

/**
 * The failures the app recognizes in Docker's or the Supabase CLI's output,
 * each with its own message and, when it can, its own fix. Catalog keys of
 * the `DesktopWelcome` namespace.
 */
export type DockerProblem =
  | "dockerStopped"
  | "dockerDiskFull"
  | "dockerWslMissing"
  | "dockerPortBusy"
  | "dockerPermission"
  | "dockerOutdated"
  | "dockerPullFailed";

const PROBLEM_PATTERNS: ReadonlyArray<[DockerProblem, RegExp]> = [
  ["dockerDiskFull", /no space left on device|disk (?:is )?full|not enough (?:disk )?space/i],
  ["dockerWslMissing", /WSL ?2? (?:is not installed|installation is incomplete|kernel|update)|wsl\.exe.*(?:not found|not recognized)|requires (?:a )?WSL/i],
  ["dockerPortBusy", /port is already allocated|address already in use|bind: (?:address|only one usage)|ports are not available/i],
  ["dockerPermission", /permission denied.*docker\.sock|docker\.sock.*permission denied|Got permission denied while trying to connect/i],
  ["dockerStopped", /Cannot connect to the Docker daemon|Is the docker daemon running|error during connect|docker daemon is not running|failed to connect to the docker API/i],
  ["dockerPullFailed", /(?:pull access denied|manifest unknown|TLS handshake timeout|i\/o timeout|failed to (?:resolve|fetch) .*(?:reference|manifest)|dial tcp: lookup)/i],
];

/** The first known problem in a command's output, or null for an unknown one. */
export function classifyDockerFailure(output: string): DockerProblem | null {
  for (const [problem, pattern] of PROBLEM_PATTERNS) {
    if (pattern.test(output)) return problem;
  }
  return null;
}

/** Whether the app has a button that fixes the problem, and which. */
export function problemFix(problem: DockerProblem): DockerAction | "retry" | null {
  switch (problem) {
    case "dockerStopped":
      return "start";
    case "dockerOutdated":
      return "upgrade";
    case "dockerPermission":
      return "grant";
    case "dockerWslMissing":
      return "install";
    case "dockerPullFailed":
    case "dockerPortBusy":
      return "retry";
    case "dockerDiskFull":
      return null;
  }
}

/**
 * How the app starts Docker without showing its window. Docker Desktop 4.37
 * and later have `docker desktop start`; earlier ones are opened hidden. On
 * Linux the engine is a system service: starting it needs the system's
 * consent, asked once through `pkexec`.
 */
export function dockerStartCommands(platform: NodeJS.Platform): string[][] {
  if (platform === "darwin") {
    return [
      ["docker", "desktop", "start", "--detach"],
      ["open", "--background", "--hide", "-a", "Docker"],
    ];
  }
  if (platform === "win32") {
    return [
      ["docker", "desktop", "start", "--detach"],
      ["C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe", "--minimized"],
    ];
  }
  return [
    ["systemctl", "--user", "start", "docker-desktop"],
    ["pkexec", "systemctl", "start", "docker"],
  ];
}

/** How long the app waits for a starting engine before it says so. */
export const DOCKER_START_TIMEOUT_MS = 3 * 60_000;

/** The message for Docker in a state the instance cannot start in; null when it can. */
export function dockerStateProblem(state: DockerState): DockerProblem | "dockerMissing" | null {
  switch (state) {
    case "ready":
      return null;
    case "missing":
      return "dockerMissing";
    case "stopped":
      return "dockerStopped";
    case "permission":
      return "dockerPermission";
    case "outdated":
      return "dockerOutdated";
  }
}
