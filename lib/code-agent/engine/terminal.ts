import { spawn } from "node:child_process";

import { folderTerminalLaunches } from "@/lib/code-agent/cli-detection";

/** Opens the system's terminal in a folder (MIN-1278), running nothing in it; false when none could be opened. */
export async function openFolderTerminal(folder: string): Promise<boolean> {
  for (const { command, args, windowsVerbatimArguments } of folderTerminalLaunches(process.platform, folder, process.env.SystemRoot)) {
    const opened = await new Promise<boolean>((resolve) => {
      const child = spawn(command, args, { cwd: folder, stdio: "ignore", detached: true, windowsHide: false, windowsVerbatimArguments });
      child.once("error", () => resolve(false));
      child.once("spawn", () => {
        child.unref();
        resolve(true);
      });
    });
    if (opened) return true;
  }
  return false;
}
