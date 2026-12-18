import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { StringDecoder } from "node:string_decoder";
import { app } from "electron";

import {
  findWindowsExecutable,
  installerCommand,
  lastOutputLine,
  installMessage,
  loginShellPathProbe,
  type InstallMessage,
  type InstallMessageCode,
  type ProbeOutput,
} from "@/lib/desktop/local-installer";
import { localRuntimeStopSpec, posixQuote } from "@/lib/desktop/local-runtime-platform";
import type { WindowsLaunchSpec } from "@/lib/desktop/windows-command";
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
  dockerDesktopUrl,
  downloadPercent,
  linuxDockerRoute,
  linuxPrivilegedScript,
  signedByDocker,
  supabaseCliAsset,
  toolchainArch,
  toolchainPathEntries,
  toolchainPathFallbacks,
  type ToolchainAction,
} from "@/lib/desktop/local-toolchain";

/** The app-owned folder of managed tools (see `lib/desktop/local-toolchain.ts`). */
function toolchainRoot(): string {
  return path.join(app.getPath("userData"), "toolchain");
}

/** The managed and Docker Desktop folders that exist, to put first on PATH. */
export function toolchainPathPrefix(): string[] {
  return toolchainPathEntries(process.platform, toolchainRoot(), os.homedir()).filter((entry) => existsSync(entry));
}

let loginPath: Promise<string | undefined> | null = null;

/** The login shell's PATH, asked once: a Dock-launched app does not inherit it. */
function resolveLoginPath(): Promise<string | undefined> {
  loginPath ??= new Promise((resolve) => {
    const probe = loginShellPathProbe(process.platform, process.env.SHELL);
    if (!probe) {
      resolve(process.env.PATH ?? process.env.Path);
      return;
    }
    let output = "";
    const child = spawn(probe.command, probe.args, {
      stdio: ["ignore", "pipe", "ignore"],
      signal: AbortSignal.timeout(10_000),
    });
    child.stdout.on("data", (chunk: Buffer) => { output += chunk.toString(); });
    child.once("error", () => resolve(process.env.PATH));
    child.once("close", (code) => resolve(code === 0 && output.trim() ? output.trim() : process.env.PATH));
  });
  return loginPath;
}

/** The environment of every installer command: managed tools first on PATH. */
export async function toolEnvironment(): Promise<NodeJS.ProcessEnv> {
  const base = await resolveLoginPath();
  const env: NodeJS.ProcessEnv = { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0", FORCE_COLOR: "0" };
  // A tool that starts another one (the Supabase CLI starting `docker`) would
  // otherwise look in its working folder before PATH.
  if (process.platform === "win32") env.NoDefaultCurrentDirectoryInExePath = "1";
  // Windows names it `Path`; a second `PATH` key would leave the child guessing.
  const key = Object.keys(env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  const known = new Set((base ?? "").split(path.delimiter));
  const fallbacks = toolchainPathFallbacks(process.platform).filter((entry) => !known.has(entry) && existsSync(entry));
  env[key] = [...toolchainPathPrefix(), base, ...fallbacks].filter(Boolean).join(path.delimiter);
  return env;
}

export interface RunResult extends ProbeOutput {
  output: string;
}

function isFile(candidate: string): boolean {
  try {
    return statSync(candidate).isFile();
  } catch {
    return false;
  }
}

/**
 * The program and arguments that start `argv` with `env`'s PATH. On Windows
 * an npm `.cmd` shim starts the script it names, since Node will not start a
 * batch file without a shell (`windowsLaunch`).
 */
export function toolCommand(argv: readonly string[], env: NodeJS.ProcessEnv): WindowsLaunchSpec {
  const value = (name: string) => env[Object.keys(env).find((key) => key.toUpperCase() === name) ?? name];
  const resolve = (name: string) => findWindowsExecutable(name, value("PATH"), isFile, value("PATHEXT"));
  return installerCommand(process.platform, argv, resolve, {
    isFile,
    readFile(file) {
      try {
        // A shim is a few hundred bytes; anything large is not one.
        return statSync(file).size <= 64_000 ? readFileSync(file, "utf8") : null;
      } catch {
        return null;
      }
    },
    findNode: () => resolve("node"),
    comspec: value("COMSPEC"),
  });
}

/** Runs one tool, without a shell, and collects its output tail. */
export async function runTool(
  argv: readonly string[],
  options: {
    cwd?: string;
    timeoutMs?: number;
    signal?: AbortSignal;
    onOutput?: (line: string) => void;
    /** Added to the tools' environment: a value that must stay off the command line. */
    env?: Record<string, string | undefined>;
  } = {},
): Promise<RunResult> {
  // A cancel that landed between two steps starts nothing.
  if (options.signal?.aborted) return { ok: false, stdout: "", output: "" };
  const env = { ...(await toolEnvironment()), ...options.env };
  const spec = toolCommand(argv, env);
  return new Promise((resolve) => {
    let stdout = "";
    let output = "";
    let settled = false;
    const finish = (ok: boolean, outcome: Pick<RunResult, "failure" | "code"> = {}) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      resolve({ ok, stdout, output, ...outcome });
    };
    const child = spawn(spec.command, spec.args, {
      cwd: options.cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      windowsVerbatimArguments: spec.windowsVerbatimArguments,
      // Its own process group on POSIX, so a cancel stops what it started too
      // (`supabase start`, `next build` under the launcher), not just itself.
      detached: process.platform !== "win32",
    });
    const kill = () => {
      const stop = child.pid ? localRuntimeStopSpec(process.platform, child.pid) : null;
      if (stop) {
        spawn(stop.command, stop.args, { stdio: "ignore", windowsHide: true }).on("error", () => child.kill());
        return;
      }
      try {
        if (child.pid) process.kill(-child.pid, "SIGTERM");
        else child.kill("SIGTERM");
      } catch {
        child.kill("SIGTERM");
      }
    };
    const abort = () => { kill(); finish(false); };
    const timer = options.timeoutMs
      ? setTimeout(() => { kill(); finish(false, { failure: "timeout" }); }, options.timeoutMs)
      : undefined;
    options.signal?.addEventListener("abort", abort, { once: true });
    // One decoder per stream: a character split between two chunks stays whole.
    const decoders = { stdout: new StringDecoder("utf8"), stderr: new StringDecoder("utf8") };
    const collect = (chunk: Buffer, isStdout: boolean) => {
      const text = decoders[isStdout ? "stdout" : "stderr"].write(chunk);
      if (isStdout) stdout += text;
      // Only the tail is ever shown; keep memory bounded on long builds.
      output = (output + text).slice(-8_000);
      const line = lastOutputLine(text);
      if (line) options.onOutput?.(line);
    };
    child.stdout.on("data", (chunk: Buffer) => collect(chunk, true));
    child.stderr.on("data", (chunk: Buffer) => collect(chunk, false));
    // The executable is not there: the only spawn error that says a tool is missing.
    child.once("error", (error: NodeJS.ErrnoException) => finish(false, error.code === "ENOENT" ? { failure: "not-found" } : {}));
    child.once("close", (code) => finish(code === 0, { code }));
  });
}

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
  onProgress: (percent: number) => void,
): Promise<string> {
  const response = await fetch(url, {
    signal,
    headers: { "User-Agent": `minddy-desktop/${app.getVersion()}` },
  });
  if (!response.ok || !response.body) throw new InstallFailure({ text: `${new URL(url).host}: HTTP ${response.status}` });
  const total = Number(response.headers.get("content-length")) || null;
  const hash = createHash("sha256");
  let received = 0;
  let last = -1;
  const meter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      received += chunk.length;
      const percent = downloadPercent(received, total);
      if (percent !== null && percent !== last) {
        last = percent;
        onProgress(percent);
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
  /** Live detail for the running step. */
  detail: (message: InstallMessage) => void;
}

async function must(result: Promise<RunResult>, fallback: InstallMessageCode): Promise<RunResult> {
  const settled = await result;
  if (!settled.ok) {
    const line = lastOutputLine(settled.output);
    throw line ? new InstallFailure({ text: line }) : fail(fallback);
  }
  return settled;
}

const outputLine = (ctx: Context) => (line: string) => ctx.detail({ text: line });

async function downloadVerified(ctx: Context, url: string, file: string, sha256?: string): Promise<void> {
  const digest = await download(url, file, ctx.signal, (percent) =>
    ctx.detail(installMessage("downloadProgress", { percent: String(percent) })),
  );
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
  let last: DockerStatus | null = null;
  const ready = await waitFor(
    ctx,
    async () => {
      last = readDocker(await dockerResponds());
      // On Linux a refused socket will not change before a new sign-in:
      // say so now rather than after twenty minutes.
      denied = last.state === "permission";
      return last.state === "ready" || last.state === "outdated" || denied;
    },
    20 * 60_000,
    "dockerWaiting",
  );
  noteDocker(`docker wait: ${ready ? (last as DockerStatus | null)?.state : "gave up"}`);
  if (denied) throw fail("linuxSessionRestart");
  if (ready) return;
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
  const running = process.platform === "linux" ? false : await dockerDesktopProcessRunning();
  if (state === "unresponsive" && (running || process.platform === "linux")) {
    noteDocker("docker start: already starting, waiting for it");
    return true;
  }
  if (!running) quietDockerDesktop();
  for (const argv of dockerStartCommands(process.platform, { running })) {
    if (signal?.aborted) return false;
    const result = await runTool(argv, { timeoutMs: 60_000, signal });
    // `docker desktop start --detach` exits 0 even when it could not reach a
    // Docker Desktop that is not running (MIN-1161): a start counts only once
    // Docker Desktop's process is there.
    const started = result.ok && (running || process.platform === "linux" || (await dockerDesktopAppears(signal)));
    noteDocker(
      `docker start: ${argv.slice(0, 3).join(" ")} -> ${result.ok ? (started ? "ok" : "exit 0, Docker Desktop did not start") : (result.failure ?? `exit ${result.code ?? "?"}`)}`,
    );
    if (started) return true;
  }
  // A Docker Desktop that runs may still bring its engine up on its own.
  return running;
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

/**
 * Docker Desktop for macOS, from its signed disk image. A first install runs
 * Docker's own command-line installer, which accepts the license up front, so
 * Docker never shows its license or welcome window; it needs an administrator,
 * asked by macOS in its own dialog. An update copies the new app over the old
 * one, whose license is already accepted.
 */
async function installMacDocker(ctx: Context, upgrade: boolean): Promise<void> {
  const url = dockerDesktopUrl("darwin", toolchainArch(process.arch))!;
  const dmg = path.join(ctx.temp, "Docker.dmg");
  await downloadVerified(ctx, url, dmg);
  const mount = path.join(ctx.temp, "docker-volume");
  mkdirSync(mount);
  await must(runTool(["hdiutil", "attach", "-nobrowse", "-readonly", "-mountpoint", mount, dmg], { signal: ctx.signal }), "verifyFailed");
  try {
    const bundle = path.join(mount, "Docker.app");
    await must(runTool(["codesign", "--verify", "--deep", "--strict", `-R=${DOCKER_CODE_REQUIREMENT}`, bundle]), "verifyFailed");
    const identity = await runTool(["codesign", "-dv", "--verbose=2", bundle]);
    if (!signedByDocker(identity.output)) throw fail("verifyFailed");
    if (upgrade) {
      const copied = await runTool(["ditto", bundle, "/Applications/Docker.app"], { signal: ctx.signal });
      if (!copied.ok) {
        // A standard account cannot write /Applications: macOS asks for an
        // administrator, in its own dialog.
        const command = `ditto ${posixQuote(bundle)} '/Applications/Docker.app'`;
        await must(
          runTool(["osascript", "-e", `do shell script ${JSON.stringify(command)} with administrator privileges`], { signal: ctx.signal }),
          "localStartFailed",
        );
      }
    } else {
      ctx.detail(installMessage("systemPasswordPrompt"));
      const installer = path.join(bundle, "Contents", "MacOS", "install");
      const command = `${posixQuote(installer)} --accept-license --user=${posixQuote(os.userInfo().username)}`;
      await must(
        runTool(["osascript", "-e", `do shell script ${JSON.stringify(command)} with administrator privileges`], { signal: ctx.signal }),
        "localStartFailed",
      );
    }
    noteDocker(`docker ${upgrade ? "update" : "install"}: Docker Desktop ${(await dockerDesktopVersion()) ?? "?"} in place`);
  } finally {
    await runTool(["hdiutil", "detach", mount, "-quiet"]);
  }
  if (!dockerDesktopInstalled()) throw fail("localStartFailed");
  await startAndWait(ctx);
}

async function installWindowsDocker(ctx: Context): Promise<void> {
  const url = dockerDesktopUrl("win32", toolchainArch(process.arch))!;
  const installer = path.join(ctx.temp, "Docker Desktop Installer.exe");
  await downloadVerified(ctx, url, installer);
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
  ctx.detail(installMessage("dockerInstallerOpen"));
  // The installer needs elevation, which Start-Process asks through UAC.
  // `--quiet --accept-license` installs or updates without Docker's own
  // windows: no options, no license to accept at the first start.
  await must(
    runTool(
      [
        "powershell",
        "-NoProfile",
        "-Command",
        `Start-Process -FilePath '${literal}' -ArgumentList 'install','--quiet','--accept-license' -Verb RunAs -Wait`,
      ],
      { signal: ctx.signal },
    ),
    "dockerTimeout",
  );
  noteDocker("docker install: Docker Desktop installer finished");
  await startAndWait(ctx);
}

/**
 * Docker started in the background and waited for, unless it already answers.
 * Nothing on the computer able to start it fails at once rather than after
 * the whole wait.
 */
async function startAndWait(ctx: Context): Promise<void> {
  const status = await dockerStatus();
  if (status.state === "ready" || status.state === "outdated") return;
  if (!(await startDockerInBackground(ctx.signal, status.state))) throw fail("dockerTimeout");
  await waitForDocker(ctx);
}

/** Linux: Docker Engine, its service and this account's access, in one `pkexec` prompt. */
async function linuxPrivileged(ctx: Context, installDocker: boolean): Promise<void> {
  let dockerScript = "";
  if (installDocker) {
    dockerScript = path.join(ctx.temp, "get-docker.sh");
    writeFileSync(dockerScript, await fetchText(DOCKER_LINUX_SCRIPT_URL, ctx.signal), { mode: 0o700 });
  }
  const script = path.join(ctx.temp, "minddy-system-tools.sh");
  writeFileSync(
    script,
    linuxPrivilegedScript({ docker: installDocker, user: os.userInfo().username, dockerScript }),
    { mode: 0o700 },
  );
  ctx.detail(installMessage("systemPasswordPrompt"));
  await must(runTool(["pkexec", "sh", script], { signal: ctx.signal, onOutput: outputLine(ctx) }), "linuxManual");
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
    if (route === "wait") return waitForDocker(ctx);
    if (route === "start") {
      noteDocker("docker start: Docker Desktop for Linux, started without the system prompt");
      return startAndWait(ctx);
    }
    // Installing, upgrading, starting and granting Docker Engine are one prompt.
    await linuxPrivileged(ctx, action === "docker" || action === "docker-upgrade");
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
 * Installs the planned tools in order, reporting each as a step. Throws the
 * message to show on the failed step.
 */
export async function installToolchain(
  plan: readonly ToolchainAction[],
  signal: AbortSignal,
  report: (action: ToolchainAction, state: "running" | "done", detail?: InstallMessage) => void,
): Promise<void> {
  if (plan.length === 0) return;
  mkdirSync(toolchainRoot(), { recursive: true });
  // On the same volume as the toolchain: the extracted folders are moved in
  // with a rename, which fails across volumes (a tmpfs `/tmp` on Linux).
  const temp = mkdtempSync(path.join(toolchainRoot(), ".tmp-"));
  try {
    for (const action of plan) {
      let last = 0;
      const ctx: Context = {
        signal,
        temp,
        detail: (message) => {
          // Raw output is throttled (npm prints hundreds of lines a second);
          // what the step waits for always shows.
          const now = Date.now();
          if ("text" in message && now - last < 250) return;
          last = now;
          report(action, "running", message);
        },
      };
      report(action, "running");
      await installAction(action, ctx);
      if (signal.aborted) throw fail("installCanceled");
      report(action, "done");
    }
  } catch (error) {
    if (signal.aborted) throw fail("installCanceled");
    if (error instanceof InstallFailure) throw error;
    throw error instanceof Error ? new InstallFailure({ text: error.message }) : fail("localStartFailed");
  } finally {
    rmSync(temp, { recursive: true, force: true });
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
