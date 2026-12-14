import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";

import {
  localRuntimeProcessSpec,
  localRuntimeStopSpec,
} from "@/lib/desktop/local-runtime-platform";
import { createLocalRuntimeLifecycle } from "@/lib/desktop/local-runtime-lifecycle";
import { LOCAL_INSTANCE_ORIGIN } from "@/lib/desktop/local-account";
import { DOCKER_ENGINE_MINIMUM, dockerAction, dockerStateProblem } from "@/lib/desktop/local-docker";
import {
  MAX_AUTOMATIC_RESTARTS,
  containerName,
  needsUpdate,
  redactDiagnostic,
  restartDelayMs,
  tailLines,
  type LocalInstanceState,
  type UpdateStep,
} from "@/lib/desktop/local-instance";
import { MANAGED_INSTALL_MARKER, installMessage, withLocalOwnerAdmin } from "@/lib/desktop/local-installer";
import type { LocalRuntimeStatus } from "@/lib/desktop/server-choice";
import {
  BackendFailure,
  SERVER_IMAGE,
  SERVER_RELEASE,
  dockerCliBackend,
  type LocalBackend,
} from "./local-backend";
import { prepareLocalEncryption, startEncryptionCatchUp, stopEncryptionCatchUp } from "./local-encryption";
import {
  DEFAULT_INSTANCE_ID,
  adoptLegacyClone,
  appendLog,
  instanceDir,
  instancesRoot,
  readInstance,
  readLog,
  writeFileAtomic,
  writeInstance,
} from "./local-instance-store";
import { moveLocalAccount } from "./local-account";
import { prepareLocalStackSecrets } from "./local-stack-secrets";
import { ensureDockerRunning, logDockerTo, runTool, toolchainPathPrefix } from "./local-toolchain";

export const LOCAL_SELF_HOST_ORIGIN = LOCAL_INSTANCE_ORIGIN;
const LOCAL_RUNTIME_FILE = "local-runtime.json";
const RUNTIME_LOG = "runtime.log";

// Why the app started, waited for or installed Docker, in the instance's log
// and so in its diagnostic (MIN-1161): the running instance's, else the default one.
logDockerTo((line) => appendLog({ id: running?.id ?? DEFAULT_INSTANCE_ID }, RUNTIME_LOG, `[${new Date().toISOString()}] ${line}`));

/**
 * MIN-1147 — the local server the window shows, in one of two forms:
 *
 * - **an instance** the app manages, under `userData/instances/<id>`: the
 *   published server image in Docker beside a Supabase CLI stack, installed,
 *   updated and backed up by the app (`local-backend.ts`);
 * - **a folder** the person installed themselves with `pnpm self-host:local`,
 *   which the app only starts and stops, as before.
 *
 * Both are named by a folder, the "root", which the account, encryption and
 * stack-key modules read `.env.local` from. A clone the app installed before
 * MIN-1147 becomes an instance the first time it is read.
 */

function runtimeFile(): string {
  return path.join(app.getPath("userData"), LOCAL_RUNTIME_FILE);
}

/** Accepts only a minddy clone that exposes the supported local launcher. */
export function validateLocalRuntimeRoot(root: string): string {
  const normalized = path.resolve(root);
  let packageJson: { scripts?: Record<string, unknown> };
  try {
    packageJson = JSON.parse(readFileSync(path.join(normalized, "package.json"), "utf8"));
  } catch {
    throw new Error("Choose the minddy folder created during local installation.");
  }
  if (packageJson.scripts?.["self-host:local"] !== "node scripts/self-hosting-local.mjs") {
    throw new Error("This folder does not contain the supported minddy local launcher.");
  }
  return normalized;
}

/** The instance a root names, or null for a person's own folder. */
function instanceIdOf(root: string): string | null {
  const resolved = path.resolve(root);
  return path.dirname(resolved) === instancesRoot() ? path.basename(resolved) : null;
}

export function isInstanceRoot(root: string): boolean {
  return instanceIdOf(root) !== null;
}

/**
 * The root the window's local server runs from, or null. A clone the app
 * installed (its marker file) is adopted as the default instance here, once:
 * its data, ports and keys carry over, and the clone itself is left alone.
 */
export function readLocalRuntimeRoot(): string | null {
  let raw: { root?: unknown; instance?: unknown };
  try {
    raw = JSON.parse(readFileSync(runtimeFile(), "utf8")) as typeof raw;
  } catch {
    return null;
  }
  if (typeof raw.instance === "string") {
    try {
      return readInstance(raw.instance) ? instanceDir(raw.instance) : null;
    } catch {
      return null;
    }
  }
  if (typeof raw.root !== "string") return null;
  let root: string;
  try {
    root = validateLocalRuntimeRoot(raw.root);
  } catch {
    return null;
  }
  if (!existsSync(path.join(root, MANAGED_INSTALL_MARKER))) return root;
  try {
    const state = readInstance(DEFAULT_INSTANCE_ID) ?? adoptLegacyClone(root);
    const dir = instanceDir(state.id);
    markManaged(dir);
    moveLocalAccount(root, dir);
    writeLocalRuntimeInstance(state.id);
    appendLog(state, RUNTIME_LOG, `[${new Date().toISOString()}] adopted the installation in ${root} (project ${state.projectId}).`);
    return dir;
  } catch (error) {
    console.warn(`[local-runtime] the previous installation could not be adopted: ${error instanceof Error ? error.message : error}`);
    return root;
  }
}

/** A person's own folder, chosen with "Use an existing installation". */
export function writeLocalRuntimeRoot(root: string): string {
  const normalized = validateLocalRuntimeRoot(root);
  writeFileSync(runtimeFile(), `${JSON.stringify({ root: normalized }, null, 2)}\n`, "utf8");
  return normalized;
}

export function writeLocalRuntimeInstance(id: string): string {
  writeFileSync(runtimeFile(), `${JSON.stringify({ instance: id }, null, 2)}\n`, "utf8");
  return instanceDir(id);
}

/**
 * The instance folder counts as an installation the app manages: encryption,
 * stack keys and the owner's admin access apply to it as they did to the
 * clones the app installed.
 */
export function markManaged(dir: string): void {
  const marker = path.join(dir, MANAGED_INSTALL_MARKER);
  if (!existsSync(marker)) writeFileAtomic(marker, "", 0o644);
}

async function isHealthy(signal: AbortSignal): Promise<boolean> {
  try {
    return (await fetch(`${LOCAL_SELF_HOST_ORIGIN}/api/health`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
    })).ok;
  } catch {
    return false;
  }
}

/**
 * An instance the app installed gets the local owner's admin access on its
 * next start; a folder the person installed themselves keeps the usual rule.
 */
function prepareLocalOwnerAdmin(root: string): void {
  const envFile = path.join(root, ".env.local");
  if (!existsSync(path.join(root, MANAGED_INSTALL_MARKER)) || !existsSync(envFile)) return;
  try {
    const before = readFileSync(envFile, "utf8");
    const after = withLocalOwnerAdmin(before);
    if (after !== before) writeFileSync(envFile, after, { encoding: "utf8", mode: 0o600 });
  } catch {
    console.warn("[local-runtime] the local owner's admin access could not be recorded.");
  }
}

// ---------------------------------------------------------------------------
// The instance the app manages
// ---------------------------------------------------------------------------

const HEALTH_TIMEOUT_MS = 10 * 60_000;
const WATCH_INTERVAL_MS = 60_000;

let backend: LocalBackend = dockerCliBackend;
/** The instance this app started and still watches. */
let running: { id: string; controller: AbortController } | null = null;
let starting: { id: string; promise: Promise<void>; controller: AbortController } | null = null;
let stopping: Promise<void> | null = null;
let watcher: ReturnType<typeof setTimeout> | null = null;
let status: LocalRuntimeStatus | null = null;
let statusListener: (status: LocalRuntimeStatus | null) => void = () => {};

/** For tests: another backend in place of Docker. */
export function useLocalBackend(next: LocalBackend): void {
  backend = next;
}

/** What the window shows while the instance starts; null once it runs. */
export function localRuntimeStatus(): LocalRuntimeStatus | null {
  return status;
}

export function onLocalRuntimeStatus(listener: (status: LocalRuntimeStatus | null) => void): void {
  statusListener = listener;
}

function setStatus(next: LocalRuntimeStatus | null): void {
  status = next;
  statusListener(next);
}

function log(state: Pick<LocalInstanceState, "id">, line: string): void {
  appendLog(state, RUNTIME_LOG, `[${new Date().toISOString()}] ${line}`);
}

async function waitForHealth(state: LocalInstanceState, signal: AbortSignal): Promise<void> {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    signal.throwIfAborted();
    if (await isHealthy(signal)) return;
    const { app: container } = await backend.status(state);
    // A server that stopped, or crashes in a loop, will not answer: say so
    // now, with its last lines.
    if (container?.stopped) {
      const logs = await runTool(["docker", "logs", "--tail", "40", containerName(state, "app")], { timeoutMs: 20_000 });
      log(state, `the server stopped:\n${logs.output}`);
      throw new BackendFailure(installMessage("localStartFailed"), logs.output);
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
  throw new BackendFailure(installMessage("healthTimeout"));
}

/** Docker answering, started in the background if needed; else the reason it cannot. */
async function requireDocker(signal: AbortSignal): Promise<void> {
  const remaining = await ensureDockerRunning(signal, () => {
    setStatus({ ...(status ?? { phase: "starting" }), detail: installMessage("dockerWaiting") });
  });
  if (!remaining) return;
  const problem = dockerStateProblem(remaining.state);
  const fix = dockerAction(remaining.state);
  const detail =
    remaining.state === "outdated"
      ? installMessage("dockerOutdatedVersion", { version: remaining.version ?? "?", minimum: DOCKER_ENGINE_MINIMUM })
      : installMessage(problem ?? "localStartFailed");
  throw Object.assign(new BackendFailure(detail), { fix: fix === "none" ? "retry" : fix });
}

/**
 * Updates the instance to the app's release: a backup first, the new image,
 * the release's migrations, the new server, and a health check. A server that
 * does not answer is replaced by the previous image again; the backup stays
 * in the instance's backups folder whatever happens.
 */
async function updateInstance(state: LocalInstanceState, signal: AbortSignal): Promise<LocalInstanceState> {
  const report = (step: UpdateStep) => (line: string) => {
    log(state, line);
    setStatus({ phase: "updating", step, release: SERVER_RELEASE, detail: { text: line } });
  };
  const step = (name: UpdateStep) => {
    log(state, `update to ${SERVER_RELEASE}: ${name}`);
    setStatus({ phase: "updating", step: name, release: SERVER_RELEASE });
  };
  log(state, `update from ${state.release ?? "unknown"} (${state.image ?? "no image"}) to ${SERVER_RELEASE} (${SERVER_IMAGE})`);

  step("backup");
  // A hot backup needs the database: its stack starts as it is, migrations
  // untouched. No backup, no update: the data is never changed without one.
  await backend.startDatabase(state, signal, report("backup"));
  const archive = await backend.dump(state, signal, report("backup"));
  log(state, `backup before the update: ${archive}`);

  step("pull");
  await backend.install(state, signal, report("pull"));

  step("migrate");
  await backend.migrate(state, signal, report("migrate"));

  try {
    step("start");
    await backend.start(state, signal, report("start"), { image: SERVER_IMAGE });
    step("check");
    await waitForHealth(state, signal);
  } catch (error) {
    // A cancel (quit, restart, another server) is not a failed update: the
    // stop that follows takes the instance down, and the next start resumes.
    if (signal.aborted) throw error;
    if (state.image && state.image !== SERVER_IMAGE) {
      log(state, `the new server did not start or answer; starting ${state.image} again.`);
      await backend.start(state, signal, report("check"), { image: state.image }).catch(() => undefined);
      throw new BackendFailure(installMessage("updateRolledBack", { release: SERVER_RELEASE }), error instanceof BackendFailure ? error.output : "");
    }
    throw error;
  }
  const next: LocalInstanceState = { ...state, previousImage: state.image, image: SERVER_IMAGE, release: SERVER_RELEASE };
  writeInstance(next);
  return next;
}

async function startInstance(id: string, signal: AbortSignal): Promise<void> {
  const state = readInstance(id);
  if (!state) throw new BackendFailure(installMessage("localStartFailed"));
  const root = instanceDir(id);
  setStatus({ phase: "starting" });
  log(state, "start");
  await requireDocker(signal);
  markManaged(root);
  prepareLocalOwnerAdmin(root);
  await prepareLocalStackSecrets(root);
  const secret = await prepareLocalEncryption(root);

  let current = state;
  if (needsUpdate(state, SERVER_RELEASE, SERVER_IMAGE)) {
    current = await updateInstance(state, signal);
  } else {
    await backend.start(state, signal, (line) => {
      log(state, line);
      setStatus({ phase: "starting", detail: { text: line } });
    }, { image: state.image ?? SERVER_IMAGE });
    await waitForHealth(state, signal);
    if (state.release === null || state.image === null) {
      current = { ...state, release: SERVER_RELEASE, image: SERVER_IMAGE };
      writeInstance(current);
    }
  }
  log(current, `running ${current.release} (${current.image})`);
  setStatus(null);
  if (secret) startEncryptionCatchUp(root, secret);
}

/**
 * Restarts the server when it stops answering, `restartDelayMs` apart, at
 * most `MAX_AUTOMATIC_RESTARTS` times in a row. Docker restarts a container
 * that crashes by itself (`--restart unless-stopped`); this covers a server
 * that runs but no longer answers, and a stack Docker lost.
 */
function watchInstance(id: string, controller: AbortController): void {
  let failures = 0;
  let attempts = 0;
  const tick = async () => {
    watcher = null;
    if (controller.signal.aborted || running?.id !== id) return;
    if (await isHealthy(controller.signal)) {
      failures = 0;
      attempts = 0;
    } else if (++failures >= 2 && attempts < MAX_AUTOMATIC_RESTARTS && !starting && !stopping) {
      const state = readInstance(id);
      if (state) {
        log(state, `no answer for ${failures} checks: restart ${attempts + 1}`);
        await new Promise((resolve) => setTimeout(resolve, restartDelayMs(attempts)));
        attempts += 1;
        if (!controller.signal.aborted) {
          await backend.start(state, controller.signal, (line) => log(state, line)).catch((error) => {
            log(state, `restart failed: ${error instanceof Error ? error.message : error}`);
          });
        }
      }
    } else if (failures >= 2 && attempts >= MAX_AUTOMATIC_RESTARTS && !starting && !stopping) {
      // The automatic restarts are spent: show the error screen and its
      // retry, rather than leave the window on a page that no longer answers.
      const state = readInstance(id);
      // `running` stays set: quitting still stops the instance.
      if (state) log(state, `no answer after ${attempts} restarts: giving up`);
      setStatus({ phase: "failed", detail: installMessage("localStartFailed"), fix: "retry" });
      return;
    }
    if (!controller.signal.aborted) watcher = setTimeout(() => void tick(), WATCH_INTERVAL_MS);
  };
  watcher = setTimeout(() => void tick(), WATCH_INTERVAL_MS);
}

function startManaged(root: string): Promise<void> {
  const id = instanceIdOf(root);
  if (!id) throw new Error("Not an instance folder.");
  if (starting) return starting.id === id ? starting.promise : Promise.reject(new BackendFailure(installMessage("installBusy")));
  const controller = new AbortController();
  const attempt = {
    id,
    controller,
    promise: (async () => {
      // A stop still running (a restart, a reinstall) finishes first.
      await stopping;
      try {
        await startInstance(id, controller.signal);
      } catch (error) {
        const failure = error instanceof BackendFailure ? error : null;
        setStatus({
          phase: "failed",
          step: status?.step,
          detail: failure?.detail ?? (error instanceof Error ? { text: error.message } : installMessage("localStartFailed")),
          fix: (error as { fix?: LocalRuntimeStatus["fix"] }).fix ?? (failure ? "retry" : undefined),
        });
        const state = readInstance(id);
        if (state) log(state, `start failed: ${error instanceof Error ? error.message : error}\n${failure?.output ?? ""}`);
        throw error;
      }
      running = { id, controller };
      watchInstance(id, controller);
    })(),
  };
  starting = attempt;
  attempt.promise = attempt.promise.finally(() => {
    if (starting === attempt) starting = null;
  });
  return attempt.promise;
}

/**
 * Stops the instance: server, scheduler and database stack. Docker keeps
 * running for the other things it serves; the data stays in the volumes.
 */
function stopManaged(): Promise<void> {
  if (stopping) return stopping;
  const id = running?.id ?? starting?.id ?? null;
  starting?.controller.abort();
  running?.controller.abort();
  running = null;
  if (watcher) clearTimeout(watcher);
  watcher = null;
  if (!id) return Promise.resolve();
  const state = readInstance(id);
  if (!state) return Promise.resolve();
  log(state, "stop");
  stopping = backend.stop(state).catch((error) => {
    log(state, `stop failed: ${error instanceof Error ? error.message : error}`);
  }).finally(() => {
    stopping = null;
  });
  return stopping;
}

/** The instance this app runs and watches, or null. */
export function runningInstance(): LocalInstanceState | null {
  return running ? readInstance(running.id) : null;
}

/**
 * Logs and state the person can attach to a bug report, secrets removed:
 * the instance's settings, its logs, and the last lines of its containers.
 */
export async function localDiagnostic(id = DEFAULT_INSTANCE_ID): Promise<string> {
  const state = readInstance(id);
  if (!state) return "No local instance.";
  const docker = await runTool(["docker", "version", "--format", "{{.Client.Version}} / {{.Server.Version}}"], { timeoutMs: 15_000 });
  const containers = await runTool(["docker", "ps", "--all", "--filter", `label=com.supabase.cli.project=${state.projectId}`, "--format", "{{.Names}}\t{{.Status}}"], { timeoutMs: 15_000 });
  const appLogs = await runTool(["docker", "logs", "--tail", "300", containerName(state, "app")], { timeoutMs: 20_000 });
  const schedulerLogs = await runTool(["docker", "logs", "--tail", "100", containerName(state, "scheduler")], { timeoutMs: 20_000 });
  const sections = [
    `minddy ${app.getVersion()} on ${process.platform} ${process.arch}, server ${SERVER_RELEASE}`,
    `## Instance\n${JSON.stringify({ ...state, legacyRoot: state.legacyRoot ? "(set)" : undefined }, null, 2)}`,
    `## Docker\n${docker.stdout.trim() || docker.output.trim()}`,
    `## Supabase containers\n${containers.stdout.trim()}`,
    `## Runtime log\n${tailLines(readLog(state, RUNTIME_LOG))}`,
    `## Backend log\n${tailLines(readLog(state, "backend.log"))}`,
    `## Server\n${tailLines(appLogs.output)}`,
    `## Scheduler\n${tailLines(schedulerLogs.output)}`,
  ];
  return redactDiagnostic(sections.join("\n\n"));
}

/** Backs the instance up now; resolves with the archive's path. */
export async function backUpLocalInstance(): Promise<string> {
  const state = runningInstance();
  if (!state) throw new BackendFailure(installMessage("localStartFailed"));
  return backend.dump(state, new AbortController().signal, (line) => log(state, line));
}

/**
 * Restores an archive into the instance, then starts it on the restored data.
 * The data it replaces stays in the previous project's Docker volumes.
 */
export async function restoreLocalInstance(archive: string, passphrase?: string): Promise<void> {
  const id = running?.id ?? DEFAULT_INSTANCE_ID;
  const state = readInstance(id);
  if (!state) throw new BackendFailure(installMessage("localStartFailed"));
  await stopManaged();
  setStatus({ phase: "starting" });
  const controller = new AbortController();
  try {
    const restored = await backend.restore(state, archive, controller.signal, (line) => {
      log(state, line);
      setStatus({ phase: "starting", detail: { text: line } });
    }, { passphrase });
    writeInstance({ ...restored, release: SERVER_RELEASE, image: SERVER_IMAGE });
    log(restored, `restored ${path.basename(archive)}; the previous data stays in project ${state.projectId}.`);
  } catch (error) {
    setStatus(null);
    // Back on the data the instance had.
    await startManaged(instanceDir(id)).catch(() => undefined);
    throw error;
  }
  setStatus(null);
  await startManaged(instanceDir(id));
}

/** Removes the instance; `keepData` leaves its Docker volumes for a reinstall. */
export async function uninstallLocalInstance(options: { keepData: boolean }): Promise<void> {
  const id = running?.id ?? DEFAULT_INSTANCE_ID;
  const state = readInstance(id);
  await stopManaged();
  if (!state) return;
  await backend.uninstall(state, options);
}

// ---------------------------------------------------------------------------
// A folder the person installed themselves
// ---------------------------------------------------------------------------

function stopProcess(runtime: ChildProcess): void {
  if (runtime.exitCode === null && runtime.signalCode === null) {
    const spec = runtime.pid ? localRuntimeStopSpec(process.platform, runtime.pid) : null;
    if (spec) {
      // `cmd.exe` is only the launcher. Terminate its complete process tree so
      // pnpm, Supabase, and the local Next.js server do not survive app exit.
      spawn(spec.command, spec.args, {
        stdio: "ignore",
        windowsHide: spec.windowsHide,
      }).on("error", () => { runtime.kill("SIGTERM"); });
    } else {
      runtime.kill("SIGTERM");
    }
  }
}

const folderLifecycle = createLocalRuntimeLifecycle({
  healthy: isHealthy,
  spawn: (root: string) => {
    const validatedRoot = validateLocalRuntimeRoot(root);
    const spec = localRuntimeProcessSpec(process.platform, process.env.SHELL, toolchainPathPrefix());
    const env = { ...process.env };
    if (spec.pathPrefix) {
      const key = Object.keys(env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
      env[key] = `${spec.pathPrefix};${env[key] ?? ""}`;
    }
    return spawn(spec.command, spec.args, { cwd: validatedRoot, env, stdio: "ignore", windowsHide: spec.windowsHide });
  },
  stop: stopProcess,
});

// ---------------------------------------------------------------------------
// Both forms
// ---------------------------------------------------------------------------

/**
 * Starts the local server and resolves when it answers. The instance the app
 * manages starts with its own Supabase keys on the loopback (MIN-1142),
 * encrypted, and the content it still holds in clear is encrypted in the
 * background (MIN-1141).
 */
export async function startLocalRuntime(root: string): Promise<void> {
  if (isInstanceRoot(root)) return startManaged(root);
  const validatedRoot = validateLocalRuntimeRoot(root);
  prepareLocalOwnerAdmin(validatedRoot);
  await prepareLocalStackSecrets(validatedRoot);
  const secret = await prepareLocalEncryption(validatedRoot);
  await folderLifecycle.start(root);
  if (secret) startEncryptionCatchUp(validatedRoot, secret);
}

/** Whether the server this app started for that root still runs. */
export function ownsLocalRuntime(root: string): boolean {
  const id = instanceIdOf(root);
  if (id) return running?.id === id;
  return folderLifecycle.ownsLiveRuntime(validateLocalRuntimeRoot(root));
}

/**
 * Stops what the app started; resolves once it has stopped, so a restart
 * never races the stop before it.
 */
export function stopLocalRuntime(): Promise<void> {
  stopEncryptionCatchUp();
  folderLifecycle.stop();
  setStatus(null);
  return stopManaged();
}

/** Whether quitting must wait for the instance to stop. */
export function localRuntimeNeedsStop(): boolean {
  return running !== null || starting !== null || stopping !== null;
}
