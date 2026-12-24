/**
 * The tools the desktop app installs by itself (MIN-781, MIN-1147).
 *
 * The local instance runs the release's server image in Docker, so the only
 * tools left are Docker and the Supabase CLI, which starts the database stack:
 *
 * - **Without admin rights, in an app-owned folder** (`userData/toolchain`):
 *   the Supabase CLI binary of the pinned version, checked against the SHA-256
 *   this file carries. It goes first on PATH only for minddy's own processes.
 * - **Through the system's own consent**: Docker Desktop on macOS and Windows
 *   is downloaded, its code signature checked, then installed and started in
 *   the background; on Linux, one `pkexec` prompt installs Docker Engine with
 *   Docker's script, starts it and lets this account use it.
 *
 * Git, pnpm and Node.js are no longer needed: nothing is cloned or built on
 * this computer.
 *
 * Everything here is pure; `desktop/src/local-toolchain.ts` runs it.
 */

import type { DockerState } from "./local-docker";
import type { LocalInstallStep, LocalPrerequisiteResult } from "./local-installer";
import { posixQuote } from "./local-runtime-platform";

/** Supabase CLI as pinned by the release workflow (`SUPABASE_CLI_VERSION`). */
export const MANAGED_SUPABASE_CLI_VERSION = "2.115.0";
/** The Developer ID team that signs Docker Desktop for macOS. */
export const DOCKER_TEAM_ID = "9BNSXJN65R";

export const DOCKER_LINUX_SCRIPT_URL = "https://get.docker.com";

/**
 * The SHA-256 of each Supabase CLI archive of `MANAGED_SUPABASE_CLI_VERSION`,
 * as GitHub reports them for the release. Changing the version means changing
 * these: a test checks that every platform the app ships on has one.
 */
export const SUPABASE_CLI_SHA256: Readonly<Record<string, string>> = {
  "darwin-amd64": "0ef10f633c72ea14be92ccd2905af1a92472dfc1e7518e04e887bfca0b45b851",
  "darwin-arm64": "5b25574efd0a67905073085783da3659737d237e5137e3adfe1a9858e94f40dc",
  "linux-amd64": "ff099608ce758b625532ef03a61f4c9520b995e94ff6cd5480dc0428cad64cb3",
  "linux-arm64": "02d2dfddf41fb6d03d2f1baf6e0c63b32ecc8c4dfddcbe63f9b11aecd2a9111c",
  "windows-amd64": "2cf6ab2750a3a2e91347221212a5cb556db805470e1981bea580d73d4dc8df36",
  "windows-arm64": "8e5cb7932e8e8241bcaa6b548a953599932ae30b05e6fa8edc40dde73cfa9f3a",
};

/** The Supabase CLI archive for this computer, with the digest it must match. */
export function supabaseCliAsset(
  platform: NodeJS.Platform,
  arch: string,
): { url: string; sha256: string; executable: string } | null {
  const os = platform === "win32" ? "windows" : platform === "darwin" ? "darwin" : platform === "linux" ? "linux" : null;
  if (!os) return null;
  const cpu = toolchainArch(arch) === "arm64" ? "arm64" : "amd64";
  const sha256 = SUPABASE_CLI_SHA256[`${os}-${cpu}`];
  if (!sha256) return null;
  const version = MANAGED_SUPABASE_CLI_VERSION;
  return {
    url: `https://github.com/supabase/cli/releases/download/v${version}/supabase_${version}_${os}_${cpu}.tar.gz`,
    sha256,
    executable: platform === "win32" ? "supabase.exe" : "supabase",
  };
}

/** What the installer does about each tool before the minddy steps. */
export type ToolchainAction =
  | "supabase"
  | "docker"
  | "docker-start"
  | "docker-upgrade"
  | "docker-grant";

/**
 * The steps an action goes through, announced to the page before any runs.
 * Docker Desktop's download is checked against Docker's signature; Docker's
 * Linux script comes over HTTPS alone, and the system's password prompt
 * covers the rest.
 */
export function toolchainSteps(action: ToolchainAction, platform: NodeJS.Platform): LocalInstallStep[] {
  switch (action) {
    case "supabase":
      return ["cli-download"];
    case "docker":
    case "docker-upgrade":
      return platform === "linux"
        ? ["docker-download", "docker-install", "docker-start"]
        : ["docker-download", "docker-verify", "docker-install", "docker-start"];
    case "docker-grant":
      return platform === "linux" ? ["docker-grant", "docker-start"] : ["docker-start"];
    case "docker-start":
      return ["docker-start"];
  }
}

/**
 * The installation plan: Docker, which everything else runs in, then the
 * Supabase CLI, installed with the database it prepares. Docker's state comes
 * from `lib/desktop/local-docker.ts`.
 */
export function toolchainPlan(results: readonly LocalPrerequisiteResult[]): ToolchainAction[] {
  const state = (id: LocalPrerequisiteResult["id"]) =>
    results.find((result) => result.id === id)?.state ?? "missing";
  const plan: ToolchainAction[] = [];
  const docker = state("docker");
  // Installed but stopped, or slow to answer: started and waited for, never
  // installed again.
  if (docker === "stopped" || docker === "unresponsive") plan.push("docker-start");
  else if (docker === "outdated") plan.push("docker-upgrade");
  else if (docker === "permission") plan.push("docker-grant");
  else if (docker !== "ready") plan.push("docker");
  if (state("supabase") !== "ready") plan.push("supabase");
  return plan;
}

type Arch = "x64" | "arm64";

export function toolchainArch(arch: string): Arch {
  return arch === "arm64" ? "arm64" : "x64";
}

export function dockerDesktopUrl(platform: NodeJS.Platform, arch: Arch): string | null {
  const cpu = arch === "arm64" ? "arm64" : "amd64";
  if (platform === "darwin") return `https://desktop.docker.com/mac/main/${cpu}/Docker.dmg`;
  if (platform === "win32") return `https://desktop.docker.com/win/main/${cpu}/Docker%20Desktop%20Installer.exe`;
  return null;
}

/**
 * The requirement Docker Desktop must satisfy: a certificate chain to Apple's
 * Developer ID root AND Docker's team in the leaf. `codesign --verify` alone
 * only checks the signature against the requirement its signer embedded.
 */
export const DOCKER_CODE_REQUIREMENT = `anchor apple generic and certificate leaf[subject.OU] = "${DOCKER_TEAM_ID}"`;

/** `codesign -dv` reports the signing team on stderr. */
export function signedByDocker(codesignOutput: string): boolean {
  return codesignOutput.split("\n").some((line) => line.trim() === `TeamIdentifier=${DOCKER_TEAM_ID}`);
}

/**
 * Where the managed Supabase CLI lives inside `userData/toolchain`, and the
 * system folders Docker Desktop puts its CLI in. Each entry goes first on PATH
 * when it exists.
 */
export function toolchainPathEntries(
  platform: NodeJS.Platform,
  root: string,
  home: string,
): string[] {
  const join = (...parts: string[]) => parts.join(platform === "win32" ? "\\" : "/");
  const supabase = join(root, "supabase", MANAGED_SUPABASE_CLI_VERSION);
  if (platform === "win32") return [supabase, "C:\\Program Files\\Docker\\Docker\\resources\\bin"];
  return [
    supabase,
    ...(platform === "darwin"
      ? ["/Applications/Docker.app/Contents/Resources/bin", join(home, ".docker", "bin")]
      : []),
  ];
}

/**
 * Folders that hold `docker` and its helpers on macOS (Docker Desktop's
 * symlinks, Homebrew) but that only a login shell puts on PATH. An app opened
 * from the Dock whose login shell did not answer would miss them; they go
 * after the login PATH, so they never shadow what the person chose.
 */
export function toolchainPathFallbacks(platform: NodeJS.Platform): string[] {
  return platform === "darwin" ? ["/usr/local/bin", "/opt/homebrew/bin"] : [];
}

/**
 * The one script `pkexec` runs on Linux: Docker Engine from Docker's own
 * script when it is missing or too old, the service enabled and started, and
 * this account added to the `docker` group. One prompt covers all of it; the
 * group takes effect at the next sign-in, which the app says when it matters.
 */
export function linuxPrivilegedScript(options: {
  docker: boolean;
  user: string;
  dockerScript: string;
}): string {
  const lines = ["set -e"];
  if (options.docker) lines.push(`sh ${posixQuote(options.dockerScript)}`);
  lines.push("systemctl enable --now docker");
  // Also when Docker was already there: a daemon the person cannot reach is
  // most often a missing `docker` group, not a stopped service.
  lines.push(`usermod -aG docker ${posixQuote(options.user)}`);
  return `${lines.join("\n")}\n`;
}

/**
 * How a Docker step runs on Linux.
 *
 * - `wait`: an engine slow to answer needs time, not the system's password.
 * - `start`: Docker Desktop for Linux runs as the person's own service, with
 *   no `docker.service` to enable and no `docker` group to join: the script
 *   below would fail on it. It is started as on macOS, without a prompt, and
 *   never installed again (MIN-1173).
 * - `privileged`: Docker Engine is a system service. Installing, upgrading,
 *   starting and granting go through `linuxPrivilegedScript`, in one prompt.
 */
export function linuxDockerRoute(
  action: Exclude<ToolchainAction, "supabase">,
  options: { state: DockerState; dockerDesktop: boolean },
): "wait" | "start" | "privileged" {
  if (action === "docker-start" && options.state === "unresponsive") return "wait";
  if (options.dockerDesktop && (action === "docker" || action === "docker-start")) return "start";
  return "privileged";
}

/** The first thing the privileged command does: tell the app the prompt was accepted. */
export function authorizedCommand(marker: string, command: string): string {
  return `/usr/bin/touch ${posixQuote(marker)} && ${command}`;
}

/** The AppleScript that runs a command as administrator, its password window saying why. */
export function administratorScript(command: string, prompt: string | undefined): string {
  const why = prompt ? ` with prompt ${JSON.stringify(prompt)}` : "";
  return `do shell script ${JSON.stringify(command)}${why} with administrator privileges`;
}

/** Windows' own code for an elevation the person refused (`ERROR_CANCELLED`). */
export const WINDOWS_ELEVATION_DECLINED = 1223;
/** What the installer script prints once Windows let it start. */
export const WINDOWS_INSTALLER_STARTED = "minddy:installer-started";

/**
 * Runs Docker Desktop's installer elevated and exits with its code. Waiting on
 * the installer's own process, not with `Start-Process -Wait`, does not also
 * wait for the Docker Desktop it may start.
 */
export function windowsInstallerScript(installer: string): string {
  const literal = installer.replaceAll("'", "''");
  return [
    `try { $p = Start-Process -FilePath '${literal}' -ArgumentList 'install','--quiet','--accept-license' -Verb RunAs -PassThru -ErrorAction Stop }`,
    `catch { exit ${WINDOWS_ELEVATION_DECLINED} }`,
    // Read now: without its handle the process loses its exit code.
    "$null = $p.Handle",
    `Write-Output '${WINDOWS_INSTALLER_STARTED}'`,
    "$p.WaitForExit()",
    "if ($null -eq $p.ExitCode) { exit 0 }",
    "exit $p.ExitCode",
  ].join("\n");
}

/** 3010 is a success that asks for a restart, which Docker's own start then reports. */
export function windowsInstallerSucceeded(code: number | null | undefined): boolean {
  return code === 0 || code === 3010;
}

/** Whether the person dismissed the system's prompt, whichever system asked. */
export function promptDeclined(platform: NodeJS.Platform, result: { code?: number | null; output: string }): boolean {
  if (platform === "darwin") return /\(-128\)/.test(result.output);
  if (platform === "win32") return result.code === WINDOWS_ELEVATION_DECLINED;
  return result.code === 126;
}
