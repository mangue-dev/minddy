import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { app } from "electron";

import {
  localRuntimeProcessSpec,
  localRuntimeStopSpec,
} from "@/lib/desktop/local-runtime-platform";
import { createLocalRuntimeLifecycle } from "@/lib/desktop/local-runtime-lifecycle";
import { writeFileAtomic } from "@/lib/code-agent/engine/atomic-file";
import { LOCAL_INSTANCE_ORIGIN } from "@/lib/desktop/local-account";
import { DOCKER_ENGINE_MINIMUM, dockerAction, dockerStateProblem } from "@/lib/desktop/local-docker";
import {
  LEGACY_PROJECT_ID,
  MAX_AUTOMATIC_RESTARTS,
  canStayOnRelease,
  containerName,
  needsUpdate,
  redactDiagnostic,
  restartDelayMs,
  tailLines,
  type LocalInstanceState,
  type UpdateStep,
} from "@/lib/desktop/local-instance";
import { MANAGED_INSTALL_MARKER, installMessage, pageMessage, withLocalOwnerAdmin } from "@/lib/desktop/local-installer";
import type { LocalRuntimeStatus } from "@/lib/desktop/server-choice";
import type { UpdateAnswer } from "@/lib/desktop/update-choice";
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
  forgetKeys,
  instanceDir,
  instancesRoot,
  readInstance,
  rememberedProjects,
  removeInstanceFolder,
  RUNTIME_LOG,
  readLog,
  writeInstance,
} from "./local-instance-store";
import { forgetLocalAccount, moveLocalAccount } from "./local-account";
import { prepareLocalStackSecrets } from "./local-stack-secrets";
import { ensureDockerRunning, logDockerTo, runTool, toolchainPathPrefix } from "./local-toolchain";

export const LOCAL_SELF_HOST_ORIGIN = LOCAL_INSTANCE_ORIGIN;
const LOCAL_RUNTIME_FILE = "local-runtime.json";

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
const CANCELED_START_WAIT_MS = 10_000;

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

/** What the window shows of the instance; null once its own pages are in the window. */
export function localRuntimeStatus(): LocalRuntimeStatus | null {
  return status;
}

export function onLocalRuntimeStatus(listener: (status: LocalRuntimeStatus | null) => void): void {
  statusListener = listener;
}

/**
 * The page shows catalog messages only (MIN-1162): a command's own line stays
 * in `runtime.log`, which every caller writes before reporting.
 */
function setStatus(next: LocalRuntimeStatus | null): void {
  if (next?.detail) {
    const { detail, ...rest } = next;
    const shown = pageMessage(detail, next.phase === "failed");
    next = shown ? { ...rest, detail: shown } : rest;
  }
  status = next;
  statusListener(next);
}

/**
 * The window left the app's page for the instance: nothing left to show. The
 * status stays `opening` until then, or the page would fall back on the
 * choice of a server for the time the instance takes to load (MIN-1297).
 */
export function localRuntimeOpened(): void {
  if (status?.phase === "opening") setStatus(null);
}

/** The instance answered its health check, then its page did not load. */
export function localRuntimeOpenFailed(): void {
  if (status?.phase === "opening") setStatus({ phase: "failed", detail: installMessage("healthTimeout"), fix: "retry" });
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
async function requireDocker(signal: AbortSignal, onWaiting?: () => void): Promise<void> {
  const remaining = await ensureDockerRunning(signal, onWaiting);
  signal.throwIfAborted();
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
  // A command's lines go to the log; the page shows the step.
  const report = (line: string) => log(state, line);
  const step = (name: UpdateStep) => {
    signal.throwIfAborted();
    log(state, `update to ${SERVER_RELEASE}: ${name}`);
    setStatus({ phase: "updating", step: name, release: SERVER_RELEASE });
  };
  log(state, `update from ${state.release ?? "unknown"} (${state.image ?? "no image"}) to ${SERVER_RELEASE} (${SERVER_IMAGE})`);

  step("backup");
  // A hot backup needs the database: its stack starts as it is, migrations
  // untouched. No backup, no update: the data is never changed without one.
  await backend.startDatabase(state, signal, report);
  const archive = await backend.dump(state, signal, report);
  log(state, `backup before the update: ${archive}`);

  step("pull");
  await backend.install(state, signal, report);

  step("migrate");
  await backend.migrate(state, signal, report);

  try {
    step("start");
    await backend.start(state, signal, report, { image: SERVER_IMAGE });
    step("check");
    await waitForHealth(state, signal);
  } catch (error) {
    // A cancel (quit, restart, another server) is not a failed update: the
    // stop that follows takes the instance down, and the next start resumes.
    if (signal.aborted) throw error;
    if (state.image && state.image !== SERVER_IMAGE) {
      log(state, `the new server did not start or answer; starting ${state.image} again.`);
      await backend.start(state, signal, report, { image: state.image }).catch(() => undefined);
      throw new BackendFailure(installMessage("updateRolledBack", { release: SERVER_RELEASE }), error instanceof BackendFailure ? error.output : "");
    }
    throw error;
  }
  const next: LocalInstanceState = {
    ...state,
    previousImage: state.image,
    image: SERVER_IMAGE,
    release: SERVER_RELEASE,
    skippedRelease: undefined,
  };
  writeInstance(next);
  return next;
}

/** "Later" holds until the app quits: a restart meanwhile does not ask again. */
let updatePostponed = false;
/** Takes the answer to the question the window shows, while there is one. */
let answerQuestion: ((answer: UpdateAnswer) => void) | null = null;

export function answerLocalUpdate(answer: UpdateAnswer): void {
  answerQuestion?.(answer);
}

/** Asks in the window, and waits: nothing of the instance has started yet. */
function askForUpdate(installedRelease: string, signal: AbortSignal): Promise<UpdateAnswer> {
  return new Promise((resolve, reject) => {
    const cancel = () => {
      answerQuestion = null;
      reject(signal.reason);
    };
    signal.addEventListener("abort", cancel, { once: true });
    answerQuestion = (answer) => {
      answerQuestion = null;
      signal.removeEventListener("abort", cancel);
      resolve(answer);
    };
    setStatus({ phase: "confirm-update", release: SERVER_RELEASE, installedRelease });
  });
}

/**
 * Whether this start updates the instance (MIN-1368). The person decides,
 * unless they already asked for the update or put this release off.
 */
async function shouldUpdate(state: LocalInstanceState, signal: AbortSignal, requested: boolean): Promise<boolean> {
  if (!needsUpdate(state, SERVER_RELEASE, SERVER_IMAGE)) return false;
  if (requested || !canStayOnRelease(state)) return true;
  if (updatePostponed || state.skippedRelease === SERVER_RELEASE) return false;
  const answer = await askForUpdate(state.release, signal);
  log(state, `update to ${SERVER_RELEASE}: answered ${answer}`);
  setStatus({ phase: "starting" });
  if (answer === "later") updatePostponed = true;
  if (answer === "skip") writeInstance({ ...state, skippedRelease: SERVER_RELEASE });
  return answer === "update";
}

/** The release waiting for the running instance, when its update was put off. */
export function pendingLocalUpdate(): string | null {
  const state = runningInstance();
  return state && needsUpdate(state, SERVER_RELEASE, SERVER_IMAGE) ? SERVER_RELEASE : null;
}

async function startInstance(id: string, signal: AbortSignal, updateRequested: boolean): Promise<void> {
  const state = readInstance(id);
  if (!state) throw new BackendFailure(installMessage("localStartFailed"));
  const root = instanceDir(id);
  setStatus({ phase: "starting" });
  log(state, "start");
  const update = await shouldUpdate(state, signal, updateRequested);
  await requireDocker(signal, () => {
    if (!signal.aborted) setStatus({ phase: "starting", detail: installMessage("dockerWaiting") });
  });
  markManaged(root);
  prepareLocalOwnerAdmin(root);
  await prepareLocalStackSecrets(root);
  const secret = await prepareLocalEncryption(root);

  let current = state;
  if (update) {
    current = await updateInstance(state, signal);
  } else if (needsUpdate(state, SERVER_RELEASE, SERVER_IMAGE) && canStayOnRelease(state)) {
    log(state, `staying on ${state.release}; ${SERVER_RELEASE} is available`);
    await backend.startInstalled(state, signal, (line) => log(state, line));
    await waitForHealth(state, signal);
  } else {
    await backend.start(state, signal, (line) => log(state, line), { image: state.image ?? SERVER_IMAGE });
    await waitForHealth(state, signal);
    if (!canStayOnRelease(state)) {
      current = { ...state, release: SERVER_RELEASE, image: SERVER_IMAGE };
      writeInstance(current);
    }
  }
  signal.throwIfAborted();
  log(current, `running ${current.release} (${current.image})`);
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
    const healthy = await isHealthy(controller.signal);
    // A stop meanwhile makes the check fail: that is not a server in trouble.
    if (controller.signal.aborted) return;
    if (healthy) {
      failures = 0;
      attempts = 0;
    } else if (++failures >= 2 && attempts < MAX_AUTOMATIC_RESTARTS && !starting && !stopping) {
      const state = readInstance(id);
      if (state) {
        log(state, `no answer for ${failures} checks: restart ${attempts + 1}`);
        await new Promise((resolve) => setTimeout(resolve, restartDelayMs(attempts)));
        attempts += 1;
        if (!controller.signal.aborted) {
          const report = (line: string) => log(state, line);
          // A restart is never an update: the instance comes back as it was.
          const restarted = needsUpdate(state, SERVER_RELEASE, SERVER_IMAGE) && canStayOnRelease(state)
            ? backend.startInstalled(state, controller.signal, report)
            : backend.start(state, controller.signal, report);
          await restarted.catch((error) => {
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

function startManaged(root: string, options: { update?: boolean } = {}): Promise<void> {
  const id = instanceIdOf(root);
  if (!id) throw new Error("Not an instance folder.");
  const previous = starting;
  // A start already canceled is not one to share: the new one waits for its
  // end, then starts the instance for good.
  if (previous && !previous.controller.signal.aborted) {
    return previous.id === id ? previous.promise : Promise.reject(new BackendFailure(installMessage("installBusy")));
  }
  const controller = new AbortController();
  const { signal } = controller;
  setStatus({ phase: running?.id === id && !stopping ? "opening" : "starting" });
  const attempt = {
    id,
    controller,
    promise: (async () => {
      // A stop still running (a restart, a reinstall) finishes first.
      await stopping;
      await previous?.promise.catch(() => undefined);
      try {
        signal.throwIfAborted();
        // Running already (the self-hosting page opened from the instance
        // itself): only the window has to go back to it.
        if (!(running?.id === id && (await isHealthy(signal)))) await startInstance(id, signal, options.update === true);
        signal.throwIfAborted();
        setStatus({ phase: "opening" });
      } catch (error) {
        // Leaving for another server, quitting or canceling is not a failure:
        // recorded as one, it was shown the next time the page opened.
        if (signal.aborted) {
          const canceled = readInstance(id);
          if (canceled) log(canceled, "start canceled");
          throw error;
        }
        const failure = error instanceof BackendFailure ? error : null;
        setStatus({
          phase: "failed",
          step: status?.step,
          detail: failure?.detail ?? installMessage("localStartFailed"),
          fix: (error as { fix?: LocalRuntimeStatus["fix"] }).fix ?? (failure ? "retry" : undefined),
        });
        const state = readInstance(id);
        if (state) log(state, `start failed: ${error instanceof Error ? error.message : error}\n${failure?.output ?? ""}`);
        throw error;
      }
      running?.controller.abort();
      if (watcher) clearTimeout(watcher);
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
  const id = running?.id ?? starting?.id ?? null;
  // A start waiting for the stop already running is canceled too.
  const canceled = starting;
  canceled?.controller.abort();
  running?.controller.abort();
  running = null;
  if (watcher) clearTimeout(watcher);
  watcher = null;
  if (stopping) return stopping;
  if (!id) return Promise.resolve();
  const state = readInstance(id);
  if (!state) return Promise.resolve();
  log(state, "stop");
  stopping = (async () => {
    // The canceled start lets go of Docker first, or a container it is still
    // creating would outlive the stop. It gives up at its next check.
    if (canceled) await Promise.race([canceled.promise.catch(() => undefined), delay(CANCELED_START_WAIT_MS)]);
    await backend.stop(state);
  })().catch((error) => {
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
  setStatus({ phase: "starting" });
  await stopManaged();
  const controller = new AbortController();
  try {
    const restored = await backend.restore(state, archive, controller.signal, (line) => log(state, line), { passphrase });
    writeInstance({ ...restored, release: SERVER_RELEASE, image: SERVER_IMAGE, skippedRelease: undefined });
    log(restored, `restored ${path.basename(archive)}; the previous data stays in project ${state.projectId}.`);
  } catch (error) {
    // Back on the data the instance had.
    await startManaged(instanceDir(id)).catch(() => undefined);
    throw error;
  }
  await startManaged(instanceDir(id));
}

/**
 * Removes the instance. `keepData` leaves its Docker volumes, its folder and
 * its keys for a reinstall; otherwise everything minddy put on this computer
 * for it goes, the projects its restores replaced included. Docker comes
 * first: without it the data could not be deleted, and the keys that open it
 * must then stay (MIN-1297).
 */
export async function uninstallLocalInstance(options: { keepData: boolean }): Promise<void> {
  const id = running?.id ?? DEFAULT_INSTANCE_ID;
  const state = readInstance(id);
  if (state) {
    log(state, `uninstall${options.keepData ? ", the data kept" : ""}`);
    try {
      await requireDocker(new AbortController().signal);
      await stopLocalRuntime();
      // `minddy` is also the project of a person developing minddy: deleted
      // only when it is this instance's own.
      const projects = rememberedProjects().filter((project) => project !== LEGACY_PROJECT_ID || project === state.projectId);
      await backend.uninstall(state, { ...options, otherProjects: projects });
      if (!options.keepData) {
        for (const project of new Set([state.projectId, ...projects])) forgetKeys(project);
        forgetLocalAccount();
        removeInstanceFolder(state.id);
      }
    } catch (error) {
      log(state, `uninstall failed: ${error instanceof Error ? error.message : error}\n${error instanceof BackendFailure ? error.output : ""}`);
      throw error;
    }
  }
  rmSync(runtimeFile(), { force: true });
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
 * background (MIN-1141). `update` is a person's request to update it now.
 */
export async function startLocalRuntime(root: string, options: { update?: boolean } = {}): Promise<void> {
  if (isInstanceRoot(root)) return startManaged(root, options);
  const validatedRoot = validateLocalRuntimeRoot(root);
  setStatus({ phase: "starting" });
  const mine = status;
  try {
    prepareLocalOwnerAdmin(validatedRoot);
    await prepareLocalStackSecrets(validatedRoot);
    const secret = await prepareLocalEncryption(validatedRoot);
    await folderLifecycle.start(root);
    if (secret) startEncryptionCatchUp(validatedRoot, secret);
  } catch (error) {
    // The caller explains this one in a dialog, over the choice of a server.
    if (status === mine) setStatus(null);
    throw error;
  }
  if (status === mine) setStatus({ phase: "opening" });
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

/** The same before quitting, the window saying what it waits for. */
export function stopLocalRuntimeForQuit(): Promise<void> {
  const stopped = stopLocalRuntime();
  setStatus({ phase: "stopping" });
  return stopped;
}

/** Whether quitting must wait for the instance to stop. */
export function localRuntimeNeedsStop(): boolean {
  return running !== null || starting !== null || stopping !== null;
}
