import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_AGENT_LOGIN_COMMANDS,
  loginCommandLine,
  macTerminalScript,
  terminalLaunch,
  windowsLoginCommandLine,
} from "@/lib/code-agent/cli-detection";
import type { CodeLoginResult } from "@/lib/code-agent/desktop";
import { findCodeCli } from "./detect";

/**
 * Opens the CLI's own sign-in in the system's terminal (MIN-1132). The
 * person signs in there, through the CLI's flow; minddy sees no credential.
 * Where no terminal can be opened, the page shows the command to run.
 */
export async function openCodeCliLogin(cli: CodeAgentCli): Promise<CodeLoginResult> {
  const command = CODE_AGENT_LOGIN_COMMANDS[cli];
  // The terminal's shell may not have the CLI's folder on its PATH.
  const executable = await findCodeCli(cli);
  const run = process.platform === "win32" ? windowsLoginCommandLine(cli, executable) : loginCommandLine(cli, executable);
  let script: string | null = null;
  if (process.platform === "darwin") {
    script = path.join(mkdtempSync(path.join(os.tmpdir(), "minddy-login-")), `${cli}-login.command`);
    writeFileSync(script, macTerminalScript(run), { mode: 0o700 });
  }
  const launch = terminalLaunch(process.platform, run, script);
  if (!launch) return { opened: false, command };
  const opened = await new Promise<boolean>((resolve) => {
    const child = spawn(launch.command, launch.args, {
      stdio: "ignore",
      detached: true,
      windowsHide: false,
      windowsVerbatimArguments: launch.windowsVerbatimArguments,
    });
    child.once("error", () => resolve(false));
    child.once("spawn", () => {
      child.unref();
      resolve(true);
    });
  });
  return { opened, command };
}
