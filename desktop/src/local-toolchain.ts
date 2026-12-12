import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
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
import {
  DOCKER_START_TIMEOUT_MS,
  DOCKER_VERSION_PROBE,
  dockerAction,
  dockerStartCommands,
  evaluateDocker,
  type DockerStatus,
} from "@/lib/desktop/local-docker";
import {
  DOCKER_CODE_REQUIREMENT,
  DOCKER_LINUX_SCRIPT_URL,
  MANAGED_SUPABASE_CLI_VERSION,
  dockerDesktopUrl,
  downloadPercent,
  linuxPrivilegedScript,
  signedByDocker,
  supabaseCliAsset,
  toolchainArch,
  toolchainPathEntries,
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
  env[key] = [...toolchainPathPrefix(), base].filter(Boolean).join(path.delimiter);
  return env;
}

export interface RunResult extends ProbeOutput {
  output: string;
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
  const pathKey = Object.keys(env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  const spec = installerCommand(process.platform, argv, (name) =>
    findWindowsExecutable(name, env[pathKey], (candidate) => {
      try {
        return statSync(candidate).isFile();
      } catch {
        return false;
      }
    }),
  );
  return new Promise((resolve) => {
    let stdout = "";
    let output = "";
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      resolve({ ok, stdout, output });
    };
    const child = spawn(spec.command, spec.args, {
      cwd: options.cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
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
    const timer = options.timeoutMs ? setTimeout(abort, options.timeoutMs) : undefined;
    options.signal?.addEventListener("abort", abort, { once: true });
    const collect = (chunk: Buffer, isStdout: boolean) => {
      const text = chunk.toString();
      if (isStdout) stdout += text;
      // Only the tail is ever shown; keep memory bounded on long builds.
      output = (output + text).slice(-8_000);
      const line = lastOutputLine(text);
      if (line) options.onOutput?.(line);
    };
    child.stdout.on("data", (chunk: Buffer) => collect(chunk, true));
    child.stderr.on("data", (chunk: Buffer) => collect(chunk, false));
    child.once("error", () => finish(false));
    child.once("close", (code) => finish(code === 0));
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

/** Docker as it is now: missing, stopped, refused, too old or ready. */
export async function dockerStatus(): Promise<DockerStatus> {
  const probe = await dockerResponds();
  return evaluateDocker({ ok: probe.ok, stdout: probe.stdout, output: probe.output });
}

async function waitForDocker(ctx: Context): Promise<void> {
  let denied = false;
  const ready = await waitFor(
    ctx,
    async () => {
      const result = await dockerResponds();
      const status = evaluateDocker({ ok: result.ok, stdout: result.stdout, output: result.output });
      // On Linux a refused socket will not change before a new sign-in:
      // say so now rather than after twenty minutes.
      denied = status.state === "permission";
      return status.state === "ready" || status.state === "outdated" || denied;
    },
    20 * 60_000,
    "dockerWaiting",
  );
  if (denied) throw fail("linuxSessionRestart");
  if (ready) return;
  throw fail("dockerTimeout");
}

/**
 * Starts Docker without showing its window: `docker desktop start` where
 * Docker Desktop has it, else the app opened hidden; on Linux the service,
 * through the system's consent when it needs one.
 */
async function startDockerInBackground(signal?: AbortSignal): Promise<void> {
  for (const argv of dockerStartCommands(process.platform)) {
    if (signal?.aborted) return;
    const result = await runTool(argv, { timeoutMs: 60_000, signal });
    if (result.ok) return;
  }
}

async function installMacDocker(ctx: Context): Promise<void> {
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
  } finally {
    await runTool(["hdiutil", "detach", mount, "-quiet"]);
  }
  await startDockerInBackground(ctx.signal);
  await waitForDocker(ctx);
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
  // The installer needs elevation: Start-Process asks through UAC, then the
  // installer shows Docker's own license and options.
  await must(
    runTool(
      ["powershell", "-NoProfile", "-Command", `Start-Process -FilePath '${literal}' -ArgumentList 'install' -Verb RunAs -Wait`],
      { signal: ctx.signal },
    ),
    "dockerTimeout",
  );
  await startDockerInBackground(ctx.signal);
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

/** Docker Desktop's installer, which also upgrades an older Docker Desktop in place. */
async function installDockerDesktop(ctx: Context): Promise<void> {
  if (process.platform === "darwin") {
    // Replacing a running Docker.app would leave it half old, half new.
    await runTool(["docker", "desktop", "stop"], { timeoutMs: 120_000 });
    await runTool(["osascript", "-e", 'quit app "Docker"'], { timeoutMs: 60_000 });
    return installMacDocker(ctx);
  }
  return installWindowsDocker(ctx);
}

async function installAction(action: ToolchainAction, ctx: Context): Promise<void> {
  if (action === "supabase") return installSupabaseCli(ctx);
  if (process.platform === "linux") {
    // Installing, upgrading, starting and granting are one prompt on Linux.
    await linuxPrivileged(ctx, action === "docker" || action === "docker-upgrade");
    return waitForDocker(ctx);
  }
  switch (action) {
    case "docker":
    case "docker-upgrade":
      return installDockerDesktop(ctx);
    case "docker-start":
    case "docker-grant":
      await startDockerInBackground(ctx.signal);
      return waitForDocker(ctx);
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
    await startDockerInBackground(signal);
    const deadline = Date.now() + DOCKER_START_TIMEOUT_MS;
    while (Date.now() < deadline && !signal.aborted) {
      status = await dockerStatus();
      if (status.state !== "stopped") break;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
  return status.state === "ready" ? null : status;
}
