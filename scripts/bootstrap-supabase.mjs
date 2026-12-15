#!/usr/bin/env node
/**
 * MIN-379 — reproducible bootstrap of a Supabase minddy instance.
 *
 * Two deliberately explicit modes:
 *   pnpm bootstrap:supabase
 * starts and prepares the local stack defined by supabase/config.toml.
 *   pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL"
 * prepares an already started self-hosted stack. The PostgreSQL URL must be
 * that of a role that can apply Supabase migrations.
 *
 * The script never restarts a remote stack or overwrites a value
 * already present in the environment file. Migration is the source
 * of truth of the diagram; the Storage API is that of buckets, because they do not
 * not part of a PostgreSQL schema dump.
 */
import { encryptionChoice, encryptionEnvironment } from "./self-hosting-encryption.mjs";
import { randomBytes } from "node:crypto";
import { parseEnvironment } from "./self-hosting-install.mjs";
import {
  LOCAL_NETWORK_ID,
  LOCAL_STACK_KEYS,
  JWT_SECRET_KEY,
  ANON_KEY,
  SERVICE_ROLE_KEY,
  NETWORK_ID_KEY,
  exposedBindings,
  LOOPBACK_ADDRESS,
  kitProblem,
  loopbackDockerWrapper,
  loopbackNetworkCreateArgs,
  networkBindsLoopback,
  withLocalSupabaseSecrets,
} from "./local-supabase-secrets.mjs";
import { dockerSocketPath, proxyEndpoint, startLoopbackDockerProxy } from "./docker-loopback-proxy.mjs";
import { migrate, psqlDatabase } from "./self-hosting-migrate.mjs";
import { reconcileBuckets } from "./reconcile-storage-buckets.mjs";
import { selfHostRoot } from "./self-host-root.mjs";
import { verifyInstance } from "./verify-supabase-bootstrap.mjs";
import {
  accessSync,
  chmodSync,
  constants as fsConstants,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = selfHostRoot(SCRIPT_DIR);
export const MIGRATIONS_DIR = resolve(ROOT_DIR, "supabase/migrations");
const DEFAULT_ENV_FILE = resolve(ROOT_DIR, ".env.local");
const CONFIG_FILE = resolve(ROOT_DIR, "supabase/config.toml");
const CORE_SECRET_KEYS = [
  "AI_KEY_ENCRYPTION_SECRET",
  "FEEDBACK_SSO_ENCRYPTION_SECRET",
  "MINDDY_DATA_ROOT_KEY",
];
const OPTIONAL_CAPABILITIES = ["scheduler"];
export const MINIMAL_LOCAL_EXCLUDES = [
  "studio",
  "imgproxy",
  "postgres-meta",
  "edge-runtime",
  "logflare",
  "vector",
  "supavisor",
  "mailpit",
];

export function fail(message) {
  throw new Error(`Supabase bootstrap failed: ${message}`);
}

export function parseArgs(argv) {
  const options = {
    local: true,
    start: true,
    minimal: false,
    appUrl: "http://localhost:3000",
    envFile: DEFAULT_ENV_FILE,
    capabilities: new Set(),
    dryRun: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      const next = argv[++index];
      if (!next || next.startsWith("--")) fail(`${arg} expects a value.`);
      return next;
    };

    if (arg === "--") {
      continue;
    } else if (arg === "--db-url") {
      options.dbUrl = value();
      options.local = false;
    } else if (arg === "--local") {
      options.local = true;
      delete options.dbUrl;
    } else if (arg === "--skip-start") {
      options.start = false;
    } else if (arg === "--encryption") {
      options.encryption = encryptionChoice(value());
    } else if (arg === "--minimal") {
      options.minimal = true;
    } else if (arg === "--app-url") {
      options.appUrl = value();
    } else if (arg === "--existing-env") {
      options.existingEnv = true;
    } else if (arg === "--supabase-url") {
      options.supabaseUrl = value();
    } else if (arg === "--env-file") {
      options.envFile = resolve(ROOT_DIR, value());
    } else if (arg === "--enable") {
      const capability = value();
      if (!OPTIONAL_CAPABILITIES.includes(capability)) fail(`unknown optional capability: ${capability}.`);
      options.capabilities.add(capability);
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else {
      fail(`unknown option: ${arg}. See --help.`);
    }
  }

  if (!options.local && !options.dbUrl) fail("--db-url is required outside local mode.");
  if (options.local) {
    let appUrl;
    try {
      appUrl = new URL(options.appUrl);
    } catch {
      fail("--app-url must be an absolute http(s) origin.");
    }
    if (
      (appUrl.protocol !== "http:" && appUrl.protocol !== "https:") ||
      appUrl.username ||
      appUrl.password ||
      appUrl.pathname !== "/" ||
      appUrl.search ||
      appUrl.hash
    ) {
      fail("--app-url must be an absolute http(s) origin without a path, query, or credentials.");
    }
    options.appUrl = appUrl.origin;
  }
  if (options.existingEnv && options.local) fail("--existing-env requires remote database mode.");
  if (!options.existingEnv && !options.envFile.startsWith(`${ROOT_DIR}/`)) {
    fail("--env-file must stay inside this clone to avoid writing an unexpected file.");
  }
  return options;
}

export function help() {
  return `Usage: pnpm bootstrap:supabase [-- --local | --db-url <postgres-url>] [options]

Options:
  --local              Prepare the local Docker stack (default).
  --encryption enabled|disabled  Encrypt new installations (default: enabled).
  --minimal            Skip local services that minddy does not need.
  --app-url <origin>   Public origin of the local app (default: http://localhost:3000).
  --db-url <url>       Applies migrations to an already started remote stack.
  --skip-start         Does not run \`supabase start\` in local mode.
  --env-file <path>    Local file to complete (default: .env.local).
  --existing-env       Read an existing deployment file without modifying it (remote mode).
  --supabase-url <url> Override the maintenance API transport; public configuration stays unchanged.
  --enable <feature>   Generate secrets for scheduler. Repeat as needed.
  --dry-run            Checks prerequisites without writing or applying changes.
  -h, --help           Shows this help.

Remote mode: also provide MINDDY_PUBLIC_SUPABASE_URL,
MINDDY_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in the shell. The
required application secrets are generated in .env.local. Forge secrets
(GIT_STATE_SECRET, GIT_TOKEN_ENCRYPTION_SECRET) are always generated: GitHub and
GitLab connect through the managed forge relay by default, and relayed tokens
encrypt at rest with them. Optional integration secrets are generated only when
their feature is explicitly enabled.`;
}

export function listMigrations(directory = MIGRATIONS_DIR) {
  if (!existsSync(directory)) fail(`migration directory is missing: ${directory}`);
  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  if (files.length === 0) fail("no SQL migrations found.");

  const seenVersions = new Set();
  for (const file of files) {
    const match = /^(\d{14})_[a-z0-9_]+\.sql$/.exec(file);
    if (!match) fail(`invalid migration name: ${file} (expected: YYYYMMDDHHMMSS_name.sql).`);
    if (seenVersions.has(match[1])) fail(`duplicate migration version: ${match[1]}.`);
    seenVersions.add(match[1]);
  }

  const contents = files.map((file) => readFileSync(resolve(directory, file), "utf8")).join("\n");
  if (!/create extension if not exists\s+"?vector"?\s+with schema\s+"?extensions"?/i.test(contents)) {
    fail("the vector extension is no longer declared in the migrations.");
  }
  return files;
}

export function parseEnv(text) {
  const values = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!match) continue;
    values.set(match[1], match[2]);
  }
  return values;
}

function unquoteEnvValue(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

function envLine(key, value) {
  // Hex, URL and JWT keys do not need quoting. The exhaust protects
  // unusual external values ​​without turning the file into a shell script.
  const rendered = /^[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+$/.test(value)
    ? value
    : JSON.stringify(value);
  return `${key}=${rendered}`;
}

export function appendMissingEnv(file, values) {
  const existed = existsSync(file);
  const before = existed ? readFileSync(file, "utf8") : "";
  const existing = parseEnv(before);
  const additions = [];
  for (const [key, value] of Object.entries(values)) {
    if (existing.has(key)) continue;
    additions.push(envLine(key, value));
  }
  if (additions.length === 0) return [];
  const prefix = before.length === 0 ? "# Generated by pnpm bootstrap:supabase — do not commit.\n" : before.endsWith("\n") ? "" : "\n";
  // `mode` applies only when writeFileSync creates the file. Tighten an
  // existing file before adding secrets so they are never written through an
  // inherited group/world-readable mode.
  if (existed) chmodSync(file, 0o600);
  writeFileSync(file, `${before}${prefix}${additions.join("\n")}\n`, { mode: 0o600 });
  return additions.map((line) => line.slice(0, line.indexOf("=")));
}

export function generatedSecrets(capabilities = new Set()) {
  // Forge secrets are ALWAYS generated: GitHub/GitLab connect through the
  // managed forge relay by default (credentials provisioned on first
  // connect), and both local and relayed tokens encrypt at rest with these.
  const keys = [...CORE_SECRET_KEYS, "GIT_STATE_SECRET", "GIT_TOKEN_ENCRYPTION_SECRET"];
  if (capabilities.has("scheduler")) keys.push("CRON_SECRET");
  return Object.fromEntries(keys.map((key) => [key, randomBytes(32).toString("hex")]));
}

export function run(command, args, { dryRun = false, env } = {}) {
  if (dryRun) {
    console.log(`→ ${command} ${args.map((arg) => (arg.includes("postgres") ? "<database-url>" : arg)).join(" ")}`);
    return { stdout: "", stderr: "" };
  }
  const result = spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (result.error?.code === "ENOENT") {
    fail(`command is missing: ${command}. Install it and try again.`);
  }
  if (result.status !== 0) {
    const details = (result.stderr || result.stdout || "error without output").trim();
    fail(`${command} failed (code ${result.status}): ${details}`);
  }
  return result;
}

export function readLocalStatus({ dryRun = false, env } = {}) {
  if (dryRun) {
    return {
      API_URL: "http://127.0.0.1:54321",
      ANON_KEY: "<anon-key>",
      SERVICE_ROLE_KEY: "<service-role-key>",
      DB_URL: "<database-url>",
    };
  }
  const { stdout } = run("supabase", ["status", "--output", "env"], { env });
  const status = Object.fromEntries(
    stdout
      .split(/\r?\n/)
      .map((line) => /^([A-Z0-9_]+)=(.*)$/.exec(line))
      .filter(Boolean)
      .map((match) => [match[1], unquoteEnvValue(match[2])])
  );
  const missing = ["API_URL", "ANON_KEY", "SERVICE_ROLE_KEY", "DB_URL"].filter((key) => !status[key]);
  if (missing.length > 0) {
    fail(`the local stack does not provide ${missing.join(", ")}. Check \`supabase status\`.`);
  }
  return status;
}

/**
 * The TOTP switches `supabase/config.toml` asks for (`[auth.mfa.totp]`). The
 * Supabase CLI turns both off when the section is missing.
 */
export function configuredTotp(configText) {
  const wanted = { enroll: false, verify: false };
  const lines = configText.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "[auth.mfa.totp]");
  if (start < 0) return wanted;
  for (const line of lines.slice(start + 1)) {
    if (/^\s*\[/.test(line)) break;
    const match = /^\s*(enroll_enabled|verify_enabled)\s*=\s*(true|false)\b/.exec(line);
    if (match) wanted[match[1] === "enroll_enabled" ? "enroll" : "verify"] = match[2] === "true";
  }
  return wanted;
}

/**
 * The TOTP switches a running Auth container was started with, read from the
 * environment `docker inspect` reports, or null when it does not say.
 */
export function runningTotp(containerEnv) {
  if (!Array.isArray(containerEnv)) return null;
  const enroll = containerEnvValue(containerEnv, "GOTRUE_MFA_TOTP_ENROLL_ENABLED");
  const verify = containerEnvValue(containerEnv, "GOTRUE_MFA_TOTP_VERIFY_ENABLED");
  if (enroll === undefined && verify === undefined) return null;
  return { enroll: enroll === "true", verify: verify === "true" };
}

/** One entry of a container's environment, as `docker inspect` lists it. */
export function containerEnvValue(containerEnv, key) {
  if (!Array.isArray(containerEnv)) return undefined;
  const entry = containerEnv.find((item) => typeof item === "string" && item.startsWith(`${key}=`));
  return entry === undefined ? undefined : entry.slice(key.length + 1);
}

/** Whether the running Auth service refuses TOTP that the config file turns on. */
export function totpDrift(wanted, running) {
  if (!running) return false;
  return (wanted.enroll && !running.enroll) || (wanted.verify && !running.verify);
}

/**
 * Whether `supabase/config.toml` closes sign-ups (`[auth] enable_signup`),
 * as the desktop app's local instance does (MIN-1163).
 */
export function configuredSignupsClosed(configText) {
  const lines = configText.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "[auth]");
  if (start < 0) return false;
  for (const line of lines.slice(start + 1)) {
    if (/^\s*\[/.test(line)) break;
    const match = /^\s*enable_signup\s*=\s*(true|false)\b/.exec(line);
    if (match) return match[1] === "false";
  }
  return false;
}

/** Whether a running Auth container accepts sign-ups that the config file closes. */
export function signupDrift(closed, containerEnv) {
  if (!closed) return false;
  const disabled = containerEnvValue(containerEnv, "GOTRUE_DISABLE_SIGNUP");
  return disabled !== undefined && disabled !== "true";
}

function localProjectId(configText) {
  return /^\s*project_id\s*=\s*"([^"]+)"/m.exec(configText)?.[1] ?? null;
}

/** The local Auth container the CLI names after `project_id`. */
export function localAuthContainer(configText) {
  const projectId = localProjectId(configText);
  return projectId ? `supabase_auth_${projectId}` : null;
}

/**
 * The running Auth container's environment. It holds the stack's secrets:
 * callers read only the entries they compare and never print them.
 */
function inspectContainerEnv(container) {
  const result = spawnSync("docker", ["inspect", "--format", "{{json .Config.Env}}", container], {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  if (result.error || result.status !== 0) return null;
  try {
    return JSON.parse(result.stdout);
  } catch {
    return null;
  }
}

/**
 * The published ports of the project's running containers, by container
 * name, or null when Docker does not answer.
 */
function inspectPublishedPorts(projectId) {
  const list = spawnSync("docker", ["ps", "-q", "--filter", `label=com.supabase.cli.project=${projectId}`], {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  if (list.error || list.status !== 0) return null;
  const ids = list.stdout.split(/\s+/).filter(Boolean);
  if (ids.length === 0) return {};
  const inspected = spawnSync("docker", ["inspect", "--format", "{{json .Name}} {{json .NetworkSettings.Ports}}", ...ids], {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  if (inspected.error || inspected.status !== 0) return null;
  const ports = {};
  for (const line of inspected.stdout.split(/\r?\n/).filter(Boolean)) {
    const space = line.indexOf(" ");
    try {
      ports[JSON.parse(line.slice(0, space)).replace(/^\//, "")] = JSON.parse(line.slice(space + 1));
    } catch {
      return null;
    }
  }
  return ports;
}

/** `container (address:port, …)` for each container published beyond the loopback. */
export function exposedContainers(portsByContainer) {
  if (!portsByContainer) return [];
  return Object.entries(portsByContainer)
    .map(([name, ports]) => [name, exposedBindings(ports)])
    .filter(([, exposed]) => exposed.length > 0)
    .map(([name, exposed]) => `${name} (${exposed.join(", ")})`);
}

/**
 * `supabase start` leaves an already running stack as it is, so a stack
 * started before a setting changed keeps the old one. Four settings are
 * checked against the running containers:
 *
 * - TOTP (MIN-857): an installation started before `[auth.mfa.totp]` was added
 *   refuses TOTP enrollment, and with it the admin dashboard;
 * - sign-ups (MIN-1163): the desktop app's local instance, started before its
 *   configuration closed them, would let anyone create an account;
 * - the installation's JWT secret (MIN-1142): a stack started with the CLI's
 *   public secret keeps accepting keys anyone can sign;
 * - the published ports (MIN-1142, MIN-1162): a stack published beyond the
 *   loopback answers the local network.
 *
 * The stack is stopped and started again, once, only when that can change
 * something: a setting the running containers miss, or ports that the
 * loopback `docker` wrapper or proxy (`loopbackPublish`) will publish on
 * 127.0.0.1 when the CLI creates the containers again. Ports still published
 * beyond the loopback after that fail the bootstrap: the database must not
 * answer the network. Without the wrapper or proxy (no Docker command on PATH, or a
 * Docker endpoint the Windows proxy cannot reach) they are reported, and the
 * stack keeps running as it is rather than restarting for nothing.
 *
 * `supabase stop` without `--no-backup` keeps the data in its Docker volumes.
 */
export function reconcileLocalStack({
  startArgs,
  dryRun = false,
  configText = readFileSync(CONFIG_FILE, "utf8"),
  jwtSecret = null,
  env = {},
  loopbackPublish = false,
  inspectEnv = inspectContainerEnv,
  inspectPorts = inspectPublishedPorts,
  exec = run,
  log = console.log,
}) {
  if (dryRun) return "skipped";
  const reasons = [];
  const container = localAuthContainer(configText);
  const authEnv = container ? inspectEnv(container) : null;
  if (!Array.isArray(authEnv)) {
    log("→ the local Auth settings could not be read; two-factor authentication and the installation's keys were not checked.");
  } else {
    if (totpDrift(configuredTotp(configText), runningTotp(authEnv))) {
      reasons.push("refuses TOTP two-factor authentication, which supabase/config.toml turns on");
    }
    if (signupDrift(configuredSignupsClosed(configText), authEnv)) {
      reasons.push("accepts sign-ups, which supabase/config.toml closes");
    }
    const runningSecret = containerEnvValue(authEnv, "GOTRUE_JWT_SECRET");
    if (jwtSecret && runningSecret !== undefined && runningSecret !== jwtSecret) {
      reasons.push("still signs with a JWT secret that is not this installation's");
    }
  }
  const projectId = localProjectId(configText);
  const exposed = projectId ? exposedContainers(inspectPorts(projectId)) : [];
  if (exposed.length > 0 && loopbackPublish) reasons.push(`publishes ports beyond this computer: ${exposed.join("; ")}`);
  if (reasons.length === 0) {
    if (exposed.length > 0) {
      log(`⚠ the local Supabase stack publishes ports beyond this computer: ${exposed.join("; ")}. Block these ports in the firewall.`);
      return "exposed";
    }
    return Array.isArray(authEnv) ? "current" : "unknown";
  }
  log(
    `→ the running local Supabase stack ${reasons.join(", and ")}. ` +
      "Restarting it to apply this installation's settings; the data stays in its Docker volumes."
  );
  exec("supabase", ["stop"], { env });
  exec("supabase", startArgs, { env });
  const stillExposed = projectId ? exposedContainers(inspectPorts(projectId)) : [];
  if (stillExposed.length > 0) {
    const message = `the local Supabase stack still publishes ports beyond this computer: ${stillExposed.join("; ")}.`;
    if (loopbackPublish) {
      // Stopped rather than left answering the network; the data stays in its volumes.
      exec("supabase", ["stop"], { env });
      fail(`${message} Docker did not publish them on ${LOOPBACK_ADDRESS}, so the stack was stopped. ${kitProblem("localStackExposed")}`);
    }
    log(`⚠ ${message} Block these ports in the firewall.`);
  }
  return "restarted";
}

/** Whether `file` is a file this account may run. */
function isExecutableFile(file) {
  try {
    accessSync(file, fsConstants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

/** The first `name` on `pathValue` this account may run, skipping `skip`; null when there is none. */
export function findExecutable(name, pathValue, { skip = null, isExecutable = isExecutableFile } = {}) {
  for (const folder of (pathValue ?? "").split(delimiter)) {
    // A relative entry would resolve against the working folder.
    if (!folder || !isAbsolute(folder) || folder === skip) continue;
    const candidate = join(folder, name);
    if (isExecutable(candidate)) return candidate;
  }
  return null;
}

/**
 * The Docker engine the `docker` command talks to, in `DOCKER_HOST` syntax:
 * `DOCKER_HOST` itself, else the endpoint of the current Docker context.
 * Null when neither can be read.
 */
export function currentDockerHost({ env = process.env, spawn = spawnSync } = {}) {
  if (env.DOCKER_HOST) return env.DOCKER_HOST;
  const result = spawn("docker", ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"], {
    encoding: "utf8",
    env,
  });
  const host = result.status === 0 ? String(result.stdout ?? "").trim() : "";
  return host || null;
}

/**
 * Makes the containers the Supabase CLI creates during one run publish their
 * ports on the loopback only:
 *
 * - macOS and Linux (MIN-1162): the loopback `docker` wrapper
 *   (`loopbackDockerWrapper`) in a private folder first on PATH;
 * - Windows (MIN-1174), where the CLI only starts `docker.exe`: the Docker API
 *   proxy of `scripts/docker-loopback-proxy.mjs`, on a named pipe the CLI
 *   reaches through `DOCKER_HOST`.
 *
 * Returns the environment to give the CLI and `dispose`, which removes the
 * wrapper or stops the proxy; null without a Docker command on PATH, or on
 * Windows with a Docker endpoint that is neither a named pipe nor a socket.
 */
export async function prepareLoopbackDocker({
  platform = process.platform,
  pathValue = process.env.PATH,
  dryRun = false,
  isExecutable = isExecutableFile,
  directory = () => mkdtempSync(join(tmpdir(), "minddy-docker-")),
  dockerHost = () => currentDockerHost(),
  startProxy = startLoopbackDockerProxy,
} = {}) {
  if (dryRun) return null;
  if (platform === "win32") {
    const upstream = dockerSocketPath(dockerHost());
    if (!upstream) return null;
    const endpoint = proxyEndpoint(platform);
    const proxy = await startProxy({ upstream, socketPath: endpoint.socketPath });
    return { env: { DOCKER_HOST: endpoint.dockerHost }, dispose: () => proxy.stop() };
  }
  const realDocker = findExecutable("docker", pathValue, { isExecutable });
  if (!realDocker) return null;
  const folder = directory();
  writeFileSync(join(folder, "docker"), loopbackDockerWrapper(realDocker), { mode: 0o700 });
  return {
    env: { PATH: [folder, pathValue].filter(Boolean).join(delimiter) },
    dispose: () => rmSync(folder, { recursive: true, force: true }),
  };
}

/**
 * Gives `.env.local` this installation's own stack secrets and the loopback
 * network (`scripts/local-supabase-secrets.mjs`), before the CLI reads them.
 */
export function prepareLocalStackSecrets(envFile, { dryRun = false, log = console.log } = {}) {
  const existed = existsSync(envFile);
  const before = existed ? readFileSync(envFile, "utf8") : "";
  const update = withLocalSupabaseSecrets(before);
  if (update.text !== before && !dryRun) {
    const text = existed ? update.text : `# Generated by pnpm bootstrap:supabase — do not commit.\n${update.text}`;
    if (existed) chmodSync(envFile, 0o600);
    writeFileSync(envFile, text, { mode: 0o600 });
  }
  if (update.rotated) {
    log(
      "→ this installation now has its own Supabase keys instead of the CLI's public ones. " +
        "Accounts signed in before must sign in again."
    );
  }
  return update;
}

/**
 * Creates the loopback network the stack starts in, or replaces one of the
 * same name that publishes ports on every interface. A network named by
 * hand (`SUPABASE_NETWORK_ID`) is left as it is.
 */
export function ensureLoopbackNetwork(networkId, { dryRun = false, exec = run, inspect = inspectNetworkOptions, log = console.log } = {}) {
  if (networkId !== LOCAL_NETWORK_ID) {
    log(`→ SUPABASE_NETWORK_ID names ${networkId}: its published ports are checked once the stack runs.`);
    return "custom";
  }
  if (dryRun) {
    exec("docker", loopbackNetworkCreateArgs(networkId), { dryRun });
    return "skipped";
  }
  const options = inspect(networkId);
  if (options === undefined) {
    exec("docker", loopbackNetworkCreateArgs(networkId));
    return "created";
  }
  if (networkBindsLoopback(options)) return "current";
  try {
    exec("docker", ["network", "rm", networkId]);
  } catch {
    fail(
      `the Docker network ${networkId} publishes ports on every interface and is in use. ` +
        "Run `supabase stop`, then start minddy again."
    );
  }
  exec("docker", loopbackNetworkCreateArgs(networkId));
  return "replaced";
}

/** A network's driver options, or undefined when it does not exist. */
function inspectNetworkOptions(networkId) {
  const result = spawnSync("docker", ["network", "inspect", "--format", "{{json .Options}}", networkId], {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  if (result.error || result.status !== 0) return undefined;
  try {
    return JSON.parse(result.stdout) ?? {};
  } catch {
    return {};
  }
}

function remoteAppValues(env = process.env) {
  const required = [
    "MINDDY_PUBLIC_SUPABASE_URL",
    "MINDDY_PUBLIC_SUPABASE_ANON_KEY",
    "MINDDY_PUBLIC_APP_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
  ];
  const missing = required.filter((key) => !env[key]?.trim());
  if (missing.length > 0) {
    fail(
      `${missing.join(", ")} is missing from the selected environment. These values come from the ` +
        "self-hosted Supabase stack; they cannot be derived from the PostgreSQL URL."
    );
  }
  return Object.fromEntries(required.map((key) => [key, env[key].trim()]));
}

async function reconcileAndVerify({ dbUrl, appValues, dryRun, local }) {
  // In this process rather than as child scripts: the desktop app runs the
  // bootstrap in an Electron utility process (MIN-1147), whose executable is
  // not a plain Node. The URLs and the service key never reach a command line.
  const options = {
    supabaseUrl: appValues.MINDDY_PUBLIC_SUPABASE_URL,
    serviceRoleKey: appValues.SUPABASE_SERVICE_ROLE_KEY,
    ...(local ? { local: true } : { dbUrl }),
    dryRun,
  };
  await reconcileBuckets(options);
  await verifyInstance(options);
}

/**
 * MIN-1147: starts the local stack alone, without applying migrations. The
 * desktop app's restore starts a new, empty database this way, then loads the
 * archive into it, which applies the migrations the archive was made with.
 */
export async function startStack(argv = []) {
  const options = parseArgs(argv);
  const { secrets } = prepareLocalStackSecrets(options.envFile, { dryRun: options.dryRun });
  const loopback = await prepareLoopbackDocker({ dryRun: options.dryRun });
  const stackEnv = { ...Object.fromEntries(LOCAL_STACK_KEYS.map((key) => [key, secrets[key]])), ...loopback?.env };
  try {
    ensureLoopbackNetwork(stackEnv[NETWORK_ID_KEY], { dryRun: options.dryRun });
    const startArgs = ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")];
    run("supabase", startArgs, { dryRun: options.dryRun, env: stackEnv });
    reconcileLocalStack({
      startArgs,
      dryRun: options.dryRun,
      jwtSecret: secrets[JWT_SECRET_KEY],
      env: stackEnv,
      loopbackPublish: Boolean(loopback),
    });
  } finally {
    await loopback?.dispose();
  }
  console.log("✓ Supabase stack started.");
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(help());
    return;
  }

  const existing = existsSync(options.envFile)
    ? parseEnvironment(readFileSync(options.envFile, "utf8"))
    : {};
  const encryption = encryptionEnvironment(existing, options.encryption, { readOnly: options.existingEnv });

  const migrations = listMigrations();
  console.log(`→ ${migrations.length} migrations validated, from ${migrations[0]} to ${migrations.at(-1)}.`);
  // Remote mode applies migrations itself (MIN-1144): only the local stack
  // still needs the Supabase CLI.
  if (options.local) run("supabase", ["--version"], { dryRun: options.dryRun });

  let dbUrl;
  let appValues;
  let localEnv;
  if (options.local) {
    // The CLI downloads and checks services through Docker. Checking it before
    // `supabase start` avoids the vague “Cannot connect to Docker daemon”.
    run("docker", ["info"], { dryRun: options.dryRun });
    // MIN-1142: the installation's own keys and the loopback network, given
    // to every CLI command explicitly as well as through `.env.local`.
    const { secrets } = prepareLocalStackSecrets(options.envFile, { dryRun: options.dryRun });
    const stackEnv = Object.fromEntries(LOCAL_STACK_KEYS.map((key) => [key, secrets[key]]));
    if (options.start) {
      ensureLoopbackNetwork(stackEnv[NETWORK_ID_KEY], { dryRun: options.dryRun });
      const startArgs = options.minimal
        ? ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")]
        : ["start"];
      // MIN-1162: the containers this start creates publish on the loopback.
      const loopback = await prepareLoopbackDocker({ dryRun: options.dryRun });
      const startEnv = { ...stackEnv, ...loopback?.env };
      try {
        run("supabase", startArgs, { dryRun: options.dryRun, env: startEnv });
        reconcileLocalStack({
          startArgs,
          dryRun: options.dryRun,
          jwtSecret: secrets[JWT_SECRET_KEY],
          env: startEnv,
          loopbackPublish: Boolean(loopback),
        });
      } finally {
        await loopback?.dispose();
      }
    }
    const status = readLocalStatus({ dryRun: options.dryRun, env: stackEnv });
    if (!options.dryRun && (status.ANON_KEY !== secrets[ANON_KEY] || status.SERVICE_ROLE_KEY !== secrets[SERVICE_ROLE_KEY])) {
      fail(
        "the Supabase CLI did not apply this installation's keys (SUPABASE_AUTH_* in .env.local) and would " +
          "fall back to its public ones. Update the Supabase CLI, then try again."
      );
    }
    localEnv = stackEnv;
    dbUrl = status.DB_URL;
    appValues = {
      MINDDY_PUBLIC_SUPABASE_URL: status.API_URL,
      MINDDY_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
      MINDDY_PUBLIC_APP_URL: options.appUrl,
      SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
    };
  } else {
    dbUrl = options.dbUrl;
    appValues = remoteAppValues(options.existingEnv ? parseEnvironment(readFileSync(options.envFile, "utf8")) : process.env);
  }

  const generated = { ...appValues, ...generatedSecrets(options.capabilities), ...encryption };
  if (options.existingEnv) {
    console.log("→ existing deployment environment read without modification.");
  } else if (options.dryRun) {
    console.log(`→ would complete ${basename(options.envFile)} without replacing existing values.`);
  } else {
    const added = appendMissingEnv(options.envFile, generated);
    console.log(added.length === 0 ? `→ ${basename(options.envFile)} is already complete.` : `→ ${basename(options.envFile)} completed: ${added.join(", ")}.`);
  }

  if (options.local) run("supabase", ["db", "push", "--local", "--yes"], { dryRun: options.dryRun, env: localEnv });
  else migrate({ database: psqlDatabase({ dbUrl }), directory: MIGRATIONS_DIR, dryRun: options.dryRun });
  await reconcileAndVerify({ dbUrl, appValues: { ...appValues, ...(options.supabaseUrl ? { MINDDY_PUBLIC_SUPABASE_URL: options.supabaseUrl } : {}) }, dryRun: options.dryRun, local: options.local });
  console.log("✓ Supabase instance ready: migrations, storage, initial values, and prerequisites verified.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
