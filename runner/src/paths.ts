import os from "node:os";
import path from "node:path";

/**
 * Where the runner keeps its files on each system (MIN-1212). Everything
 * lives under the account that runs it, the one signed in to the CLIs:
 *
 * - its settings, machine token, repository links and worktree records in
 *   `~/.config/minddy-runner` (`$XDG_CONFIG_HOME` when set), or
 *   `%APPDATA%\minddy-runner` on Windows;
 * - the repositories it clones in `~/minddy/<project short code>`
 *   (`%USERPROFILE%\minddy\…` on Windows).
 */

export interface RunnerPaths {
  /** Settings, token, repository links and worktree records. */
  config: string;
  /** The machine token and the instance it belongs to, readable by this account only. */
  credentials: string;
  /** The runner's own log: no conversation content. */
  log: string;
  /** Where projects without a linked folder are cloned. */
  repositories: string;
}

export function runnerPaths(env: Readonly<Record<string, string | undefined>> = process.env, platform: NodeJS.Platform = process.platform,
  home = os.homedir()): RunnerPaths {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const config = platform === "win32"
    ? pathApi.join(env.APPDATA || pathApi.join(home, "AppData", "Roaming"), "minddy-runner")
    : pathApi.join(env.XDG_CONFIG_HOME || pathApi.join(home, ".config"), "minddy-runner");
  return {
    config,
    credentials: pathApi.join(config, "credentials.json"),
    log: pathApi.join(config, "runner.log"),
    repositories: pathApi.join(env.USERPROFILE && platform === "win32" ? env.USERPROFILE : home, "minddy"),
  };
}
