import { spawn } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

import {
  findWindowsExecutable,
  installerCommand,
  lastOutputLine,
  loginShellPathProbe,
  type ProbeOutput,
} from "@/lib/desktop/local-installer";
import { localRuntimeStopSpec } from "@/lib/desktop/local-runtime-platform";
import { toolchainPathFallbacks } from "@/lib/desktop/local-toolchain";
import type { WindowsLaunchSpec } from "@/lib/desktop/windows-command";
import { codeEngineHost } from "./host";

/**
 * Starting the tools and CLIs of the code agent (MIN-1132), shared by the
 * desktop app and the runner (MIN-1212): the login shell's PATH, since an app
 * started from the Dock or a service does not inherit it, with the host's own
 * folders first; Windows `.cmd` shims started without a shell; and one run
 * that collects a command's output tail.
 */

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

/** Has the next tool ask the login shell again. */
export function forgetLoginPath(): void {
  loginPath = null;
}

/** The environment of every tool: the host's folders first on PATH, then the login shell's. */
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
  env[key] = [...codeEngineHost().extraToolPaths(), base, ...fallbacks].filter(Boolean).join(path.delimiter);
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
    /** Everything the command prints, in chunks: `onOutput` only gives each chunk's last line. */
    onChunk?: (text: string) => void;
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
      options.onChunk?.(text);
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
