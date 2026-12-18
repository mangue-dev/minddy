import path from "node:path";

import { runTool } from "@/lib/code-agent/engine/tools";

/**
 * Updates the runner in place (MIN-1212): npm installs the latest version
 * into the prefix the runner was installed in, and the service starts it.
 * The install scripts put the runner in a prefix of its own, so no
 * administrator rights are needed.
 */

export const RUNNER_PACKAGE = "minddy-runner";

/**
 * The npm prefix the running script was installed in: `<prefix>/lib/node_modules/…`
 * on macOS and Linux, `<prefix>\node_modules\…` on Windows. Null when it
 * runs from elsewhere (a checkout, npx).
 */
export function npmPrefixOf(script: string, platform: NodeJS.Platform = process.platform): string | null {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const parts = pathApi.resolve(script).split(pathApi.sep);
  const index = parts.lastIndexOf("node_modules");
  if (index < 1 || parts[index + 1] !== RUNNER_PACKAGE) return null;
  const up = platform === "win32" ? 0 : parts[index - 1] === "lib" ? 1 : -1;
  if (up < 0) return null;
  return parts.slice(0, index - up).join(pathApi.sep) || pathApi.sep;
}

export function updateCommand(prefix: string, version = "latest"): string[] {
  return ["npm", "install", "--global", "--prefix", prefix, "--no-fund", "--no-audit", `${RUNNER_PACKAGE}@${version}`];
}

export async function installLatestRunner(script: string): Promise<{ ok: boolean; message?: string }> {
  const prefix = npmPrefixOf(script);
  if (!prefix) {
    return { ok: false, message: `This runner was not installed by its install script. Run: npm install --global ${RUNNER_PACKAGE}@latest` };
  }
  // The npm next to this Node first.
  const pathEnv = [path.dirname(process.execPath), process.env.PATH ?? ""].join(path.delimiter);
  const result = await runTool(updateCommand(prefix), { env: { PATH: pathEnv }, timeoutMs: 10 * 60_000 });
  if (result.ok) return { ok: true };
  return { ok: false, message: result.output.trim().split("\n").slice(-4).join("\n").slice(0, 1_000) };
}
