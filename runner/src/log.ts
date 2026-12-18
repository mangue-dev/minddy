import { appendFileSync, mkdirSync, renameSync, statSync } from "node:fs";
import path from "node:path";

/**
 * The runner's log (MIN-1212): what it does, never what a conversation says.
 * Lines go to the terminal and to a file next to the settings, kept under a
 * few megabytes by rolling it over once.
 */

const MAX_BYTES = 5 * 1024 * 1024;

export type RunnerLog = (message: string) => void;

export function createRunnerLog(file: string | null, write: (line: string) => void = (line) => process.stdout.write(line)): RunnerLog {
  if (file) mkdirSync(path.dirname(file), { recursive: true });
  return (message) => {
    const line = `${new Date().toISOString()} ${message}\n`;
    write(line);
    if (!file) return;
    try {
      if ((statSync(file, { throwIfNoEntry: false })?.size ?? 0) > MAX_BYTES) renameSync(file, `${file}.1`);
      appendFileSync(file, line, { mode: 0o600 });
    } catch {
      // A full or read-only disk must not stop the runner.
    }
  };
}
