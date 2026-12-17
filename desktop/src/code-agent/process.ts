import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { statSync } from "node:fs";

import { LineSplitter } from "@/lib/code-agent/line-splitter";
import { findWindowsExecutable, installerCommand } from "@/lib/desktop/local-installer";
import { localRuntimeStopSpec } from "@/lib/desktop/local-runtime-platform";
import { toolEnvironment } from "../local-toolchain";

/**
 * A long-running CLI process for the code agent (MIN-1132): stdio in pipes,
 * stdout read line by line, its own process group so stopping it stops what
 * it started. `runTool` keeps only an output tail and suits short commands;
 * a CLI session streams for as long as the conversation lasts.
 *
 * Every live process is tracked, so quitting the app stops them all.
 */

/** Time a CLI gets to exit after SIGTERM before it is killed. */
const STOP_GRACE_MS = 5_000;
/** Time its last output gets to arrive: a process it left behind may hold the pipe open. */
const DRAIN_MS = 1_000;

export interface CodeProcess {
  readonly pid: number | undefined;
  /** Writes one line to the CLI's stdin; false when it no longer reads. */
  writeLine(line: string): boolean;
  /** Asks the process tree to stop, then kills it after a grace period. */
  stop(): Promise<void>;
  /** Resolves when the process has exited and its output was read. */
  readonly exited: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
}

export interface CodeProcessOptions {
  argv: readonly string[];
  cwd: string;
  /** Added to the login environment: values that must stay off the command line. */
  env?: Record<string, string | undefined>;
  /** Names removed from the inherited environment. */
  removeEnv?: (name: string) => boolean;
  onStdoutLine: (line: string) => void;
  onStderrLine?: (line: string) => void;
}

const live = new Set<CodeProcess>();

function killTree(child: ChildProcessWithoutNullStreams, signal: NodeJS.Signals): void {
  const stop = child.pid ? localRuntimeStopSpec(process.platform, child.pid) : null;
  if (stop) {
    spawn(stop.command, stop.args, { stdio: "ignore", windowsHide: true }).on("error", () => child.kill());
    return;
  }
  try {
    if (child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {
    child.kill(signal);
  }
}

export async function startCodeProcess(options: CodeProcessOptions): Promise<CodeProcess> {
  const base = await toolEnvironment();
  const env: NodeJS.ProcessEnv = {};
  for (const [name, value] of Object.entries(base)) {
    if (!options.removeEnv?.(name)) env[name] = value;
  }
  Object.assign(env, options.env);
  const pathKey = Object.keys(env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  const spec = installerCommand(process.platform, options.argv, (name) =>
    findWindowsExecutable(name, env[pathKey], (candidate) => {
      try {
        return statSync(candidate).isFile();
      } catch {
        return false;
      }
    }),
  );

  const child = spawn(spec.command, spec.args, {
    cwd: options.cwd,
    env,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
    detached: process.platform !== "win32",
  });

  const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    // `close` follows the last output, which says how the session ended.
    child.once("close", (code, signal) => resolve({ code, signal }));
    child.once("exit", (code, signal) => setTimeout(() => resolve({ code, signal }), DRAIN_MS));
    // A missing executable never exits: report it as an exit.
    child.once("error", () => resolve({ code: null, signal: null }));
  });

  for (const [stream, onLine] of [[child.stdout, options.onStdoutLine], [child.stderr, options.onStderrLine]] as const) {
    const lines = new LineSplitter((line) => onLine?.(line));
    stream.on("data", (chunk: Buffer) => lines.push(chunk));
    stream.once("end", () => lines.end());
  }
  // A CLI that exits while we write must not crash the main process.
  child.stdin.on("error", () => {});

  let stopping: Promise<void> | null = null;
  const handle: CodeProcess = {
    pid: child.pid,
    writeLine(line) {
      if (child.stdin.destroyed || !child.stdin.writable) return false;
      // `write` answers false when its buffer is full, yet the line is sent.
      child.stdin.write(`${line}\n`);
      return true;
    },
    stop() {
      stopping ??= (async () => {
        if (child.exitCode !== null || child.signalCode !== null) return;
        child.stdin.end();
        killTree(child, "SIGTERM");
        const timer = setTimeout(() => killTree(child, "SIGKILL"), STOP_GRACE_MS);
        await exited;
        clearTimeout(timer);
      })();
      return stopping;
    },
    exited,
  };
  live.add(handle);
  void exited.then(() => live.delete(handle));
  return handle;
}

/** Stops every CLI the code agent started; quitting the app waits for it. */
export async function stopAllCodeProcesses(): Promise<void> {
  await Promise.all([...live].map((handle) => handle.stop()));
}

export function hasLiveCodeProcesses(): boolean {
  return live.size > 0;
}
