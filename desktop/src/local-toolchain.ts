import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { app } from "electron";

import {
  lastOutputLine,
  installMessage,
  type InstallMessage,
  type InstallMessageCode,
  type LocalInstallProgress,
  type LocalInstallStep,
  type LocalInstallTransfer,
} from "@/lib/desktop/local-installer";
import { posixQuote } from "@/lib/desktop/local-runtime-platform";
import {
  DOCKER_START_TIMEOUT_MS,
  DOCKER_VERSION_PROBE,
  describeDockerProbe,
  dockerAction,
  dockerDesktopAppPath,
  dockerDesktopProcessProbe,
  dockerDesktopRunning,
  dockerSettingsFile,
  dockerStartCommands,
  evaluateDocker,
  withQuietDockerSettings,
  type DockerState,
  type DockerStatus,
} from "@/lib/desktop/local-docker";
import {
  DOCKER_CODE_REQUIREMENT,
  DOCKER_LINUX_SCRIPT_URL,
  MANAGED_SUPABASE_CLI_VERSION,
  WINDOWS_INSTALLER_STARTED,
  administratorScript,
  authorizedCommand,
  dockerDesktopUrl,
  linuxDockerRoute,
  linuxPrivilegedScript,
  promptDeclined,
  signedByDocker,
  supabaseCliAsset,
  toolchainArch,
  toolchainPathEntries,
  windowsInstallerScript,
  windowsInstallerSucceeded,
  type ToolchainAction,
} from "@/lib/desktop/local-toolchain";
import { setCodeEngineHost } from "@/lib/code-agent/engine/host";
import { runTool, toolCommand, toolEnvironment, type RunResult } from "@/lib/code-agent/engine/tools";

/** The app-owned folder of managed tools (see `lib/desktop/local-toolchain.ts`). */
function toolchainRoot(): string {
  return path.join(app.getPath("userData"), "toolchain");
}

/** The managed and Docker Desktop folders that exist, to put first on PATH. */
export function toolchainPathPrefix(): string[] {
  return toolchainPathEntries(process.platform, toolchainRoot(), os.homedir()).filter((entry) => existsSync(entry));
}

/**
 * The code agent engine starts tools with the managed folders first on PATH
 * (MIN-1212): the engine's helpers, shared with the runner, are the ones the
 * installer uses too.
 */
export { runTool, toolCommand, toolEnvironment, type RunResult };
setCodeEngineHost({ version: () => app.getVersion(), extraToolPaths: toolchainPathPrefix, dataFolder: () => app.getPath("userData") });

/** A failure the page can show: a catalog code, or the command's own line. */
export class InstallFailure extends Error {
  constructor(readonly detail: InstallMessage) {
    super("code" in detail ? detail.code : detail.text);
  }
}

const fail = (code: InstallMessageCode, values?: Record<string, string>) => new InstallFailure(installMessage(code, values));

async function download(
  url: string,
  file: string,
  signal: AbortSignal,
  onProgress: (transfer: LocalInstallTransfer) => void,
): Promise<string> {
  const response = await fetch(url, {
    signal,
    headers: { "User-Agent": `minddy-desktop/${app.getVersion()}` },
  });
  if (!response.ok || !response.body) throw new InstallFailure({ text: `${new URL(url).host}: HTTP ${response.status}` });
  const total = Number(response.headers.get("content-length")) || undefined;
  const hash = createHash("sha256");
  let received = 0;
  let last = 0;
  const meter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      received += chunk.length;
      if (Date.now() - last >= 250) {
        last = Date.now();
        onProgress({ unit: "bytes", received, total });
      }
      done(null, chunk);
    },
  });
  await pipeline(
    Readable.fromWeb(response.body as import("node:stream/web").ReadableStream<Uint8Array>),
    meter,
    createWriteStream(file),
    { signal },
  );
  return hash.digest("hex");
}

async function fetchText(url: string, signal: AbortSignal, accept?: string): Promise<string> {
  const response = await fetch(url, {
    signal,
    headers: { "User-Agent": `minddy-desktop/${app.getVersion()}`, ...(accept ? { Accept: accept } : {}) },
  });
  if (!response.ok) throw new InstallFailure({ text: `${new URL(url).host}: HTTP ${response.status}` });
  return response.text();
}

interface Context {
  signal: AbortSignal;
  temp: string;
  /** Why the system asks for the password, in the app's language. */
  passwordPrompt?: string;
  /** Ends the running step and begins the next one. */
  begin: (step: LocalInstallStep) => void;
  /** Live detail for the running step; undefined clears it. */
  detail: (message: InstallMessage | undefined) => void;
  transfer: (transfer: LocalInstallTransfer) => void;
}

async function must(result: Promise<RunResult>, fallback: InstallMessageCode): Promise<RunResult> {
  const settled = await result;
  if (!settled.ok) {
    const line = lastOutputLine(settled.output);
    throw line ? new InstallFailure({ text: line }) : fail(fallback);
  }
  return settled;
}

/**
 * Runs a command the system asks the person about first, and says so for as
 * long as its window is open. The command creates `marker` once it is allowed
 * to run (or prints it, on Windows), so the page stops asking for an answer
 * already given. A refusal is not a failure: it has its own message.
 */
async function withSystemPrompt(
  ctx: Context,
  message: InstallMessageCode,
  run: (marker: string) => Promise<RunResult>,
  fallback: InstallMessageCode,
  succeeded: (result: RunResult) => boolean = (result) => result.ok,
): Promise<void> {
  const marker = path.join(ctx.temp, `authorized-${randomUUID()}`);
  ctx.detail(installMessage(message));
  const watch = setInterval(() => {
    if (!existsSync(marker)) return;
    clearInterval(watch);
    ctx.detail(undefined);
  }, 500);
  try {
    const result = await run(marker);
    if (succeeded(result)) return;
    if (promptDeclined(process.platform, result)) throw fail("authorizationDeclined");
    noteDocker(`${message}: ended with code ${result.code ?? "?"}; output: ${lastOutputLine(result.output) ?? "none"}`);
    throw fail(fallback);
  } finally {
    clearInterval(watch);
  }
}

const administrator = (ctx: Context, command: string, fallback: InstallMessageCode) =>
  withSystemPrompt(
    ctx,
    "systemPasswordPrompt",
    (marker) =>
      runTool(["osascript", "-e", administratorScript(authorizedCommand(marker, command), ctx.passwordPrompt)], { signal: ctx.signal }),
    fallback,
  );

async function downloadVerified(ctx: Context, url: string, file: string, sha256?: string): Promise<void> {
  const digest = await download(url, file, ctx.signal, ctx.transfer);
  if (sha256 && digest !== sha256) throw fail("verifyFailed");
}

/** Extracts an archive with the system `tar` (bsdtar reads zip on Windows). */
async function extractInto(ctx: Context, archive: string, target: string): Promise<string> {
  const staging = mkdtempSync(path.join(ctx.temp, "extract-"));
  const flags = archive.endsWith(".zip") || process.platform === "win32" ? "-xf" : "-xzf";
  await must(runTool(["tar", flags, archive, "-C", staging], { signal: ctx.signal }), "verifyFailed");
  rmSync(target, { recursive: true, force: true });
  mkdirSync(path.dirname(target), { recursive: true });
  const entries = readdirSync(staging);
  // Node.js archives hold one top folder; MinGit's zip holds the tree itself.
  renameSync(entries.length === 1 ? path.join(staging, entries[0]) : staging, target);
  return target;
}

/** The pinned Supabase CLI, from its GitHub release, checked against the digest the app carries. */
async function installSupabaseCli(ctx: Context): Promise<void> {
  const asset = supabaseCliAsset(process.platform, process.arch);
  if (!asset) throw fail("verifyFailed");
  ctx.begin("cli-download");
  const file = path.join(ctx.temp, "supabase.tar.gz");
  await downloadVerified(ctx, asset.url, file, asset.sha256);
  const target = path.join(toolchainRoot(), "supabase", MANAGED_SUPABASE_CLI_VERSION);
  await extractInto(ctx, file, target);
  if (!existsSync(path.join(target, asset.executable))) throw fail("verifyFailed");
  // Earlier versions, and the npm-installed CLI of the releases before MIN-1147.
  for (const entry of readdirSync(path.join(toolchainRoot(), "supabase"))) {
    if (entry !== MANAGED_SUPABASE_CLI_VERSION) rmSync(path.join(toolchainRoot(), "supabase", entry), { recursive: true, force: true });
  }
  for (const legacy of ["node", "pnpm", "git"]) rmSync(path.join(toolchainRoot(), legacy), { recursive: true, force: true });
}

async function waitFor(ctx: Context, check: () => Promise<boolean>, timeoutMs: number, message: InstallMessageCode): Promise<boolean> {
  ctx.detail(installMessage(message));
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (ctx.signal.aborted) return false;
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 3_000));
  }
  return false;
}

async function dockerResponds(): Promise<RunResult> {
  return runTool(DOCKER_VERSION_PROBE, { timeoutMs: 15_000 });
}

let dockerLog: (line: string) => void = () => {};
let lastDockerLine = "";

/** Where the app writes why it decided what it did about Docker (the instance's `runtime.log`). */
export function logDockerTo(sink: (line: string) => void): void {
  dockerLog = sink;
}

/** One line per change: a wait that probes every few seconds logs once. */
function noteDocker(line: string): void {
  if (line === lastDockerLine) return;
  lastDockerLine = line;
  dockerLog(line);
}

/** Whether Docker Desktop is installed on this computer, whether or not it answers. */
function dockerDesktopInstalled(): boolean {
  const app = dockerDesktopAppPath(process.platform);
  return app !== null && existsSync(app);
}

/** The version of the installed Docker Desktop app, for the log (macOS only). */
async function dockerDesktopVersion(): Promise<string | undefined> {
  if (process.platform !== "darwin" || !dockerDesktopInstalled()) return undefined;
  const plist = path.join(dockerDesktopAppPath("darwin")!, "Contents", "Info.plist");
  const result = await runTool(["plutil", "-extract", "CFBundleShortVersionString", "raw", "-o", "-", plist], { timeoutMs: 5_000 });
  return result.ok ? result.stdout.trim() || undefined : undefined;
}

/** Whether Docker Desktop's own process runs, its engine started or not. */
async function dockerDesktopProcessRunning(): Promise<boolean> {
  if (process.platform === "linux" && !dockerDesktopInstalled()) return false;
  return dockerDesktopRunning(process.platform, await runTool(dockerDesktopProcessProbe(process.platform), { timeoutMs: 10_000 }));
}

/** Reads one probe of Docker, knowing whether Docker Desktop is installed. */
function readDocker(probe: RunResult): DockerStatus {
  return evaluateDocker({ ...probe, installed: dockerDesktopInstalled() });
}

/**
 * Docker as it is now: missing, stopped, slow to answer, refused, too old or
 * ready. The probe and the conclusion go to the log.
 */
export async function dockerStatus(): Promise<DockerStatus> {
  const probe = await dockerResponds();
  const installed = dockerDesktopInstalled();
  const status = evaluateDocker({ ...probe, installed });
  noteDocker(describeDockerProbe({ ...probe, installed }, status, await dockerDesktopVersion()));
  return status;
}

async function waitForDocker(ctx: Context): Promise<void> {
  let denied = false;
  let gone = false;
  let last: DockerStatus | null = null;
  // Docker Desktop may take a while to show its process after an installation,
  // never minutes: a wait that saw none by then has nothing to wait for.
  let seen = process.platform === "linux";
  const deadline = Date.now() + DOCKER_START_TIMEOUT_MS;
  const ready = await waitFor(
    ctx,
    async () => {
      last = readDocker(await dockerResponds());
      // On Linux a refused socket will not change before a new sign-in:
      // say so now rather than after twenty minutes.
      denied = last.state === "permission";
      if (last.state === "ready" || last.state === "outdated" || denied) return true;
      seen ||= await dockerDesktopProcessRunning();
      gone = !seen && Date.now() > deadline;
      return gone;
    },
    20 * 60_000,
    "dockerWaiting",
  );
  noteDocker(`docker wait: ${gone ? "Docker Desktop never started" : ready ? (last as DockerStatus | null)?.state : "gave up"}`);
  if (denied) throw fail("linuxSessionRestart");
  if (ready && !gone) return;
  throw fail("dockerTimeout");
}

/**
 * Before Docker Desktop starts: its dashboard and welcome survey turned off
 * where the person never chose (`DOCKER_QUIET_SETTINGS`). Best effort: a
 * file the app cannot read or write leaves Docker as it was.
 */
function quietDockerDesktop(): void {
  const file = dockerSettingsFile(process.platform, os.homedir(), process.env.APPDATA);
  if (!file) return;
  try {
    const current = existsSync(file) ? readFileSync(file, "utf8") : null;
    const next = withQuietDockerSettings(current);
    if (next === null) return;
    mkdirSync(path.dirname(file), { recursive: true });
    const temp = `${file}.minddy-${process.pid}`;
    writeFileSync(temp, next, { mode: current === null ? 0o644 : statSync(file).mode & 0o777 });
    renameSync(temp, file);
    noteDocker(`docker settings: dashboard at startup turned off in ${file}`);
  } catch (error) {
    noteDocker(`docker settings: left as they were (${error instanceof Error ? error.message : String(error)})`);
  }
}

/**
 * Starts Docker without showing its window: `docker desktop start` where
 * Docker Desktop has it, else the app opened hidden; on Linux the service,
 * through the system's consent when it needs one. A Docker Desktop that runs
 * already is only asked to start its engine, never opened again; an engine
 * that is slow to answer is left to finish. Returns whether Docker may now
 * come up, so a computer where nothing could start it fails at once.
 */
async function startDockerInBackground(signal: AbortSignal | undefined, state: DockerState): Promise<boolean> {
  let launched = false;
  const running = process.platform === "linux" ? false : await dockerDesktopProcessRunning();
  if (state === "unresponsive" && (running || process.platform === "linux")) {
    noteDocker("docker start: already starting, waiting for it");
    return true;
  }
  if (!running) quietDockerDesktop();
  for (const argv of dockerStartCommands(process.platform, { running })) {
    if (signal?.aborted) return false;
    const app = argv[0] === dockerDesktopAppPath(process.platform);
    const result = app ? await launch(argv) : await runTool(argv, { timeoutMs: 60_000, signal });
    launched ||= result.ok && (app || argv[0] === "open");
    // `docker desktop start --detach` exits 0 even when it could not reach a
    // Docker Desktop that is not running (MIN-1161): a start counts only once
    // Docker Desktop's process is there.
    const started = result.ok && (running || process.platform === "linux" || (await dockerDesktopAppears(signal)));
    noteDocker(
      `docker start: ${argv.slice(0, 3).join(" ")} -> ${result.ok ? (started ? "ok" : "exit 0, Docker Desktop did not start") : (result.failure ?? `exit ${result.code ?? "?"}`)}`,
    );
    if (started) return true;
  }
  // A Docker Desktop that runs may still bring its engine up on its own, and
  // one just opened may take longer than that to show its process.
  return running || launched;
}

/**
 * Starts a program that keeps running and lets go of it. `runTool` waits for
 * the end and stops what runs past its deadline: given Docker Desktop itself,
 * it closed the Docker it had just opened (MIN-1297).
 */
function launch(argv: readonly string[]): Promise<Pick<RunResult, "ok" | "failure" | "code">> {
  return new Promise((resolve) => {
    const child = spawn(argv[0], argv.slice(1), { detached: true, stdio: "ignore", windowsHide: true });
    child.once("error", (error: NodeJS.ErrnoException) => resolve({ ok: false, ...(error.code === "ENOENT" ? { failure: "not-found" as const } : {}) }));
    child.once("spawn", () => {
      child.unref();
      resolve({ ok: true, code: 0 });
    });
  });
}

/** Whether Docker Desktop's process shows up within a few seconds of a start. */
async function dockerDesktopAppears(signal: AbortSignal | undefined): Promise<boolean> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline && !signal?.aborted) {
    if (await dockerDesktopProcessRunning()) return true;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  return false;
}

/** Where the disk image is mounted, inside the attempt's temporary folder. */
const MAC_MOUNT = "docker-volume";

/**
 * Unmounts Docker's disk image, forcing it when macOS still reads it: right
 * after an installation, Spotlight or the system's checks often do. One that
 * stays mounted is noted, never thrown: Docker is installed by then
 * (MIN-1297), and `removeLeftovers` tries again at the next installation.
 */
async function detachDiskImage(mount: string): Promise<void> {
  const mounted = () => existsSync(path.join(mount, "Docker.app"));
  let output = "";
  for (const force of [false, false, true]) {
    const result = await runTool(["hdiutil", "detach", mount, "-quiet", ...(force ? ["-force"] : [])], { timeoutMs: 60_000 });
    if (result.ok || !mounted()) return;
    output = result.output.trim();
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  }
  noteDocker(`docker install: the disk image is still mounted${output ? ` (${output})` : ""}`);
}

/** Deletes a temporary folder; one that cannot go is noted, never a failure of what ran in it. */
function removeTemporary(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (error) {
    noteDocker(`installation: ${path.basename(dir)} could not be deleted (${error instanceof Error ? error.message : String(error)})`);
  }
}

const TEMPORARY_PREFIX = ".tmp-";

/** What earlier attempts could not clean: a mounted disk image, downloaded installers. */
async function removeLeftovers(): Promise<void> {
  for (const entry of readdirSync(toolchainRoot())) {
    if (!entry.startsWith(TEMPORARY_PREFIX)) continue;
    const dir = path.join(toolchainRoot(), entry);
    if (existsSync(path.join(dir, MAC_MOUNT, "Docker.app"))) await detachDiskImage(path.join(dir, MAC_MOUNT));
    removeTemporary(dir);
  }
}

/**
 * Docker Desktop for macOS, from its signed disk image. A first install runs
 * Docker's own command-line installer, which accepts the license up front, so
 * Docker never shows its license or welcome window; it needs an administrator,
 * asked by macOS in its own dialog. An update copies the new app over the old
 * one, whose license is already accepted.
 */
async function installMacDocker(ctx: Context, upgrade: boolean): Promise<void> {
  ctx.begin("docker-download");
  const url = dockerDesktopUrl("darwin", toolchainArch(process.arch))!;
  const dmg = path.join(ctx.temp, "Docker.dmg");
  await downloadVerified(ctx, url, dmg);
  ctx.begin("docker-verify");
  const mount = path.join(ctx.temp, MAC_MOUNT);
  mkdirSync(mount);
  await must(runTool(["hdiutil", "attach", "-nobrowse", "-readonly", "-mountpoint", mount, dmg], { signal: ctx.signal }), "verifyFailed");
  try {
    const bundle = path.join(mount, "Docker.app");
    await must(runTool(["codesign", "--verify", "--deep", "--strict", `-R=${DOCKER_CODE_REQUIREMENT}`, bundle]), "verifyFailed");
    const identity = await runTool(["codesign", "-dv", "--verbose=2", bundle]);
    if (!signedByDocker(identity.output)) throw fail("verifyFailed");
    ctx.begin("docker-install");
    if (upgrade) {
      const copied = await runTool(["ditto", bundle, "/Applications/Docker.app"], { signal: ctx.signal });
      if (!copied.ok) {
        // A standard account cannot write /Applications: macOS asks for an
        // administrator, in its own dialog.
        await administrator(ctx, `ditto ${posixQuote(bundle)} '/Applications/Docker.app'`, "dockerInstallFailed");
      }
    } else {
      const installer = path.join(bundle, "Contents", "MacOS", "install");
      await administrator(
        ctx,
        `${posixQuote(installer)} --accept-license --user=${posixQuote(os.userInfo().username)}`,
        "dockerInstallFailed",
      );
    }
    noteDocker(`docker ${upgrade ? "update" : "install"}: Docker Desktop ${(await dockerDesktopVersion()) ?? "?"} in place`);
  } finally {
    await detachDiskImage(mount);
  }
  if (!dockerDesktopInstalled()) throw fail("dockerInstallFailed");
  await startAndWait(ctx);
}

async function installWindowsDocker(ctx: Context): Promise<void> {
  ctx.begin("docker-download");
  const url = dockerDesktopUrl("win32", toolchainArch(process.arch))!;
  const installer = path.join(ctx.temp, "Docker Desktop Installer.exe");
  await downloadVerified(ctx, url, installer);
  ctx.begin("docker-verify");
  const literal = installer.replaceAll("'", "''");
  await must(
    runTool([
      "powershell",
      "-NoProfile",
      "-Command",
      `$s = Get-AuthenticodeSignature -LiteralPath '${literal}'; if ($s.Status -eq 'Valid' -and $s.SignerCertificate.Subject -match '(^|, )CN=Docker Inc(,|$)') { exit 0 } else { exit 1 }`,
    ]),
    "verifyFailed",
  );
  ctx.begin("docker-install");
  // The installer needs elevation, which Start-Process asks through UAC.
  // `--quiet --accept-license` installs or updates without Docker's own
  // windows: no options, no license to accept at the first start.
  await withSystemPrompt(
    ctx,
    "dockerInstallerOpen",
    async (marker) => {
      const result = await runTool(["powershell", "-NoProfile", "-Command", windowsInstallerScript(installer)], {
        signal: ctx.signal,
        onOutput: (line) => {
          if (line === WINDOWS_INSTALLER_STARTED) writeFileSync(marker, "");
        },
      });
      noteDocker(`docker install: Docker Desktop installer ended with code ${result.code ?? "?"}`);
      return result;
    },
    "dockerInstallFailed",
    (result) => windowsInstallerSucceeded(result.code),
  );
  await startAndWait(ctx);
}

/**
 * Docker started in the background and waited for, unless it already answers.
 * Nothing on the computer able to start it fails at once rather than after
 * the whole wait.
 */
async function startAndWait(ctx: Context): Promise<void> {
  ctx.begin("docker-start");
  const status = await dockerStatus();
  if (status.state === "ready" || status.state === "outdated") return;
  if (!(await startDockerInBackground(ctx.signal, status.state))) throw fail("dockerTimeout");
  await waitForDocker(ctx);
}

/** Linux: Docker Engine, its service and this account's access, in one `pkexec` prompt. */
async function linuxPrivileged(ctx: Context, installDocker: boolean): Promise<void> {
  let dockerScript = "";
  if (installDocker) {
    ctx.begin("docker-download");
    dockerScript = path.join(ctx.temp, "get-docker.sh");
    writeFileSync(dockerScript, await fetchText(DOCKER_LINUX_SCRIPT_URL, ctx.signal), { mode: 0o700 });
    ctx.begin("docker-install");
  }
  const script = path.join(ctx.temp, "minddy-system-tools.sh");
  await withSystemPrompt(
    ctx,
    "systemPasswordPrompt",
    (marker) => {
      const body = linuxPrivilegedScript({ docker: installDocker, user: os.userInfo().username, dockerScript });
      writeFileSync(script, `: > ${posixQuote(marker)}\n${body}`, { mode: 0o700 });
      return runTool(["pkexec", "sh", script], { signal: ctx.signal });
    },
    "linuxManual",
  );
}

/**
 * Docker Desktop's installer, which also upgrades an older Docker Desktop in
 * place. The page said beforehand that an update restarts Docker.
 */
async function installDockerDesktop(ctx: Context, upgrade: boolean): Promise<void> {
  if (process.platform === "darwin") {
    if (upgrade) {
      // Replacing a running Docker.app would leave it half old, half new.
      await runTool(["docker", "desktop", "stop"], { timeoutMs: 120_000 });
      await runTool(["osascript", "-e", 'quit app "Docker"'], { timeoutMs: 60_000 });
    }
    return installMacDocker(ctx, upgrade);
  }
  return installWindowsDocker(ctx);
}

async function installAction(action: ToolchainAction, ctx: Context): Promise<void> {
  if (action === "supabase") return installSupabaseCli(ctx);
  if (process.platform === "linux") {
    const route = linuxDockerRoute(action, { state: (await dockerStatus()).state, dockerDesktop: dockerDesktopInstalled() });
    if (route === "wait") {
      ctx.begin("docker-start");
      return waitForDocker(ctx);
    }
    if (route === "start") {
      noteDocker("docker start: Docker Desktop for Linux, started without the system prompt");
      return startAndWait(ctx);
    }
    // Installing, upgrading, starting and granting Docker Engine are one prompt.
    if (action === "docker-start" || action === "docker-grant") ctx.begin(action);
    await linuxPrivileged(ctx, action === "docker" || action === "docker-upgrade");
    if (action !== "docker-start") ctx.begin("docker-start");
    return waitForDocker(ctx);
  }
  switch (action) {
    case "docker":
      // Docker Desktop that is there is started, never installed again.
      if (dockerDesktopInstalled()) {
        noteDocker("docker install: Docker Desktop is installed, starting it instead");
        return startAndWait(ctx);
      }
      return installDockerDesktop(ctx, false);
    case "docker-upgrade":
      return installDockerDesktop(ctx, true);
    case "docker-start":
    case "docker-grant":
      return startAndWait(ctx);
  }
}

/**
 * Installs the planned tools in order, reporting every step of each. Throws
 * the message to show on the step that failed, the last one reported.
 */
export async function installToolchain(
  plan: readonly ToolchainAction[],
  signal: AbortSignal,
  report: (progress: LocalInstallProgress) => void,
  options: { passwordPrompt?: string } = {},
): Promise<void> {
  if (plan.length === 0) return;
  mkdirSync(toolchainRoot(), { recursive: true });
  await removeLeftovers();
  // On the same volume as the toolchain: the extracted folders are moved in
  // with a rename, which fails across volumes (a tmpfs `/tmp` on Linux).
  const temp = mkdtempSync(path.join(toolchainRoot(), TEMPORARY_PREFIX));
  try {
    for (const action of plan) {
      let step: LocalInstallStep | null = null;
      const running = (extra: Pick<LocalInstallProgress, "detail" | "transfer">) => {
        if (step) report({ step, state: "running", ...extra });
      };
      const ctx: Context = {
        signal,
        temp,
        passwordPrompt: options.passwordPrompt,
        begin: (next) => {
          if (step === next) return;
          if (step) report({ step, state: "done" });
          step = next;
          report({ step: next, state: "running" });
        },
        detail: (detail) => running(detail ? { detail } : {}),
        transfer: (transfer) => running({ transfer }),
      };
      await installAction(action, ctx);
      if (signal.aborted) throw fail("installCanceled");
      if (step) report({ step, state: "done" });
    }
  } catch (error) {
    if (signal.aborted) throw fail("installCanceled");
    if (error instanceof InstallFailure) throw error;
    throw error instanceof Error ? new InstallFailure({ text: error.message }) : fail("localStartFailed");
  } finally {
    removeTemporary(temp);
  }
}

/**
 * Before the instance starts (MIN-1147): Docker running, started in the
 * background when it is not, without its window. Resolves with what is still
 * wrong, for the page to explain, or null when Docker answers. Installing or
 * upgrading Docker is the person's choice, through a button, never silent.
 */
export async function ensureDockerRunning(
  signal: AbortSignal,
  onWaiting: () => void = () => {},
): Promise<DockerStatus | null> {
  let status = await dockerStatus();
  if (dockerAction(status.state) === "start") {
    onWaiting();
    const starting = await startDockerInBackground(signal, status.state);
    const deadline = Date.now() + DOCKER_START_TIMEOUT_MS;
    while (starting && Date.now() < deadline && !signal.aborted) {
      status = await dockerStatus();
      if (status.state !== "stopped" && status.state !== "unresponsive") break;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
  return status.state === "ready" ? null : status;
}
