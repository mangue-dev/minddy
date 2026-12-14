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
 * - `missing`: neither a `docker` client nor Docker Desktop on this computer.
 * - `stopped`: Docker is installed, the engine does not answer.
 * - `unresponsive`: the client did not finish in time. Docker Desktop that
 *   starts, is paused or waits on one of its prompts keeps the client waiting
 *   until the probe gives up: Docker is there, it needs time, not an install.
 * - `permission`: Linux, the engine runs but this account may not use it.
 * - `outdated`: the engine answers but is older than the supported floor.
 * - `ready`: the instance can start.
 */
export type DockerState = "missing" | "stopped" | "unresponsive" | "permission" | "outdated" | "ready";

export interface DockerStatus {
  state: DockerState;
  /** The engine's version when it answered, else the client's. */
  version?: string;
}

/**
 * What the app knows of `docker version` and of the computer: whether the
 * client ran at all (`failure`), and whether Docker Desktop is installed
 * (`installed`), which a client that cannot be found or does not answer
 * never turns into "missing".
 */
export interface DockerProbe extends ProbeOutput {
  output?: string;
  installed?: boolean;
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
 * `docker` group, not a stopped engine, and has its own remedy. Docker is
 * missing only when no client could be started and Docker Desktop is not
 * installed: a slow answer is never a reason to install it again.
 */
export function evaluateDocker(probe: DockerProbe): DockerStatus {
  const [client = "", server = ""] = probe.stdout.trim().split("|");
  const output = probe.output ?? probe.stdout;
  const clientVersion = client.trim() || undefined;
  if (probe.ok && server.trim()) {
    const version = server.trim();
    if (!versionAtLeast(version, DOCKER_ENGINE_MINIMUM)) return { state: "outdated", version };
    return { state: "ready", version };
  }
  if (/permission denied/i.test(output)) return withVersion("permission", clientVersion);
  if (probe.failure === "timeout") return withVersion("unresponsive", clientVersion);
  if (probe.failure === "not-found") return { state: probe.installed ? "stopped" : "missing" };
  // The client ran and the engine did not answer.
  return withVersion("stopped", clientVersion);
}

function withVersion(state: DockerState, version: string | undefined): DockerStatus {
  return version ? { state, version } : { state };
}

/** One line for the runtime log: what the probe saw and what the app concluded. */
export function describeDockerProbe(probe: DockerProbe, status: DockerStatus, appVersion?: string): string {
  const ran = probe.failure === "timeout" ? "timed out" : probe.failure === "not-found" ? "client not found" : probe.ok ? "exit 0" : `exit ${probe.code ?? "?"}`;
  const tail = (probe.output ?? probe.stdout).trim().split(/\r?\n/).filter(Boolean).slice(-3).join(" / ").slice(0, 400);
  const app = probe.installed ? `Docker Desktop ${appVersion ?? "installed"}` : "no Docker Desktop";
  return `docker probe: ${ran}, ${app} -> ${status.state}${status.version ? ` (${status.version})` : ""}${tail ? `; output: ${tail}` : ""}`;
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
    case "unresponsive":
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
 * Where Docker Desktop installs itself. Its presence alone means Docker is
 * installed, whatever the `docker` client answers. Linux has no fixed place
 * for Docker Engine; its client is in `/usr/bin`, always on PATH.
 */
export function dockerDesktopAppPath(platform: NodeJS.Platform): string | null {
  if (platform === "darwin") return "/Applications/Docker.app";
  if (platform === "win32") return "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe";
  if (platform === "linux") return "/opt/docker-desktop";
  return null;
}

/**
 * How the app asks whether Docker Desktop runs, its engine started or not:
 * its backend process. Launching Docker Desktop again while it runs opens its
 * dashboard (a "second instance"), so the app then only asks it to start.
 */
export function dockerDesktopProcessProbe(platform: NodeJS.Platform): string[] {
  if (platform === "win32") return ["tasklist", "/NH", "/FI", "IMAGENAME eq com.docker.backend.exe"];
  return ["pgrep", "-x", "com.docker.backend"];
}

/** Reads `dockerDesktopProcessProbe`: `tasklist` exits 0 with a notice when nothing matches. */
export function dockerDesktopRunning(platform: NodeJS.Platform, probe: ProbeOutput): boolean {
  if (!probe.ok) return false;
  if (platform === "win32") return /com\.docker\.backend\.exe/i.test(probe.stdout);
  return probe.stdout.trim().length > 0;
}

/**
 * How the app starts Docker without showing its window. A Docker Desktop that
 * runs (its engine stopped or paused) is asked through `docker desktop start`
 * (4.37 and later): opening it again would show its dashboard. One that does
 * not run is opened hidden first, because `docker desktop start --detach`
 * then reports success without starting anything (Docker Desktop 4.102,
 * MIN-1161). On Linux the engine is a system service: starting it needs the
 * system's consent, asked once through `pkexec`.
 */
export function dockerStartCommands(platform: NodeJS.Platform, options: { running?: boolean } = {}): string[][] {
  const desktopStart = ["docker", "desktop", "start", "--detach"];
  if (platform === "darwin") {
    return options.running ? [desktopStart] : [["open", "--background", "--hide", "-a", "Docker"], desktopStart];
  }
  if (platform === "win32") {
    return options.running
      ? [desktopStart]
      : [["C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe", "--minimized"], desktopStart];
  }
  return [
    ["systemctl", "--user", "start", "docker-desktop"],
    ["pkexec", "systemctl", "start", "docker"],
  ];
}

/**
 * Docker Desktop's settings file, which it reads when it starts. Absent from
 * a computer where it never ran.
 */
export function dockerSettingsFile(platform: NodeJS.Platform, home: string, appData?: string): string | null {
  if (platform === "darwin") return `${home}/Library/Group Containers/group.com.docker/settings-store.json`;
  if (platform === "win32") return appData ? `${appData}\\Docker\\settings-store.json` : null;
  if (platform === "linux") return `${home}/.docker/desktop/settings-store.json`;
  return null;
}

/**
 * The settings that keep Docker Desktop out of sight when the app starts it:
 * no dashboard at startup, no welcome survey. Docker Desktop opens its
 * dashboard by default each time it starts.
 */
export const DOCKER_QUIET_SETTINGS: Readonly<Record<string, boolean>> = {
  OpenUIOnStartupDisabled: true,
  DisplayedOnboarding: true,
};

/**
 * Docker Desktop's settings with the quiet ones added, or null when nothing
 * changes. A setting the person chose, whatever its value, is kept; a file
 * that does not read as a JSON object is left alone.
 */
export function withQuietDockerSettings(current: string | null): string | null {
  let settings: Record<string, unknown> = {};
  if (current !== null && current.trim()) {
    try {
      const parsed: unknown = JSON.parse(current);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      settings = parsed as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  const missing = Object.entries(DOCKER_QUIET_SETTINGS).filter(([key]) => !(key in settings));
  if (missing.length === 0) return null;
  return `${JSON.stringify({ ...settings, ...Object.fromEntries(missing) }, null, 2)}\n`;
}

/** How long the app waits for a starting engine before it says so. */
export const DOCKER_START_TIMEOUT_MS = 3 * 60_000;

/** The message for Docker in a state the instance cannot start in; null when it can. */
export function dockerStateProblem(state: DockerState): DockerProblem | "dockerMissing" | "dockerUnresponsive" | null {
  switch (state) {
    case "ready":
      return null;
    case "missing":
      return "dockerMissing";
    case "stopped":
      return "dockerStopped";
    case "unresponsive":
      return "dockerUnresponsive";
    case "permission":
      return "dockerPermission";
    case "outdated":
      return "dockerOutdated";
  }
}
