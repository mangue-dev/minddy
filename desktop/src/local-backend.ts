import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { utilityProcess } from "electron";

import { writeFileAtomic } from "@/lib/code-agent/engine/atomic-file";
import { parseEnvFile } from "@/lib/desktop/local-account";
import { classifyDockerFailure, problemFix } from "@/lib/desktop/local-docker";
import {
  CLI_PROJECT_LABEL,
  INSTANCE_LABEL,
  appContainerEnvironment,
  appRunArguments,
  containerName,
  databaseContainer,
  newProjectId,
  parseContainerListing,
  projectVolumes,
  schedulerRunArguments,
  serverContainerPlan,
  withArchivedDataKeys,
  type LocalInstanceState,
  type ObservedContainer,
} from "@/lib/desktop/local-instance";
import { IMAGE_SCHEMA_FILE, createPullProgress, imageCompatibility, newestMigration, parseImageSchema } from "@/lib/desktop/local-image";
import {
  installMessage,
  kitProblemCode,
  lastOutputLine,
  type InstallMessage,
  type LocalInstallTransfer,
} from "@/lib/desktop/local-installer";
import {
  appendLog,
  instanceBackupsDir,
  instanceDir,
  instanceEnvFile,
  rememberKeys,
  restoreKeys,
  syncInstanceFiles,
  verifiedKit,
} from "./local-instance-store";
import { runTool, toolEnvironment, type RunResult } from "./local-toolchain";

/**
 * MIN-1147 — the backend of the local instance: the Supabase CLI stack, the
 * server and scheduler containers, and the operations image for backups.
 *
 * `LocalBackend` is the seam the plan names: the app only ever calls these
 * operations, so another backend could take this one's place without the
 * runtime, installer or menus changing. `dockerCliBackend` is the one there
 * is: Docker and the Supabase CLI, with the volumes every earlier
 * installation already has.
 */

/** Injected by `scripts/build-desktop.mjs` (see `scripts/desktop-self-host-kit.mjs`). */
declare const __MINDDY_SERVER_IMAGE__: string | null;
declare const __MINDDY_OPS_IMAGE__: string | null;
declare const __MINDDY_SCHEDULER_IMAGE__: string;
declare const __MINDDY_SELF_HOSTING_RELEASE__: string;

/**
 * The server and operations images of the kit's own version; null in a
 * development build that was not given images built from its tree, which
 * then cannot install or update a local instance (MIN-1160).
 */
export const SERVER_IMAGE = __MINDDY_SERVER_IMAGE__;
export const OPS_IMAGE = __MINDDY_OPS_IMAGE__;
export const SCHEDULER_IMAGE = __MINDDY_SCHEDULER_IMAGE__;
/** The release the server image is: always the app's own in a release build. */
export const SERVER_RELEASE = __MINDDY_SELF_HOSTING_RELEASE__;

/** A failure the window can explain: a catalog message, the log line behind it. */
export class BackendFailure extends Error {
  constructor(
    readonly detail: InstallMessage,
    readonly output = "",
  ) {
    super("code" in detail ? detail.code : detail.text);
  }
}

/**
 * Turns a failed command into the message the person reads: a situation the
 * kit names, a known Docker problem, else `fallback`. The output itself goes
 * to the logs with the failure, never to the page (MIN-1162).
 */
export function failureOf(result: RunResult, fallback: InstallMessage = installMessage("localStartFailed")): BackendFailure {
  const named = kitProblemCode(result.output);
  if (named) return new BackendFailure(installMessage(named), result.output);
  const problem = classifyDockerFailure(result.output);
  if (problem) {
    // The button the error screen offers for it (Docker started, upgraded,
    // allowed); none known keeps the screen's retry.
    const fix = problemFix(problem);
    const failure = new BackendFailure(installMessage(problem), result.output);
    return fix ? Object.assign(failure, { fix }) : failure;
  }
  return new BackendFailure(fallback, result.output);
}

export type Report = (line: string) => void;
/** How much of the server image arrived; undefined while nothing can be counted. */
export type ReportTransfer = (transfer: LocalInstallTransfer | undefined) => void;

export interface InstanceStatus {
  app?: ObservedContainer;
  scheduler?: ObservedContainer;
}

export interface LocalBackend {
  /** Pulls what the instance runs, before anything else changes. */
  install(state: LocalInstanceState, signal: AbortSignal, report: Report, transfer?: ReportTransfer): Promise<void>;
  /** Starts the database stack alone, its migrations untouched: what a backup before an update needs. */
  startDatabase(state: LocalInstanceState, signal: AbortSignal, report: Report): Promise<void>;
  /** Starts the database stack (applying migrations), then the server and the scheduler. */
  start(state: LocalInstanceState, signal: AbortSignal, report: Report, options?: { image?: string | null }): Promise<void>;
  /**
   * The same on the release the instance already runs, its database left as it
   * is: what an instance whose update was put off starts with (MIN-1368).
   */
  startInstalled(state: LocalInstanceState & { release: string; image: string }, signal: AbortSignal, report: Report): Promise<void>;
  /** Stops the server, the scheduler and the database stack; the data stays in the volumes. */
  stop(state: LocalInstanceState): Promise<void>;
  status(state: LocalInstanceState): Promise<InstanceStatus>;
  /** Applies the release's migrations to a running stack. */
  migrate(state: LocalInstanceState, signal: AbortSignal, report: Report): Promise<void>;
  /** A hot backup, in the server's archive format (MIN-1145); resolves with its path. */
  dump(state: LocalInstanceState, signal: AbortSignal, report: Report): Promise<string>;
  /**
   * Restores an archive into new volumes; resolves with the instance's new
   * state. `passphrase` opens an archive made elsewhere (a server's); the
   * instance's own opens the ones it made.
   */
  restore(
    state: LocalInstanceState,
    archive: string,
    signal: AbortSignal,
    report: Report,
    options?: { passphrase?: string },
  ): Promise<LocalInstanceState>;
  /**
   * Removes the containers and minddy's images and, unless `keepData`, the
   * volumes of the instance's project and of `otherProjects`, the ones
   * restores replaced. Rejects when a container or a volume is still there:
   * the caller then keeps the folder and the keys that open the data.
   */
  uninstall(state: LocalInstanceState, options: { keepData: boolean; otherProjects?: readonly string[] }): Promise<void>;
}

// ---------------------------------------------------------------------------
// Running the kit and the tools
// ---------------------------------------------------------------------------

const BACKEND_LOG = "backend.log";

/**
 * Runs one kit command (`scripts/desktop-kit-runner.mjs`) in an Electron
 * utility process, against the instance folder. Its output goes to the
 * instance's log and, line by line, to `report`.
 */
async function runKit(
  state: LocalInstanceState,
  command: "bootstrap" | "stack-start",
  args: string[],
  signal: AbortSignal,
  report: Report,
  extraEnv: Record<string, string> = {},
): Promise<RunResult> {
  // A cancel that landed before this step starts nothing: an abort listener
  // added to a signal already aborted would never fire.
  if (signal.aborted) return { ok: false, stdout: "", output: "" };
  const { root } = verifiedKit();
  const env = {
    ...(await toolEnvironment()),
    ...extraEnv,
    MINDDY_SELF_HOST_ROOT: instanceDir(state.id),
    MINDDY_KIT_COMMAND: command,
    MINDDY_KIT_ARGS: JSON.stringify(args),
  };
  appendLog(state, BACKEND_LOG, `\n[${new Date().toISOString()}] ${command} ${args.join(" ")}`);
  return new Promise((resolve) => {
    const child = utilityProcess.fork(path.join(root, "scripts", "desktop-kit-runner.mjs"), [], {
      cwd: instanceDir(state.id),
      env: env as Record<string, string>,
      stdio: "pipe",
      serviceName: "minddy self-hosting",
    });
    let output = "";
    const collect = (chunk: Buffer) => {
      const text = chunk.toString();
      output = (output + text).slice(-16_000);
      appendLog(state, BACKEND_LOG, text);
      const line = lastOutputLine(text);
      if (line) report(line);
    };
    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);
    const abort = () => child.kill();
    signal.addEventListener("abort", abort, { once: true });
    child.once("exit", (code) => {
      signal.removeEventListener("abort", abort);
      resolve({ ok: code === 0 && !signal.aborted, stdout: output, output });
    });
  });
}

async function docker(
  state: LocalInstanceState,
  args: string[],
  options: {
    signal?: AbortSignal;
    timeoutMs?: number;
    env?: Record<string, string>;
    report?: Report;
    onChunk?: (text: string) => void;
  } = {},
): Promise<RunResult> {
  const result = await runTool(["docker", ...args], {
    signal: options.signal,
    timeoutMs: options.timeoutMs ?? 120_000,
    env: options.env,
    onOutput: options.report,
    onChunk: options.onChunk,
  });
  // Never the arguments of `run`: they hold no secret, but they are long.
  appendLog(state, BACKEND_LOG, `docker ${args[0]} → ${result.ok ? "ok" : "failed"}${result.ok ? "" : `: ${lastOutputLine(result.output) ?? ""}`}`);
  return result;
}

function envValues(state: LocalInstanceState): Record<string, string> {
  const file = instanceEnvFile(state);
  return existsSync(file) ? parseEnvFile(readFileSync(file, "utf8")) : {};
}

/** The Docker network of the stack (`SUPABASE_NETWORK_ID`, MIN-1142), else the CLI's default. */
function stackNetwork(state: LocalInstanceState): string {
  return envValues(state).SUPABASE_NETWORK_ID || `supabase_network_${state.projectId}`;
}

/** The stack's keys, for the CLI commands the app runs itself (`stop`). */
function stackEnvironment(state: LocalInstanceState): Record<string, string> {
  const values = envValues(state);
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (key.startsWith("SUPABASE_AUTH_") || key === "SUPABASE_NETWORK_ID") env[key] = value;
  }
  return env;
}

async function supabaseCli(state: LocalInstanceState, args: string[], signal?: AbortSignal, report?: Report): Promise<RunResult> {
  const result = await runTool(["supabase", ...args], {
    cwd: instanceDir(state.id),
    signal,
    timeoutMs: 15 * 60_000,
    env: stackEnvironment(state),
    onOutput: report,
  });
  appendLog(state, BACKEND_LOG, `supabase ${args.join(" ")} → ${result.ok ? "ok" : "failed"}\n${result.ok ? "" : result.output.slice(-4_000)}`);
  return result;
}

/**
 * Stops one project's stack, named explicitly: the CLI would otherwise take
 * the project from the instance's `supabase/config.toml`, which a restore
 * rewrites, and `--no-backup` would delete whichever project it names.
 */
async function stopStack(state: LocalInstanceState, options: { deleteData: boolean }): Promise<RunResult> {
  return supabaseCli(state, ["stop", "--project-id", state.projectId, ...(options.deleteData ? ["--no-backup"] : [])]);
}

async function imagePresent(state: LocalInstanceState, image: string): Promise<boolean> {
  return (await docker(state, ["image", "inspect", "--format", "{{.Id}}", image], { timeoutMs: 30_000 })).ok;
}

/** The image, present on this computer; a build without one stops here with the reason. */
async function pull(
  state: LocalInstanceState,
  image: string | null,
  signal: AbortSignal,
  report: Report,
  transfer?: ReportTransfer,
): Promise<string> {
  if (!image) throw new BackendFailure(installMessage("serverImageMissing"));
  if (await imagePresent(state, image)) return image;
  const count = createPullProgress();
  const result = await docker(state, ["pull", image], {
    signal,
    timeoutMs: 60 * 60_000,
    report,
    onChunk: (text) => {
      const parts = count(text);
      if (parts) transfer?.({ unit: "parts", ...parts });
    },
  });
  if (!result.ok) throw failureOf(result, installMessage("dockerPullFailed"));
  return image;
}

/** The newest migration of the kit the app ships. */
function kitSchema(): string {
  const migrations = Object.keys(verifiedKit().files)
    .filter((file) => file.startsWith("supabase/migrations/"))
    .map((file) => file.slice("supabase/migrations/".length));
  const newest = newestMigration(migrations);
  if (!newest) throw new BackendFailure(installMessage("kitInvalid"));
  return newest;
}

/**
 * Refuses a server image older than the kit's migrations, before they run
 * (MIN-1160): the image's newest migration is stamped in it by the
 * Dockerfile, and an image without the stamp predates the check.
 */
async function ensureImageMatchesKit(state: LocalInstanceState, image: string): Promise<void> {
  const read = await docker(
    state,
    ["run", "--rm", "--network", "none", "--entrypoint", "cat", image, IMAGE_SCHEMA_FILE],
    { timeoutMs: 60_000 },
  );
  const imageSchema = read.ok ? parseImageSchema(read.stdout) : null;
  const kit = kitSchema();
  const verdict = imageCompatibility(imageSchema, kit);
  appendLog(state, BACKEND_LOG, `image ${image}: schema ${imageSchema ?? "unknown"}, kit ${kit} → ${verdict}`);
  if (verdict !== "compatible") throw new BackendFailure(installMessage("serverImageTooOld"), read.output);
}

/** What the server reports in Administration › Instance: the image it runs and its id. */
async function imageIdentity(state: LocalInstanceState, image: string): Promise<Record<string, string>> {
  const inspect = await docker(state, ["image", "inspect", "--format", "{{.Id}}", image], { timeoutMs: 30_000 });
  const id = inspect.ok ? inspect.stdout.trim() : "";
  return { MINDDY_SERVER_IMAGE: image, ...(/^sha256:[0-9a-f]{64}$/.test(id) ? { MINDDY_SERVER_IMAGE_ID: id } : {}) };
}

async function listContainers(state: LocalInstanceState): Promise<ObservedContainer[]> {
  const result = await docker(state, ["ps", "--all", "--no-trunc", "--filter", `label=${INSTANCE_LABEL}=${state.id}`, "--format", "{{json .}}"], { timeoutMs: 30_000 });
  return result.ok ? parseContainerListing(result.stdout) : [];
}

async function removeContainer(state: LocalInstanceState, name: string): Promise<void> {
  await docker(state, ["stop", "--time", "20", name], { timeoutMs: 60_000 });
  await docker(state, ["rm", "--force", name], { timeoutMs: 60_000 });
}

/** Both containers at once: each may take its whole delay to stop. */
async function removeServerContainers(state: LocalInstanceState): Promise<void> {
  await Promise.all([
    removeContainer(state, containerName(state, "scheduler")),
    removeContainer(state, containerName(state, "app")),
  ]);
}

/** One command's output lines; a command that failed stops the uninstall, since nothing proves what is left. */
async function dockerLines(state: LocalInstanceState, args: string[]): Promise<string[]> {
  const result = await docker(state, args, { timeoutMs: 60_000 });
  if (!result.ok) throw failureOf(result, installMessage("uninstallFailed"));
  return result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

/**
 * Removes what `supabase stop` left of a project, then checks that nothing
 * is: the CLI may be missing, or fail without saying so.
 */
async function removeProject(state: LocalInstanceState, projectId: string, options: { keepData: boolean }): Promise<void> {
  const label = `label=${CLI_PROJECT_LABEL}=${projectId}`;
  const containers = () => dockerLines(state, ["ps", "--all", "--quiet", "--filter", label]);
  const volumes = async () => [
    ...new Set([
      ...(await dockerLines(state, ["volume", "ls", "--quiet", "--filter", label])),
      ...projectVolumes(await dockerLines(state, ["volume", "ls", "--quiet"]), projectId),
    ]),
  ];
  const left = await containers();
  if (left.length > 0) await docker(state, ["rm", "--force", ...left], { timeoutMs: 120_000 });
  const servers = (await dockerLines(state, ["ps", "--all", "--filter", `label=${INSTANCE_LABEL}=${state.id}`, "--format", "{{.Names}}"]));
  let output = "";
  if (!options.keepData) {
    const data = await volumes();
    if (data.length > 0) output = (await docker(state, ["volume", "rm", ...data], { timeoutMs: 120_000 })).output;
  }
  const remaining = [...servers, ...(await containers()), ...(options.keepData ? [] : await volumes())];
  if (remaining.length > 0) {
    throw new BackendFailure(installMessage("uninstallFailed"), `still there: ${remaining.join(", ")}\n${output}`);
  }
}

/** The scheduler's program, from the kit the app was built with. */
function schedulerSource(): string {
  return readFileSync(path.join(verifiedKit().root, "deploy", "self-hosted", "scheduler.mjs"), "utf8");
}

/**
 * Generated once per instance and kept beside its `.env.local` only: it is
 * not among the keys sealed in the keychain, so an archive copied elsewhere
 * cannot be opened once the instance folder is gone.
 */
function backupPassphraseFile(state: LocalInstanceState): string {
  return path.join(instanceDir(state.id), "backup.passphrase");
}

function ensureBackupPassphrase(state: LocalInstanceState): string {
  const file = backupPassphraseFile(state);
  if (!existsSync(file)) writeFileAtomic(file, `${randomBytes(32).toString("base64url")}\n`);
  return file;
}

/** Linux bind mounts keep owners: the operations container writes as this account. */
function hostUser(): string[] {
  return process.platform === "linux" && process.getuid && process.getgid
    ? ["--user", `${process.getuid()}:${process.getgid()}`]
    : [];
}

/** The local stack's superuser, reachable by container name on its network. */
function superuserUrl(projectId: string): string {
  return `postgresql://supabase_admin:postgres@${databaseContainer(projectId)}:5432/postgres`;
}

function migrateUrl(projectId: string): string {
  return `postgresql://postgres:postgres@${databaseContainer(projectId)}:5432/postgres`;
}

// ---------------------------------------------------------------------------
// The Docker and Supabase CLI backend
// ---------------------------------------------------------------------------

async function startContainers(
  state: LocalInstanceState,
  image: string,
  signal: AbortSignal,
  report: Report,
  release = SERVER_RELEASE,
): Promise<void> {
  const network = stackNetwork(state);
  const containers = await listContainers(state);
  const app = containers.find((entry) => entry.name === containerName(state, "app"));
  const plan = serverContainerPlan(app, image);
  if (plan === "adopt") {
    report("minddy is already running.");
  } else {
    if (plan === "replace") await removeContainer(state, containerName(state, "app"));
    // Docker reads the file on this computer; it is written only for this
    // start and holds what `.env.local` already holds.
    const envFile = path.join(instanceDir(state.id), ".server.env");
    writeFileAtomic(envFile, appContainerEnvironment(readFileSync(instanceEnvFile(state), "utf8"), state, await imageIdentity(state, image)));
    try {
      const result = await docker(
        state,
        appRunArguments({ state, image, release, network, envFile }),
        { signal, timeoutMs: 10 * 60_000 },
      );
      if (!result.ok) throw failureOf(result);
    } finally {
      rmSync(envFile, { force: true });
    }
  }

  const cronSecret = envValues(state).CRON_SECRET;
  const scheduler = containers.find((entry) => entry.name === containerName(state, "scheduler"));
  if (scheduler?.running && plan === "adopt") return;
  if (scheduler) await removeContainer(state, containerName(state, "scheduler"));
  if (!cronSecret) {
    report("Scheduled jobs are off: the instance has no CRON_SECRET.");
    return;
  }
  const result = await docker(
    state,
    schedulerRunArguments({ state, image: SCHEDULER_IMAGE, release, network, source: schedulerSource() }),
    { signal, timeoutMs: 10 * 60_000, env: { CRON_SECRET: cronSecret } },
  );
  // The instance works without it; the next start tries again.
  if (!result.ok) report(`The scheduler could not start: ${lastOutputLine(result.output) ?? "unknown error"}.`);
}

async function bootstrap(state: LocalInstanceState, signal: AbortSignal, report: Report): Promise<void> {
  syncInstanceFiles(state);
  await restoreKeys(state);
  const result = await runKit(
    state,
    "bootstrap",
    // The scheduler capability gives the instance a CRON_SECRET (MIN-865).
    ["--minimal", "--app-url", `http://localhost:${state.ports.app}`, "--enable", "scheduler"],
    signal,
    report,
  );
  if (signal.aborted) throw new BackendFailure(installMessage("installCanceled"));
  if (!result.ok) throw failureOf(result);
  await rememberKeys(state);
}

export const dockerCliBackend: LocalBackend = {
  async install(state, signal, report, transfer) {
    const server = await pull(state, SERVER_IMAGE, signal, report, transfer);
    // What follows is short and has no size of its own.
    transfer?.(undefined);
    await pull(state, SCHEDULER_IMAGE, signal, report);
    // Before anything migrates: the kit's schema must not be ahead of the server.
    await ensureImageMatchesKit(state, server);
    mkdirSync(instanceBackupsDir(state), { recursive: true, mode: 0o700 });
    ensureBackupPassphrase(state);
  },

  async startDatabase(state, signal, report) {
    syncInstanceFiles(state);
    await restoreKeys(state);
    const result = await runKit(state, "stack-start", [], signal, report);
    if (signal.aborted) throw new BackendFailure(installMessage("installCanceled"));
    if (!result.ok) throw failureOf(result);
  },

  async start(state, signal, report, options = {}) {
    const image = await pull(state, options.image ?? SERVER_IMAGE, signal, report);
    await pull(state, SCHEDULER_IMAGE, signal, report);
    await bootstrap(state, signal, report);
    await startContainers(state, image, signal, report);
  },

  async startInstalled(state, signal, report) {
    const image = await pull(state, state.image, signal, report);
    await pull(state, SCHEDULER_IMAGE, signal, report);
    await this.startDatabase(state, signal, report);
    await startContainers(state, image, signal, report, state.release);
  },

  async stop(state) {
    await removeServerContainers(state);
    await stopStack(state, { deleteData: false });
  },

  async status(state) {
    const containers = await listContainers(state);
    return {
      app: containers.find((entry) => entry.name === containerName(state, "app")),
      scheduler: containers.find((entry) => entry.name === containerName(state, "scheduler")),
    };
  },

  async migrate(state, signal, report) {
    // The bootstrap applies the release's migrations with the Supabase CLI
    // (`db push`), which records them in the history the server's runner reads.
    await bootstrap(state, signal, report);
  },

  async dump(state, signal, report) {
    const backups = instanceBackupsDir(state);
    mkdirSync(backups, { recursive: true, mode: 0o700 });
    const passphrase = ensureBackupPassphrase(state);
    const ops = await pull(state, OPS_IMAGE, signal, report);
    const result = await docker(
      state,
      [
        "run", "--rm", "--network", stackNetwork(state), "--read-only", "--tmpfs", "/tmp",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges:true", ...hostUser(),
        // The complete profile's archive: database, Storage files and the
        // configuration, which holds the keys the data is encrypted with.
        "--env", "MINDDY_MODE=full",
        "--env", "MINDDY_ENV_FILE=/srv/minddy-config/minddy.env",
        "--env", "MINDDY_BACKUP_DB_URL",
        "--volume", `${instanceEnvFile(state)}:/srv/minddy-config/minddy.env:ro`,
        "--volume", `${passphrase}:/srv/minddy-config/backup.passphrase:ro`,
        "--volume", `${backups}:/srv/minddy-backups`,
        "--volume", `supabase_storage_${state.projectId}:/srv/minddy-storage/storage:ro`,
        ops, "backup", "--output", "/srv/minddy-backups",
        "--storage", "/srv/minddy-storage/storage",
        "--passphrase-file", "/srv/minddy-config/backup.passphrase",
      ],
      { signal, timeoutMs: 60 * 60_000, env: { MINDDY_BACKUP_DB_URL: superuserUrl(state.projectId) }, report },
    );
    if (!result.ok) throw failureOf(result);
    const written = /backup written: (\S+)/.exec(result.output)?.[1];
    const name = written ? path.posix.basename(written) : null;
    if (!name || !existsSync(path.join(backups, name))) throw failureOf(result);
    return path.join(backups, name);
  },

  async restore(state, archive, signal, report, options = {}) {
    const id = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const work = path.join(instanceDir(state.id), `restore-${id}`);
    const opened = path.join(work, "archive");
    mkdirSync(work, { recursive: true, mode: 0o700 });
    let passphrase = ensureBackupPassphrase(state);
    if (options.passphrase) {
      passphrase = path.join(work, "archive.passphrase");
      writeFileAtomic(passphrase, `${options.passphrase.trim()}\n`);
    }
    const envFile = instanceEnvFile(state);
    const previousEnv = readFileSync(envFile, "utf8");
    // A new project, hence new volumes: the data the restore replaces stays
    // in the current project's volumes until the person removes it.
    const next: LocalInstanceState = { ...state, projectId: newProjectId(randomBytes(4).toString("hex")) };
    try {
      const ops = await pull(state, OPS_IMAGE, signal, report);
      report("Opening the archive and checking every file.");
      const open = await docker(
        state,
        [
          "run", "--rm", "--network", "none", "--read-only", "--tmpfs", "/tmp", "--cap-drop", "ALL",
          "--cap-add", "CHOWN", "--cap-add", "FOWNER", "--cap-add", "DAC_OVERRIDE",
          "--security-opt", "no-new-privileges:true", ...hostUser(),
          "--volume", `${path.dirname(archive)}:/srv/minddy-archive:ro`,
          "--volume", `${passphrase}:/srv/minddy-config/backup.passphrase:ro`,
          "--volume", `${work}:/srv/minddy-work`,
          ops, "backup-open", `/srv/minddy-archive/${path.basename(archive)}`,
          "--into", "/srv/minddy-work/archive", "--passphrase-file", "/srv/minddy-config/backup.passphrase",
        ],
        { signal, timeoutMs: 60 * 60_000, report },
      );
      if (!open.ok) throw failureOf(open);
      if (!/^scope=complete$/m.test(open.stdout)) throw new BackendFailure({ text: "This archive holds no database." });

      report("Stopping minddy; the current data stays in its volumes.");
      await this.stop(state);
      writeFileAtomic(path.join(instanceDir(state.id), `.env.local.before-restore-${id}`), previousEnv);
      const archivedEnv = readFileSync(path.join(opened, "config", "minddy.env"), "utf8");
      writeFileAtomic(envFile, withArchivedDataKeys(previousEnv, archivedEnv));
      // `restore-database` checks the archived root key against the stored data keys.
      writeFileAtomic(path.join(work, "minddy.env"), archivedEnv);

      report("Starting a new database.");
      syncInstanceFiles(next);
      // An empty migration folder: the restore applies them up to the archive's own.
      const migrations = path.join(instanceDir(state.id), "supabase", "migrations");
      rmSync(migrations, { recursive: true, force: true });
      mkdirSync(migrations);
      const started = await runKit(next, "stack-start", [], signal, report);
      if (!started.ok) throw failureOf(started);

      report("Loading the archived database.");
      const restored = await docker(
        next,
        [
          "run", "--rm", "--network", stackNetwork(next), "--read-only", "--tmpfs", "/tmp",
          "--cap-drop", "ALL", "--security-opt", "no-new-privileges:true",
          "--env", "MINDDY_MODE=full", "--env", "MINDDY_ENV_FILE=/srv/minddy-config/minddy.env",
          "--env", "MINDDY_BACKUP_DB_URL", "--env", "MINDDY_RESTORE_MIGRATE_URL",
          "--volume", `${path.join(work, "minddy.env")}:/srv/minddy-config/minddy.env:ro`,
          "--volume", `${opened}:/srv/minddy-work/archive:ro`,
          ops, "restore-database", "/srv/minddy-work/archive",
        ],
        {
          signal,
          timeoutMs: 2 * 60 * 60_000,
          env: { MINDDY_BACKUP_DB_URL: superuserUrl(next.projectId), MINDDY_RESTORE_MIGRATE_URL: migrateUrl(next.projectId) },
          report,
        },
      );
      if (!restored.ok) throw failureOf(restored);

      if (existsSync(path.join(opened, "storage"))) {
        report("Putting the Storage files back.");
        const copied = await docker(
          next,
          [
            // The Storage volume belongs to root: the copy runs as root, with no network.
            "run", "--rm", "--network", "none", "--user", "0:0", "--entrypoint", "cp",
            "--volume", `${path.join(opened, "storage")}:/srv/minddy-storage-archive:ro`,
            "--volume", `supabase_storage_${next.projectId}:/srv/minddy-storage`,
            ops, "-a", "/srv/minddy-storage-archive/.", "/srv/minddy-storage/",
          ],
          { signal, timeoutMs: 60 * 60_000 },
        );
        if (!copied.ok) throw failureOf(copied);
      }
      await this.start(next, signal, report);
      return next;
    } catch (error) {
      // Back to the data the instance had: its project, its configuration.
      // Only the new project's volumes go; the current project is never named.
      await stopStack(next, { deleteData: true }).catch(() => undefined);
      writeFileAtomic(envFile, previousEnv);
      syncInstanceFiles(state);
      throw error;
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  },

  async uninstall(state, { keepData, otherProjects = [] }) {
    await removeServerContainers(state);
    const projects = [state.projectId, ...(keepData ? [] : otherProjects.filter((id) => id !== state.projectId))];
    for (const projectId of projects) {
      // `--no-backup` removes the project's volumes: the data itself.
      await stopStack({ ...state, projectId }, { deleteData: !keepData });
      await removeProject(state, projectId, { keepData });
    }
    // Best effort from here: another container may use them, and none holds data.
    for (const image of new Set([SERVER_IMAGE, OPS_IMAGE, state.image, state.previousImage])) {
      if (image) await docker(state, ["image", "rm", image], { timeoutMs: 120_000 });
    }
    // Docker refuses to remove a network something still uses.
    if (!keepData) await docker(state, ["network", "rm", stackNetwork(state)], { timeoutMs: 30_000 });
  },
};
