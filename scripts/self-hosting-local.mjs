#!/usr/bin/env node
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  DEFAULT_APP_PORT,
  chooseInstancePorts,
  instanceDir,
  instanceName,
  instanceProjectId,
  parseInstanceFile,
  renderInstanceConfig,
  renderInstanceFile,
} from "./local-instance.mjs";
import { LOCAL_STACK_KEYS } from "./local-supabase-secrets.mjs";
import { parseEnvironment } from "./self-hosting-install.mjs";

// `bootstrap-supabase.mjs` and the scripts it imports settle the folder they
// work in when they load (`MINDDY_SELF_HOST_ROOT`), so they are imported only
// once a named instance has pointed that variable at its own folder.

export const DEFAULT_LOCAL_PORT = DEFAULT_APP_PORT;
const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUILD_ID_FILE = resolve(ROOT_DIR, ".next/BUILD_ID");
const BUILD_STATE_FILE = resolve(ROOT_DIR, ".next/minddy-self-host-build.json");
const ENV_FILE = resolve(ROOT_DIR, ".env.local");
/** The server `output: "standalone"` builds, as the release image runs it. */
const STANDALONE_DIR = resolve(ROOT_DIR, ".next/standalone");
/** The files `next start` loads, highest priority first. */
const NEXT_PRODUCTION_ENV_FILES = [".env.production.local", ".env.local", ".env.production", ".env"];
const SCHEDULER_SCRIPT = resolve(ROOT_DIR, "deploy/self-hosted/scheduler.mjs");
/** What a named instance takes from the repository's `supabase/` folder. */
const INSTANCE_SUPABASE_FOLDERS = ["migrations", "email-templates"];

function fail(message) {
  throw new Error(`Local self-hosting failed: ${message}`);
}

export function parseArgs(argv) {
  const options = {
    port: null,
    open: true,
    stopBackendOnExit: true,
    prepareOnly: false,
    rebuild: false,
    instance: null,
    stop: false,
    destroy: false,
    yes: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") continue;
    if (arg === "--instance") {
      try {
        options.instance = instanceName(argv[++index]);
      } catch (error) {
        fail(error.message);
      }
    } else if (arg === "--stop") {
      options.stop = true;
    } else if (arg === "--destroy") {
      options.destroy = true;
    } else if (arg === "--yes") {
      options.yes = true;
    } else if (arg === "--port") {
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
  if ((options.stop || options.destroy) && !options.instance) {
    fail(`${options.stop ? "--stop" : "--destroy"} needs --instance <name>: it never touches the repository's own stack.`);
  }
  if (options.stop && options.destroy) fail("--stop and --destroy cannot be combined.");
  if (options.yes && !options.destroy) fail("--yes only confirms --destroy.");
  if ((options.stop || options.destroy) && (options.prepareOnly || options.rebuild || options.port !== null)) {
    fail(`${options.stop ? "--stop" : "--destroy"} takes no other option than --instance${options.destroy ? " and --yes" : ""}.`);
  }
  return options;
}

export function help() {
  return `Usage: pnpm self-host:local [-- --port <port>] [--no-open] [--keep-backend] [--prepare-only] [--rebuild]
       pnpm self-host:local -- --instance <name> [options]
       pnpm self-host:local -- --instance <name> --stop
       pnpm self-host:local -- --instance <name> --destroy [--yes]

Starts minddy's minimal local stack and binds the app to localhost only.

Options:
  --port <port>      Local app port (default: ${DEFAULT_LOCAL_PORT}; for a named
                     instance, the one chosen when it was created).
  --no-open          Do not open the sign-up page in the default browser.
  --keep-backend     Keep Supabase running after minddy stops.
  --prepare-only     Prepare Supabase and build the app, then exit without
                     starting minddy. Supabase keeps running.
  --rebuild          Build the app again even when the last build looks current.
  --instance <name>  Run a separate instance beside the others (the desktop
                     app's, this clone's own): its own Supabase project
                     (minddy-<name>), ports, accounts and data, kept in
                     .minddy/instances/<name>/.
  --stop             With --instance: stop that instance's Supabase stack.
                     Its data stays.
  --destroy          With --instance: delete that instance, its data and its
                     folder. Asks to type the name unless --yes is given.
  -h, --help         Shows this help.`;
}

export function assertPortAvailable(port, retry = "pnpm self-host:local -- --port <another-port>") {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", (error) => {
      if (error && typeof error === "object" && "code" in error && error.code === "EADDRINUSE") {
        reject(
          new Error(
            `port ${port} is already in use. Stop that process or run \`${retry}\`.`,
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

function run(command, args, env, cwd = undefined) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env, cwd });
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
 * address the server listens on.
 */
export function schedulerEnv(envText, port, baseEnv = process.env) {
  const secret = parseEnvironment(envText).CRON_SECRET?.trim().replace(/^(["'])(.*)\1$/, "$2");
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

/**
 * Puts the static assets next to the standalone server, where the release
 * image copies them (`Dockerfile`): the build leaves `.next/static` and
 * `public/` out of `.next/standalone`, and the server answers 404 for every
 * asset without them. Copied at each start, so a build made before this
 * layout still serves its assets.
 */
export function prepareStandaloneServer(root = ROOT_DIR) {
  const standalone = resolve(root, ".next/standalone");
  if (!existsSync(resolve(standalone, "server.js"))) return false;
  for (const [from, to] of [
    [resolve(root, ".next/static"), resolve(standalone, ".next/static")],
    [resolve(root, "public"), resolve(standalone, "public")],
  ]) {
    rmSync(to, { recursive: true, force: true });
    if (existsSync(from)) cpSync(from, to, { recursive: true });
  }
  return true;
}

/**
 * The server's environment for the clone's own instance: the shell's, then
 * the clone's `.env*` files in the order `next start` reads them. The
 * standalone server reads none of them (it loads only the `.env` and
 * `.env.production` copied into `.next/standalone`), so the launcher does,
 * and `__NEXT_PROCESSED_ENV` keeps those copies out.
 */
export function cloneRuntimeEnvironment(appUrl, { root = ROOT_DIR, baseEnv = process.env } = {}) {
  const fileValues = {};
  for (const name of [...NEXT_PRODUCTION_ENV_FILES].reverse()) {
    Object.assign(fileValues, readEnvFile(resolve(root, name)));
  }
  return { ...fileValues, ...baseEnv, MINDDY_PUBLIC_APP_URL: appUrl, __NEXT_PROCESSED_ENV: "true" };
}

/** How the launcher starts the standalone server on the loopback. */
export function standaloneServerInvocation(port, runtimeEnv, { standaloneDir = STANDALONE_DIR, node = process.execPath } = {}) {
  return {
    command: node,
    args: [resolve(standaloneDir, "server.js")],
    options: { stdio: "inherit", cwd: standaloneDir, env: { ...runtimeEnv, HOSTNAME: "127.0.0.1", PORT: String(port) } },
  };
}

async function runLocalServer(port, runtimeEnv, onReady) {
  const invocation = standaloneServerInvocation(port, runtimeEnv);
  const child = spawn(invocation.command, invocation.args, invocation.options);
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

/**
 * Whether `.next` already holds the build of this release. The build does not
 * depend on the address it is served at (the release image runs one build at
 * any address), so every instance of a clone shares it.
 */
export function productionBuildIsCurrent({ buildIdFile, stateFile, version, revision = null }) {
  if (!existsSync(buildIdFile) || !existsSync(stateFile)) return false;
  try {
    const state = JSON.parse(readFileSync(stateFile, "utf8"));
    return state.version === version && (state.revision ?? null) === revision;
  } catch {
    return false;
  }
}

/** Whether nothing listens on `port` on the loopback. */
export function isPortFree(port) {
  return assertPortAvailable(port).then(
    () => true,
    () => false,
  );
}

/**
 * Creates or refreshes a named instance's folder: `instance.json` with its
 * ports (chosen once, then kept), and a `supabase/` folder the CLI works in,
 * with the repository's migrations and email templates and a configuration
 * rendered for the instance's project, ports and address. `--port` moves the
 * app, and the address Auth redirects to follows it.
 */
export async function prepareInstance(
  name,
  { port = null, repoRoot = ROOT_DIR, isFree = isPortFree, hasData = projectHasData, log = console.log } = {},
) {
  const dir = instanceDir(repoRoot, name);
  const stateFile = resolve(dir, "instance.json");
  let state = existsSync(stateFile) ? parseInstanceFile(readFileSync(stateFile, "utf8"), name) : null;
  if (existsSync(stateFile) && !state) {
    fail(`${stateFile} is not readable. Restore it, or delete the instance with --destroy.`);
  }
  if (!state) {
    const projectId = instanceProjectId(name);
    if (hasData(projectId)) {
      fail(
        `Docker already holds data for the Supabase project ${projectId}, most likely an instance named ${name} in another clone or worktree. Choose another name, or delete that instance from its own clone.`,
      );
    }
    // A stopped instance binds nothing, yet its ports are recorded for good:
    // they are taken too.
    const reserved = recordedInstancePorts(repoRoot, name);
    const ports = await chooseInstancePorts(name, async (candidate) => !reserved.has(candidate) && (await isFree(candidate)), {
      appPort: port,
    });
    if (!ports) fail("no free block of ports was found between 55320 and 59222.");
    state = { format: 1, name, projectId, ports };
    log(`→ New instance ${name}: Supabase project ${state.projectId}, app port ${ports.app}, API ${ports.api}, database ${ports.db}.`);
  } else if (port !== null && port !== state.ports.app) {
    state = { ...state, ports: { ...state.ports, app: port } };
    log(`→ Instance ${name} moves to port ${port}.`);
  }
  mkdirSync(resolve(dir, "supabase"), { recursive: true });
  for (const folder of INSTANCE_SUPABASE_FOLDERS) {
    const target = resolve(dir, "supabase", folder);
    rmSync(target, { recursive: true, force: true });
    cpSync(resolve(repoRoot, "supabase", folder), target, { recursive: true });
  }
  const template = readFileSync(resolve(repoRoot, "supabase", "config.toml"), "utf8");
  writeFileSync(resolve(dir, "supabase", "config.toml"), renderInstanceConfig(template, state));
  writeFileSync(stateFile, renderInstanceFile(state));
  return { dir, state };
}

/** The ports the clone's other named instances recorded, running or not. */
export function recordedInstancePorts(repoRoot, except) {
  const ports = new Set();
  const root = resolve(repoRoot, ".minddy", "instances");
  if (!existsSync(root)) return ports;
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === except) continue;
    const file = resolve(root, entry.name, "instance.json");
    let state = null;
    try {
      state = parseInstanceFile(readFileSync(file, "utf8"), entry.name);
    } catch {
      // No readable record: nothing to reserve.
    }
    if (state) for (const port of Object.values(state.ports)) ports.add(port);
  }
  return ports;
}

/**
 * Whether Docker already has volumes for this project. The project id comes
 * from the name alone, and volumes belong to the whole machine: another clone's
 * instance of the same name would otherwise be migrated and started with this
 * clone's keys. Unknown (Docker not answering) counts as no.
 */
function projectHasData(projectId) {
  const result = spawnSync("docker", ["volume", "ls", "--quiet", "--filter", `label=com.supabase.cli.project=${projectId}`], {
    encoding: "utf8",
  });
  return !result.error && result.status === 0 && result.stdout.trim().length > 0;
}

/** A named instance that must already exist (`--stop`, `--destroy`). */
function existingInstance(name, repoRoot = ROOT_DIR) {
  const dir = instanceDir(repoRoot, name);
  const stateFile = resolve(dir, "instance.json");
  const state = existsSync(stateFile) ? parseInstanceFile(readFileSync(stateFile, "utf8"), name) : null;
  if (!state) fail(`there is no instance named ${name} in ${resolve(repoRoot, ".minddy", "instances")}.`);
  return { dir, state };
}

function readEnvFile(file) {
  return existsSync(file) ? parseEnvironment(readFileSync(file, "utf8")) : {};
}

/** The stack's keys and network, which the CLI needs to address the right stack. */
export function stackEnvironment(envValues, baseEnv = process.env) {
  const env = { ...baseEnv };
  for (const key of LOCAL_STACK_KEYS) {
    if (envValues[key]) env[key] = envValues[key];
  }
  return env;
}

/**
 * The server's environment for a named instance: its own `.env.local`, over
 * the shell's. The build would also load the clone's `.env.local`, usually a
 * developer's, pointing at another database; `__NEXT_PROCESSED_ENV` is how
 * Next tells its own workers that the environment is already loaded, and it
 * keeps every `.env*` file of the clone out.
 */
export function instanceRuntimeEnvironment(envValues, appUrl, baseEnv = process.env) {
  return { ...baseEnv, ...envValues, MINDDY_PUBLIC_APP_URL: appUrl, __NEXT_PROCESSED_ENV: "true" };
}

function volumesOf(projectId) {
  const result = spawnSync("docker", ["volume", "ls", "--quiet", "--filter", `label=com.supabase.cli.project=${projectId}`], {
    encoding: "utf8",
  });
  if (result.error || result.status !== 0) fail("Docker did not list the instance's volumes. Start Docker, then try again.");
  return result.stdout.split(/\s+/).filter(Boolean);
}

async function stopInstance(name) {
  const { dir, state } = existingInstance(name);
  const env = stackEnvironment(readEnvFile(resolve(dir, ".env.local")));
  console.log(`→ Stopping instance ${name} (${state.projectId}). Its data stays.`);
  // The project is named: without it the CLI takes the first
  // `supabase/config.toml` it finds from here upwards, the clone's own when
  // the instance's is missing.
  const code = await run("supabase", ["stop", "--project-id", state.projectId], env, dir);
  if (code !== 0) fail(`supabase stop exited with code ${code}.`);
  console.log(`✓ Instance ${name} is stopped. Start it again with \`pnpm self-host:local -- --instance ${name}\`.`);
}

async function confirmDestroy(name, yes) {
  if (yes) return;
  if (!process.stdin.isTTY) fail("--destroy deletes the instance's data. Run it in a terminal, or add --yes.");
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question(
      `This deletes instance ${name}: its accounts, its data and its folder. Type ${name} to confirm: `,
    );
    if (answer.trim() !== name) fail("nothing was deleted.");
  } finally {
    prompt.close();
  }
}

async function destroyInstance(name, yes) {
  const { dir, state } = existingInstance(name);
  await confirmDestroy(name, yes);
  const env = stackEnvironment(readEnvFile(resolve(dir, ".env.local")));
  // `--no-backup` removes the project's volumes: the data itself. Volumes that
  // outlive it are removed by name, and the folder goes last, so its keys are
  // never lost while data written with them remains. The project is named, so
  // `--no-backup` can never reach the clone's own stack.
  const code = await run("supabase", ["stop", "--project-id", state.projectId, "--no-backup"], env, dir);
  if (code !== 0) fail(`supabase stop exited with code ${code}; the instance was kept.`);
  const left = volumesOf(state.projectId);
  if (left.length > 0) {
    const removed = spawnSync("docker", ["volume", "rm", ...left], { encoding: "utf8" });
    if (removed.status !== 0) fail(`Docker kept the volumes ${left.join(", ")}; the instance folder was kept.`);
  }
  rmSync(dir, { recursive: true, force: true });
  console.log(`✓ Instance ${name} is deleted.`);
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(help());
    return;
  }
  if (options.stop) return stopInstance(options.instance);
  if (options.destroy) return destroyInstance(options.instance, options.yes);

  let instance = null;
  if (options.instance) {
    instance = await prepareInstance(options.instance, { port: options.port });
    process.env.MINDDY_SELF_HOST_ROOT = instance.dir;
  }
  const port = instance ? instance.state.ports.app : (options.port ?? DEFAULT_LOCAL_PORT);
  const envFile = instance ? resolve(instance.dir, ".env.local") : ENV_FILE;

  // Preparing binds no port: the desktop installer may run it while a local
  // instance it manages is still up.
  if (!options.prepareOnly) {
    const retry = `pnpm self-host:local -- ${instance ? `--instance ${options.instance} ` : ""}--port <another-port>`;
    await assertPortAvailable(port, retry).catch((error) => fail(error instanceof Error ? error.message : String(error)));
  }
  const appUrl = `http://localhost:${port}`;
  console.log(`→ Preparing minddy${instance ? ` instance ${options.instance}` : ""} for ${appUrl}.`);
  const { main: bootstrapSupabase } = await import("./bootstrap-supabase.mjs");
  // The scheduler capability gives the instance a CRON_SECRET (MIN-865).
  await bootstrapSupabase(["--minimal", "--app-url", appUrl, "--enable", "scheduler"]);

  const packageRunner = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const packageJson = JSON.parse(readFileSync(resolve(ROOT_DIR, "package.json"), "utf8"));
  const envValues = instance ? readEnvFile(envFile) : null;
  const runtimeEnv = instance
    ? // Every instance on 127.0.0.1 would otherwise share the session cookie
      // the API's hostname names (`sb-127-auth-token`): browsers ignore the
      // port, so signing in to one signed the other out.
      instanceRuntimeEnvironment({ MINDDY_PUBLIC_SUPABASE_PROJECT_REF: instance.state.projectId, ...envValues }, appUrl)
    : cloneRuntimeEnvironment(appUrl);
  const revision = sourceRevision();
  if (
    options.rebuild ||
    // A build from before the standalone server (or with `VERCEL=1`) has no
    // `server.js` to start.
    !existsSync(resolve(STANDALONE_DIR, "server.js")) ||
    !productionBuildIsCurrent({
      buildIdFile: BUILD_ID_FILE,
      stateFile: BUILD_STATE_FILE,
      version: packageJson.version,
      revision,
    })
  ) {
    console.log("→ Building the production app. This is needed only after installation or an update.");
    const buildCode = await run(packageRunner, ["run", "build"], runtimeEnv);
    if (buildCode !== 0) fail(`the production build exited with code ${buildCode}.`);
    writeFileSync(
      BUILD_STATE_FILE,
      `${JSON.stringify({ version: packageJson.version, revision }, null, 2)}\n`,
      "utf8",
    );
  }
  if (!prepareStandaloneServer()) fail("the production build has no standalone server (.next/standalone/server.js).");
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
    result = await runLocalServer(port, runtimeEnv, () => {
      console.log(`✓ Local services are ready at ${appUrl}.`);
      scheduler = startScheduler(port, runtimeEnv, { envFile });
      if (options.open) openDefaultBrowser(`${appUrl}/signup`);
    });
  } finally {
    stopScheduler(scheduler);
    if (options.stopBackendOnExit) {
      console.log("→ Stopping the local Supabase backend.");
      const stopEnv = instance ? stackEnvironment(envValues, runtimeEnv) : runtimeEnv;
      const stopArgs = instance ? ["stop", "--project-id", instance.state.projectId] : ["stop"];
      const stopCode = await run("supabase", stopArgs, stopEnv, instance?.dir).catch((error) => {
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
