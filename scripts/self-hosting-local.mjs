#!/usr/bin/env node
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { main as bootstrapSupabase, parseEnv } from "./bootstrap-supabase.mjs";

export const DEFAULT_LOCAL_PORT = 6463;
const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUILD_ID_FILE = resolve(ROOT_DIR, ".next/BUILD_ID");
const BUILD_STATE_FILE = resolve(ROOT_DIR, ".next/minddy-self-host-build.json");
const ENV_FILE = resolve(ROOT_DIR, ".env.local");
const SCHEDULER_SCRIPT = resolve(ROOT_DIR, "deploy/self-hosted/scheduler.mjs");

function fail(message) {
  throw new Error(`Local self-hosting failed: ${message}`);
}

export function parseArgs(argv) {
  const options = { port: DEFAULT_LOCAL_PORT, open: true, stopBackendOnExit: true, prepareOnly: false, rebuild: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") continue;
    if (arg === "--port") {
      const value = argv[++index];
      const port = Number(value);
      if (!Number.isInteger(port) || port < 1024 || port > 65535) {
        fail("--port must be an integer between 1024 and 65535.");
      }
      options.port = port;
    } else if (arg === "--no-open") {
      options.open = false;
    } else if (arg === "--keep-backend") {
      options.stopBackendOnExit = false;
    } else if (arg === "--prepare-only") {
      options.prepareOnly = true;
    } else if (arg === "--rebuild") {
      options.rebuild = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else {
      fail(`unknown option: ${arg}. See --help.`);
    }
  }
  return options;
}

export function help() {
  return `Usage: pnpm self-host:local [-- --port <port>] [--no-open] [--keep-backend] [--prepare-only] [--rebuild]

Starts minddy's minimal local stack and binds the app to localhost only.

Options:
  --port <port>   Local app port (default: ${DEFAULT_LOCAL_PORT}).
  --no-open       Do not open the sign-up page in the default browser.
  --keep-backend  Keep Supabase running after minddy stops.
  --prepare-only  Prepare Supabase and build the app, then exit without
                  starting minddy. Supabase keeps running.
  --rebuild       Build the app again even when the last build looks current.
  -h, --help      Shows this help.`;
}

export function assertPortAvailable(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", (error) => {
      if (error && typeof error === "object" && "code" in error && error.code === "EADDRINUSE") {
        reject(
          new Error(
            `port ${port} is already in use. Stop that process or run \`pnpm self-host:local -- --port <another-port>\`.`,
          ),
        );
        return;
      }
      reject(error);
    });
    server.listen({ host: "127.0.0.1", port }, () => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (signal) reject(new Error(`${command} stopped after signal ${signal}.`));
      else resolve(code ?? 1);
    });
  });
}

export function browserCommand(url, platform = process.platform) {
  if (platform === "darwin") return { command: "open", args: [url] };
  if (platform === "win32") return { command: "cmd.exe", args: ["/d", "/s", "/c", "start", "", url] };
  return { command: "xdg-open", args: [url] };
}

export function openDefaultBrowser(url, platform = process.platform) {
  const invocation = browserCommand(url, platform);
  const child = spawn(invocation.command, invocation.args, { detached: true, stdio: "ignore" });
  child.on("error", (error) => console.warn(`Could not open the browser automatically: ${error.message}`));
  child.unref();
}

export async function waitForHealth(url, { timeoutMs = 120_000, intervalMs = 500, fetcher = fetch } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetcher(url);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  fail(`minddy did not become healthy within ${Math.ceil(timeoutMs / 1000)} seconds. Check the terminal output above.`);
}

/**
 * The scheduler's environment for a local instance (MIN-865), or null when
 * `.env.local` holds no `CRON_SECRET`. It calls the app on the loopback, the
 * address `next start` listens on.
 */
export function schedulerEnv(envText, port, baseEnv = process.env) {
  const secret = parseEnv(envText).get("CRON_SECRET")?.trim().replace(/^(["'])(.*)\1$/, "$2");
  if (!secret) return null;
  return { ...baseEnv, CRON_SECRET: secret, MINDDY_SCHEDULER_URL: `http://127.0.0.1:${port}` };
}

/**
 * Runs the server's scheduled jobs beside it: the same scheduler as the
 * Compose profiles (`deploy/self-hosted/scheduler.mjs`), which asks the app
 * what is due, so a pass missed while the computer slept runs once on wake.
 * The IPC channel lets it stop when this launcher goes, even when killed.
 */
export function startScheduler(port, runtimeEnv, { envFile = ENV_FILE, spawner = spawn } = {}) {
  let envText = "";
  try {
    envText = readFileSync(envFile, "utf8");
  } catch {
    // No .env.local: the bootstrap above would have failed first.
  }
  const env = schedulerEnv(envText, port, runtimeEnv);
  if (!env) {
    console.warn("! Scheduled jobs are off: .env.local has no CRON_SECRET.");
    return null;
  }
  const child = spawner(process.execPath, [SCHEDULER_SCRIPT], {
    stdio: ["ignore", "inherit", "inherit", "ipc"],
    env,
  });
  child.once("error", (error) => console.warn(`! The scheduler could not start: ${error.message}`));
  child.once("exit", (code, signal) => {
    if (!child.stopping) console.warn(`! The scheduler stopped (${signal || `code ${code}`}); scheduled jobs wait for the next start.`);
  });
  return child;
}

export function stopScheduler(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  child.stopping = true;
  child.kill("SIGTERM");
}

async function runLocalServer(packageRunner, port, runtimeEnv, onReady) {
  const child = spawn(
    packageRunner,
    ["exec", "next", "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { stdio: "inherit", env: runtimeEnv },
  );
  const forwardInterrupt = () => {
    if (!child.killed) child.kill("SIGINT");
  };
  const forwardTermination = () => {
    if (!child.killed) child.kill("SIGTERM");
  };
  process.once("SIGINT", forwardInterrupt);
  process.once("SIGTERM", forwardTermination);
  try {
    const exit = new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => resolve({ code: code ?? 1, signal }));
    });
    await Promise.race([
      waitForHealth(`http://localhost:${port}/api/health`).then(onReady),
      exit.then(({ code, signal }) => fail(`minddy stopped before it became ready (${signal || `code ${code}`}).`)),
    ]);
    return await exit;
  } finally {
    process.removeListener("SIGINT", forwardInterrupt);
    process.removeListener("SIGTERM", forwardTermination);
  }
}

/**
 * The commit of a Git checkout, or null for a release archive. A checkout that
 * pulls `main` between two releases keeps its version number, so the version
 * alone would leave the previous build running.
 */
export function sourceRevision(root = ROOT_DIR) {
  const result = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

export function productionBuildIsCurrent({ buildIdFile, stateFile, version, appUrl, revision = null }) {
  if (!existsSync(buildIdFile) || !existsSync(stateFile)) return false;
  try {
    const state = JSON.parse(readFileSync(stateFile, "utf8"));
    return state.version === version && state.appUrl === appUrl && (state.revision ?? null) === revision;
  } catch {
    return false;
  }
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(help());
    return;
  }

  // Preparing binds no port: the desktop installer may run it while a local
  // instance it manages is still up.
  if (!options.prepareOnly) {
    await assertPortAvailable(options.port).catch((error) => fail(error instanceof Error ? error.message : String(error)));
  }
  const appUrl = `http://localhost:${options.port}`;
  console.log(`→ Preparing minddy for ${appUrl}.`);
  // The scheduler capability gives the instance a CRON_SECRET (MIN-865).
  await bootstrapSupabase(["--minimal", "--app-url", appUrl, "--enable", "scheduler"]);

  const packageRunner = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const packageJson = JSON.parse(readFileSync(resolve(ROOT_DIR, "package.json"), "utf8"));
  const runtimeEnv = { ...process.env, MINDDY_PUBLIC_APP_URL: appUrl };
  const revision = sourceRevision();
  if (
    options.rebuild ||
    !productionBuildIsCurrent({
      buildIdFile: BUILD_ID_FILE,
      stateFile: BUILD_STATE_FILE,
      version: packageJson.version,
      appUrl,
      revision,
    })
  ) {
    console.log("→ Building the production app. This is needed only after installation or an update.");
    const buildCode = await run(packageRunner, ["run", "build"], runtimeEnv);
    if (buildCode !== 0) fail(`the production build exited with code ${buildCode}.`);
    writeFileSync(
      BUILD_STATE_FILE,
      `${JSON.stringify({ version: packageJson.version, appUrl, revision }, null, 2)}\n`,
      "utf8",
    );
  }
  if (options.prepareOnly) {
    // The desktop installer runs this phase as its own step: on a first
    // installation, image pulls and the build can outlast the launcher's
    // readiness deadline, and their output belongs on the progress list.
    console.log(`✓ minddy is prepared for ${appUrl}.`);
    return;
  }
  let result;
  let scheduler = null;
  try {
    result = await runLocalServer(packageRunner, options.port, runtimeEnv, () => {
      console.log(`✓ Local services are ready at ${appUrl}.`);
      scheduler = startScheduler(options.port, runtimeEnv);
      if (options.open) openDefaultBrowser(`${appUrl}/signup`);
    });
  } finally {
    stopScheduler(scheduler);
    if (options.stopBackendOnExit) {
      console.log("→ Stopping the local Supabase backend.");
      const stopCode = await run("supabase", ["stop"], runtimeEnv).catch((error) => {
        console.warn(`Could not stop Supabase automatically: ${error instanceof Error ? error.message : error}`);
        return 0;
      });
      if (stopCode !== 0) console.warn(`Supabase stop exited with code ${stopCode}.`);
    }
  }
  if (result.signal && !["SIGINT", "SIGTERM"].includes(result.signal)) fail(`the minddy process stopped after signal ${result.signal}.`);
  if (!result.signal && result.code !== 0) fail(`the minddy process exited with code ${result.code}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
