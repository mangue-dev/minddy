/**
 * The desktop app's local installer, without Electron (MIN-781, MIN-1147).
 *
 * The app installs self-hosted minddy on the person's computer with nothing to
 * set up by hand: it installs Docker and the Supabase CLI when they are
 * missing, pulls the release's server image (pinned by digest in the app),
 * prepares the instance's folder (`userData/instances/<id>/`), starts the
 * database stack and the server, then creates the account the app signs in
 * with (`local-account.ts`). Nothing is cloned or built on the computer.
 *
 * Everything here is pure so it can be tested; `desktop/src/local-installer.ts`
 * runs it.
 */

import { DOCKER_VERSION_PROBE, evaluateDocker, type DockerProbe, type DockerStatus } from "./local-docker";
import { MANAGED_SUPABASE_CLI_VERSION } from "./local-toolchain";
import { windowsLaunch, windowsPathExtensions, type WindowsLaunchFiles, type WindowsLaunchSpec } from "./windows-command";

/** The tools of the local instance, in the order the window lists them. */
export const LOCAL_PREREQUISITES = ["supabase", "docker"] as const;
export type LocalPrerequisiteId = (typeof LOCAL_PREREQUISITES)[number];

export type LocalPrerequisiteState = "ready" | "missing" | "outdated" | "stopped" | "unresponsive" | "permission";

export interface LocalPrerequisiteResult {
  id: LocalPrerequisiteId;
  state: LocalPrerequisiteState;
  /** The version found, when the tool answered. */
  version?: string;
}

/** A command's outcome, as the runner reports it. */
export interface ProbeOutput {
  ok: boolean;
  stdout: string;
  /**
   * Why a command did not finish on its own: it ran past its deadline, or its
   * executable could not be found. Absent when it exited, whatever its code.
   */
  failure?: "timeout" | "not-found";
  /** The exit code, when the command exited. */
  code?: number | null;
}

/** What each tool is called and how the app asks for its version. Product names stay untranslated. */
export const LOCAL_PREREQUISITE_INFO: Record<
  LocalPrerequisiteId,
  { name: string; url: string; probe: string[] }
> = {
  supabase: {
    name: "Supabase CLI",
    url: "https://supabase.com/docs/guides/local-development/cli/getting-started",
    probe: ["supabase", "--version"],
  },
  docker: {
    name: "Docker",
    url: "https://www.docker.com/products/docker-desktop/",
    probe: DOCKER_VERSION_PROBE,
  },
};

/** Docker's state as the requirements list shows it. */
export function dockerPrerequisite(docker: DockerStatus): LocalPrerequisiteResult {
  return docker.version ? { id: "docker", state: docker.state, version: docker.version } : { id: "docker", state: docker.state };
}

function firstVersion(text: string): string | undefined {
  return text.match(/\d+\.\d+(?:\.\d+)?/)?.[0];
}

/**
 * Reads one tool's probe. The Supabase CLI must be the version the app pins:
 * it decides the images of the database stack, which change only with the
 * app. Docker is read by `evaluateDocker` (`local-docker.ts`).
 */
export function evaluatePrerequisite(
  id: LocalPrerequisiteId,
  probe: DockerProbe,
): LocalPrerequisiteResult {
  if (id === "docker") return dockerPrerequisite(evaluateDocker(probe));
  if (!probe.ok) return { id, state: "missing" };
  const version = firstVersion(probe.stdout);
  if (version !== MANAGED_SUPABASE_CLI_VERSION) return version ? { id, state: "outdated", version } : { id, state: "outdated" };
  return { id, state: "ready", version };
}

/**
 * The installation as the page shows it (MIN-1297): four stages, each made of
 * the steps the app really runs, in this order. The Docker steps and the
 * Supabase CLI run only when the computer needs them; the installer announces
 * the ones it will run as `pending`.
 */
export const LOCAL_INSTALL_STAGES = [
  { id: "docker", steps: ["docker-download", "docker-verify", "docker-install", "docker-grant", "docker-start"] },
  { id: "server", steps: ["server-download"] },
  { id: "database", steps: ["cli-download", "database-download", "database-configure"] },
  { id: "open", steps: ["server-start", "account"] },
] as const;
export type LocalInstallStage = (typeof LOCAL_INSTALL_STAGES)[number]["id"];
export type LocalInstallStep = (typeof LOCAL_INSTALL_STAGES)[number]["steps"][number];
/** The steps the page lists only once the installer announces them. */
const OPTIONAL_STEPS: ReadonlySet<LocalInstallStep> = new Set([...LOCAL_INSTALL_STAGES[0].steps, "cli-download"]);
export type LocalInstallStepState = "pending" | "running" | "done" | "skipped" | "failed";

/**
 * What the installer says, as a catalog key (`DesktopWelcome` namespace) the
 * page translates, or as a raw line a command printed, which only the logs
 * keep: `pageMessage` turns it into a catalog message before the page gets
 * it. The main process never carries localized copy: the page that shows it
 * owns its language.
 */
export const INSTALL_MESSAGE_CODES = [
  "authorizationDeclined",
  "dockerInstallFailed",
  "verifyFailed",
  "dockerInstallerOpen",
  "dockerWaiting",
  "dockerTimeout",
  "systemPasswordPrompt",
  "linuxManual",
  "linuxSessionRestart",
  "toolStillMissing",
  "installCanceled",
  "folderRequired",
  "folderInvalid",
  "serverInvalid",
  "localStartFailed",
  "installBusy",
  "dockerStopped",
  "dockerDiskFull",
  "dockerWslMissing",
  "dockerPortBusy",
  "dockerPermission",
  "dockerOutdated",
  "dockerOutdatedVersion",
  "dockerUnresponsive",
  "dockerPullFailed",
  "dockerMissing",
  "noFreePorts",
  "healthTimeout",
  "updateRolledBack",
  "kitInvalid",
  "serverImageMissing",
  "serverImageTooOld",
  "localStackExposed",
  "uninstallFailed",
] as const;
export type InstallMessageCode = (typeof INSTALL_MESSAGE_CODES)[number];
export type InstallMessage =
  | { code: InstallMessageCode; values?: Record<string, string> }
  | { text: string };

export function installMessage(code: InstallMessageCode, values?: Record<string, string>): InstallMessage {
  return values ? { code, values } : { code };
}

/**
 * A situation the self-hosting kit names in its output as `[minddy:<code>]`
 * (`kitProblem` in `scripts/local-supabase-secrets.mjs`), when the catalog
 * has that code.
 */
export function kitProblemCode(output: string): InstallMessageCode | null {
  const code = /\[minddy:([A-Za-z]+)\]/.exec(output)?.[1];
  return code && (INSTALL_MESSAGE_CODES as readonly string[]).includes(code) ? (code as InstallMessageCode) : null;
}

/**
 * What the page may show of a message (MIN-1162): a catalog message, never a
 * line a command printed, which stays in the instance's logs the page links
 * to. A failure known by no code reads `localStartFailed`; progress without
 * one shows nothing beside its step.
 */
export function pageMessage(message: InstallMessage | undefined, failed: boolean): InstallMessage | undefined {
  if (!message || "code" in message) return message;
  return failed ? installMessage("localStartFailed") : undefined;
}

/** How much of a download arrived: bytes, or the parts of a Docker image. */
export interface LocalInstallTransfer {
  unit: "bytes" | "parts";
  received: number;
  /** Absent when the size is not known. */
  total?: number;
}

export interface LocalInstallProgress {
  step: LocalInstallStep;
  state: LocalInstallStepState;
  /** What the step is waiting for, or the last line its command printed. */
  detail?: InstallMessage;
  transfer?: LocalInstallTransfer;
}

export type LocalInstallProgressMap = Partial<Record<LocalInstallStep, LocalInstallProgress>>;

/** A window of the system waits for the person: nothing moves until they answer it. */
export function awaitsPerson(detail: InstallMessage | undefined): boolean {
  return detail !== undefined && "code" in detail && (detail.code === "systemPasswordPrompt" || detail.code === "dockerInstallerOpen");
}

/** The person said no or canceled: the installation can go on later, nothing broke. */
export function stoppedByPerson(detail: InstallMessage | null | undefined): boolean {
  return Boolean(detail && "code" in detail && (detail.code === "authorizationDeclined" || detail.code === "installCanceled"));
}

export interface LocalInstallStageView {
  id: LocalInstallStage;
  state: Extract<LocalInstallStepState, "pending" | "running" | "done" | "failed">;
  steps: LocalInstallStep[];
}

/**
 * The state of each stage from what the installer reported. A stage is done
 * once a later one has begun, so Docker already ready reads as done; before
 * any report the first stage runs, since the installer then checks Docker.
 */
export function installStages(progress: LocalInstallProgressMap): LocalInstallStageView[] {
  const begun = (step: LocalInstallStep) => progress[step] !== undefined && progress[step].state !== "pending";
  const current = LOCAL_INSTALL_STAGES.reduce((last, stage, index) => (stage.steps.some(begun) ? index : last), 0);
  return LOCAL_INSTALL_STAGES.map((stage, index) => {
    const steps = stage.steps.filter((step) => !OPTIONAL_STEPS.has(step) || progress[step]);
    const failed = steps.some((step) => progress[step]?.state === "failed");
    const state = failed
      ? "failed"
      : index < current
        ? "done"
        : index > current
          ? "pending"
          : steps.length > 0 && steps.every((step) => progress[step]?.state === "done")
            ? "done"
            : "running";
    return { id: stage.id, state, steps };
  });
}

/**
 * Inside the clone's `.git`: how an installation made by an app before
 * MIN-1147 (a Git clone) is recognized, so it is adopted as an instance with
 * the same volumes, data and ports. A clone the person made themselves never
 * carries it and stays theirs ("Use an existing installation").
 */
export const MANAGED_INSTALL_MARKER = ".git/minddy-desktop-install";

/**
 * Sets `ADMIN_EMAILS` in `.env.local`, which the local launcher completes but
 * never overwrites. A previous value is replaced: this installation's owner is
 * the account the app manages (`local-account.ts`).
 */
export function withAdminEmail(envText: string, email: string): string {
  return withEnvValue(envText, "ADMIN_EMAILS", email.trim());
}

/** Sets one `KEY=value` line, in place when the key is already there. */
export function withEnvValue(envText: string, key: string, value: string): string {
  const line = `${key}=${value}`;
  const lines = envText.length > 0 ? envText.replace(/\n$/, "").split("\n") : [];
  const index = lines.findIndex((entry) => new RegExp(`^\\s*${key}\\s*=`).test(entry));
  if (index >= 0) lines[index] = line;
  else lines.push(line);
  return `${lines.join("\n")}\n`;
}

/**
 * The instance on this computer lets its administrator edit its variables
 * from the admin dashboard (MIN-847): the person installing it owns the
 * computer. A value already in the file — `0` written by hand — is kept.
 */
export function withConfigOverrides(envText: string): string {
  return /^\s*MINDDY_CONFIG_OVERRIDES\s*=\s*\S/m.test(envText)
    ? envText
    : withEnvValue(envText, "MINDDY_CONFIG_OVERRIDES", "1");
}

/**
 * The instance on this computer lets its administrator into the admin
 * dashboard without a second factor (MIN-857, `lib/local-owner-admin.ts`):
 * whoever uses the computer can already read the instance's service key. A
 * value already in the file — `0` written by hand — is kept.
 */
export function withLocalOwnerAdmin(envText: string): string {
  return /^\s*MINDDY_LOCAL_OWNER_ADMIN\s*=\s*\S/m.test(envText)
    ? envText
    : withEnvValue(envText, "MINDDY_LOCAL_OWNER_ADMIN", "1");
}

/**
 * How a desktop app sees the person's tools.
 *
 * An app started from the Dock or a launcher does not inherit the terminal's
 * PATH: Homebrew, nvm or the Supabase CLI are invisible to it. The existing
 * local runtime solves this by going through the login shell; the installer
 * asks that shell for its PATH once and then runs each tool directly, without
 * a shell, so no folder name is ever parsed as a command.
 */
export function loginShellPathProbe(
  platform: NodeJS.Platform,
  configuredShell?: string,
): { command: string; args: string[] } | null {
  if (platform === "win32") return null;
  const shell = configuredShell || (platform === "darwin" ? "/bin/zsh" : "/bin/sh");
  return { command: shell, args: ["-lc", 'printf "%s" "$PATH"'] };
}

/**
 * How a tool is started. No platform goes through a shell: Node quotes each
 * argument for the program itself, and an argument may hold quotes, `%`, `!`
 * or newlines (the server's health command, the scheduler's script). On
 * Windows the executable is looked up on PATH here, never in the working
 * folder, where `CreateProcess` would look first; with `files`, an npm `.cmd`
 * shim or a `.ps1` script starts through what it names (`windowsLaunch`).
 */
export function installerCommand(
  platform: NodeJS.Platform,
  argv: readonly string[],
  resolveExecutable: (name: string) => string | null = () => null,
  files?: WindowsLaunchFiles,
): WindowsLaunchSpec {
  if (platform !== "win32") return { command: argv[0], args: argv.slice(1) };
  const command = resolveExecutable(argv[0]) ?? argv[0];
  // A `.cmd` shim or a `.ps1` script needs its host: see `windowsLaunch`.
  return files ? windowsLaunch(command, argv.slice(1), files) : { command, args: argv.slice(1) };
}

/**
 * The first `name` + a `PATHEXT` extension (`.exe`, then `.cmd` for an npm
 * shim, in `PATHEXT`'s order) in the PATH folders, else the first
 * `name.ps1`, or null. `name` itself when it already has an extension or a
 * folder. Relative PATH entries are skipped: they would resolve against the
 * working folder.
 */
export function findWindowsExecutable(
  name: string,
  pathValue: string | undefined,
  isFile: (candidate: string) => boolean,
  pathext?: string,
): string | null {
  if (/[\\/]/.test(name)) return name;
  const folders = (pathValue ?? "")
    .split(";")
    .map((folder) => folder.trim().replace(/^"(.*)"$/, "$1"))
    .filter((directory) => /^(?:[a-z]:[\\/]|\\\\)/i.test(directory))
    .map((directory) => directory.replace(/[\\/]+$/, ""));
  const files = /\.[a-z0-9]+$/i.test(name) ? [[name]] : [windowsPathExtensions(pathext).map((extension) => `${name}${extension}`), [`${name}.ps1`]];
  for (const names of files) {
    for (const directory of folders) {
      for (const file of names) {
        const candidate = `${directory}\\${file}`;
        if (isFile(candidate)) return candidate;
      }
    }
  }
  return null;
}

/**
 * The file a full path names, or null when Windows cannot start it: npm leaves
 * a script without an extension, for other shells, beside its `.cmd`.
 */
export function windowsProgramFile(file: string, isFile: (candidate: string) => boolean, pathext?: string): string | null {
  const extensions = [...windowsPathExtensions(pathext), ".ps1"];
  const named = extensions.some((extension) => file.toLowerCase().endsWith(extension.toLowerCase()));
  return (named ? [file] : extensions.map((extension) => `${file}${extension}`)).find(isFile) ?? null;
}

/** The last meaningful line of a command's output, for the progress list. */
export function lastOutputLine(output: string, max = 160): string | undefined {
  const line = output
    .split(/\r?\n|\r/)
    // eslint-disable-next-line no-control-regex -- Strips the ESC colour sequences tools print.
    .map((entry) => entry.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "").trim())
    .filter(Boolean)
    .at(-1);
  if (!line) return undefined;
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}
