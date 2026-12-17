import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import { CODE_AGENT_LOGIN_COMMANDS, macTerminalScript, terminalLaunch } from "@/lib/code-agent/cli-detection";
import type { CodeLoginResult } from "@/lib/code-agent/desktop";

/**
 * Opens the CLI's own sign-in in the system's terminal (MIN-1132). The
 * person signs in there, through the CLI's flow; minddy sees no credential.
 * Where no terminal can be opened, the page shows the command to run.
 */
export async function openCodeCliLogin(cli: CodeAgentCli): Promise<CodeLoginResult> {
  const command = CODE_AGENT_LOGIN_COMMANDS[cli];
  let script: string | null = null;
  if (process.platform === "darwin") {
    script = path.join(mkdtempSync(path.join(os.tmpdir(), "minddy-login-")), `${cli}-login.command`);
    writeFileSync(script, macTerminalScript(command), { mode: 0o700 });
  }
  const launch = terminalLaunch(process.platform, command, script);
  if (!launch) return { opened: false, command };
  const opened = await new Promise<boolean>((resolve) => {
    const child = spawn(launch.command, launch.args, { stdio: "ignore", detached: true, windowsHide: false });
    child.once("error", () => resolve(false));
    child.once("spawn", () => {
      child.unref();
      resolve(true);
    });
  });
  return { opened, command };
}
