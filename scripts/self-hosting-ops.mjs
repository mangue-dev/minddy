#!/usr/bin/env node
/**
 * MIN-1144: entry point of the minddy-ops image, the operations tooling of a
 * self-hosted server. `minddyctl` on the host runs it with `docker run` for
 * the installation and with `docker compose run --rm ops` afterwards.
 *
 * The image has Node, psql, the migrations and the pinned official Supabase
 * files, but never the Docker socket: every step that needs Docker (starting
 * the stack, compiling the Edge Functions bundle) stays in minddyctl.
 */
import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { main as bootstrapMain } from "./bootstrap-supabase.mjs";
import { main as doctorMain } from "./self-hosting-doctor.mjs";
import {
  appEnvironmentPath,
  DEFAULT_ENV_FILE,
  installHooks,
  main as installMain,
  OPS_SUPABASE_DIR,
  parseEnvironment,
  writeAppEnvironment,
} from "./self-hosting-install.mjs";
import { migrate, psqlDatabase } from "./self-hosting-migrate.mjs";
import { finishFunctionsBundle, stageFunctionsBundle } from "./prepare-self-hosted-functions.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** The pinned official Supabase checkout copied into the image at build time. */
export const OFFICIAL_SUPABASE_SOURCE = process.env.MINDDY_OFFICIAL_SUPABASE_DIR || join(ROOT, "supabase-official");
/** Inside the image, the database and the gateway answer on the maintenance network. */
export const MAINTENANCE_HOST = "database-access";
/** Where minddyctl reads its settings: simple KEY=value lines, never sourced. */
export const CTL_CONFIG_NAME = "minddyctl.conf";

export function fail(message) {
  throw new Error(`minddy-ops: ${message}`);
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function compatibilityEntry(root = ROOT) {
  const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
  const matrix = JSON.parse(readFileSync(join(root, "deploy/self-hosted/compatibility.json"), "utf8"));
  const entry = matrix.entries.find((candidate) => candidate.minddyRelease === version);
  if (!entry) fail(`release ${version} has no compatibility row.`);
  return entry;
}

/**
 * Copies the pinned official Supabase files to the full profile's directory,
 * once. An existing directory is kept: its `volumes/` holds the database and
 * Storage data. It must carry this release's pinned Compose file.
 */
export function ensureOfficialSupabase(target, { source = OFFICIAL_SUPABASE_SOURCE, root = ROOT, log = console.log } = {}) {
  const pinned = compatibilityEntry(root).supabase.completeOfficial;
  const compose = join(target, "docker/docker-compose.yml");
  if (existsSync(compose)) {
    if (sha256(readFileSync(compose)) !== pinned.dockerComposeSha256) {
      fail(`${compose} is not the official Supabase ${pinned.release} Compose file this release pins. It was not changed.`);
    }
    log(`→ official Supabase ${pinned.release} files already in ${target}.`);
    return "current";
  }
  const sourceCompose = join(source, "docker/docker-compose.yml");
  if (!existsSync(sourceCompose) || sha256(readFileSync(sourceCompose)) !== pinned.dockerComposeSha256) {
    fail("the official Supabase files in this image do not match the compatibility pin.");
  }
  log(`→ copy the official Supabase ${pinned.release} files to ${target}.`);
  cpSync(join(source, "docker"), join(target, "docker"), { recursive: true });
  return "copied";
}

/** Settings minddyctl reads; values are validated so a shell can parse them without eval. */
export function renderCtlConfig({ mode, envFile, deployDir, supabaseDir }) {
  const lines = { MINDDY_MODE: mode, MINDDY_ENV_FILE: envFile, MINDDY_DEPLOY_DIR: deployDir };
  if (mode === "full") lines.MINDDY_SUPABASE_DIR = supabaseDir;
  if (!["managed", "full"].includes(mode)) fail("mode must be managed or full.");
  for (const [key, value] of Object.entries(lines)) {
    if (key !== "MINDDY_MODE" && !/^\/[A-Za-z0-9._/-]+$/.test(value ?? "")) {
      fail(`${key} must be an absolute path made of letters, digits, dots, dashes, underscores and slashes.`);
    }
  }
  return `# Written by minddy-ops for minddyctl. Edit with care: plain KEY=value lines.\n${
    Object.entries(lines).map(([key, value]) => `${key}=${value}`).join("\n")
  }\n`;
}

export function writeCtlConfig(settings, { configDir = dirname(settings.envFile) } = {}) {
  const file = join(configDir, CTL_CONFIG_NAME);
  const temporary = `${file}.tmp`;
  writeFileSync(temporary, renderCtlConfig(settings), { encoding: "utf8", mode: 0o600 });
  renameSync(temporary, file);
  return file;
}

/** The database and maintenance URLs from inside the image, by profile. */
export function maintenanceUrls(values, mode) {
  if (mode === "full") {
    if (!values.POSTGRES_PASSWORD) fail("POSTGRES_PASSWORD is missing from the deployment file.");
    return {
      dbUrl: `postgresql://postgres:${encodeURIComponent(values.POSTGRES_PASSWORD)}@${MAINTENANCE_HOST}:5432/postgres`,
      apiUrl: `http://${MAINTENANCE_HOST}:8000`,
    };
  }
  if (!values.MINDDY_DB_URL) {
    fail("MINDDY_DB_URL is missing from the deployment file: add the PostgreSQL URL of the Supabase project (managed profile).");
  }
  return { dbUrl: values.MINDDY_DB_URL, apiUrl: values.MINDDY_PUBLIC_SUPABASE_URL };
}

function context(env = process.env) {
  const envFile = env.MINDDY_ENV_FILE || DEFAULT_ENV_FILE;
  const mode = env.MINDDY_MODE;
  if (mode && !["managed", "full"].includes(mode)) fail("MINDDY_MODE must be managed or full.");
  return { envFile, mode, deployDir: env.MINDDY_DEPLOY_DIR };
}

function readValues(envFile) {
  if (!existsSync(envFile)) fail(`${envFile} is missing. Run minddyctl install first.`);
  return parseEnvironment(readFileSync(envFile, "utf8"));
}

function withMaintenanceEnvironment(urls, run) {
  const previous = { db: process.env.MINDDY_DB_URL, api: process.env.MINDDY_MAINTENANCE_API_URL };
  process.env.MINDDY_DB_URL = urls.dbUrl;
  process.env.MINDDY_MAINTENANCE_API_URL = urls.apiUrl;
  const restore = () => {
    if (previous.db === undefined) delete process.env.MINDDY_DB_URL; else process.env.MINDDY_DB_URL = previous.db;
    if (previous.api === undefined) delete process.env.MINDDY_MAINTENANCE_API_URL; else process.env.MINDDY_MAINTENANCE_API_URL = previous.api;
  };
  return Promise.resolve().then(run).finally(restore);
}

export const COMMANDS = {
  async install(args, ctx) {
    installHooks.beforeFullTemplate = (options) => ensureOfficialSupabase(options.supabaseDir);
    const result = await installMain([
      "--ops", "--env-file", ctx.envFile,
      ...(ctx.deployDir ? ["--deploy-dir", ctx.deployDir] : []),
      ...args,
    ]);
    if (!result) return;
    const { options } = result;
    const file = writeCtlConfig({ mode: options.mode, envFile: options.envFile, deployDir: options.deployDir, supabaseDir: options.supabaseDir });
    console.log(`→ minddyctl settings written to ${file}.`);
  },

  /** Takes over an installation made from a clone of the repository, without reinstalling. */
  async adopt(args, ctx) {
    let supabaseDir;
    let mode = ctx.mode;
    for (let index = 0; index < args.length; index += 1) {
      if (args[index] === "--supabase-dir") supabaseDir = resolve(args[++index] ?? "");
      else if (args[index] === "--mode") mode = args[++index];
      else fail(`unknown adopt option: ${args[index]}.`);
    }
    if (!["managed", "full"].includes(mode)) fail("adopt needs --mode managed or full.");
    const values = readValues(ctx.envFile);
    for (const key of ["MINDDY_PUBLIC_APP_URL", "MINDDY_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "MINDDY_DATA_ROOT_KEY"]) {
      if (!values[key]) fail(`${key} is missing from ${ctx.envFile}; adopt keeps the file as it is and cannot complete it.`);
    }
    if (mode === "full") {
      if (!supabaseDir) fail("adopt --mode full needs --supabase-dir: the folder of the official Supabase checkout whose volumes hold the data.");
      if (!existsSync(join(supabaseDir, "docker/docker-compose.yml"))) fail(`${supabaseDir}/docker/docker-compose.yml is missing.`);
      if (!existsSync(join(supabaseDir, "docker/volumes/db/data"))) {
        console.log(`! ${supabaseDir}/docker/volumes/db/data does not exist: check that this folder holds the existing database before starting.`);
      }
    } else if (!values.MINDDY_DB_URL) {
      console.log("! MINDDY_DB_URL is not in the deployment file: add it before minddyctl migrate (managed profile).");
    }
    if (!ctx.deployDir) fail("MINDDY_DEPLOY_DIR is not set.");
    writeAppEnvironment(ctx.envFile);
    const file = writeCtlConfig({ mode, envFile: ctx.envFile, deployDir: ctx.deployDir, supabaseDir });
    console.log(`✓ minddyctl now manages this installation (${file}). The deployment file and the data were not changed.`);
    if (values.MINDDY_DEPLOY_DIR !== ctx.deployDir) {
      console.log(`→ minddyctl mounts the release files from ${ctx.deployDir}; MINDDY_DEPLOY_DIR in ${ctx.envFile} (${values.MINDDY_DEPLOY_DIR || "unset"}) only applies to Compose run by hand.`);
    }
  },

  async "render-env"(_args, ctx) {
    readValues(ctx.envFile);
    writeAppEnvironment(ctx.envFile);
  },

  async migrate(args, ctx) {
    const values = readValues(ctx.envFile);
    const { dbUrl } = maintenanceUrls(values, ctx.mode);
    const status = args.includes("--status");
    const database = psqlDatabase({ dbUrl });
    if (status) {
      const { listMigrationFiles } = await import("./self-hosting-migrate.mjs");
      const applied = new Set(database.appliedVersions());
      for (const migration of listMigrationFiles()) console.log(`${applied.has(migration.version) ? "applied" : "pending"}  ${migration.file}`);
      return;
    }
    for (const arg of args) if (!["--dry-run", "--include-all"].includes(arg)) fail(`unknown migrate option: ${arg}.`);
    migrate({ database, dryRun: args.includes("--dry-run"), includeAll: args.includes("--include-all") });
  },

  /** Migrations, Storage buckets and the database checks, as the source installer runs them. */
  async bootstrap(args, ctx) {
    const values = readValues(ctx.envFile);
    const urls = maintenanceUrls(values, ctx.mode);
    await bootstrapMain([
      "--db-url", urls.dbUrl, "--env-file", ctx.envFile, "--existing-env", "--enable", "scheduler",
      ...(ctx.mode === "full" ? ["--supabase-url", urls.apiUrl] : []),
      ...args,
    ]);
  },

  async doctor(args, ctx) {
    const values = readValues(ctx.envFile);
    const urls = ctx.mode ? maintenanceUrls(values, ctx.mode) : {};
    await withMaintenanceEnvironment(urls, () => doctorMain([
      "--env-file", ctx.envFile,
      ...(ctx.deployDir ? ["--deploy-dir", ctx.deployDir] : []),
      ...(ctx.mode ? ["--mode", ctx.mode] : []),
      ...args,
    ]));
  },

  /** Stages the Edge Functions inputs; minddyctl compiles them with Docker on the host. */
  async "functions-stage"(args) {
    const [staging, supabaseDir = OPS_SUPABASE_DIR] = args;
    if (!staging) fail("functions-stage needs a staging folder.");
    const staged = stageFunctionsBundle({ supabaseDir, staging: resolve(staging) });
    // minddyctl reads this one line.
    console.log(`image=${staged.image}`);
  },

  async "functions-finish"(args, ctx) {
    const [staging] = args;
    if (!staging) fail("functions-finish needs the staging folder.");
    console.log(`→ Edge Functions bundle written to ${finishFunctionsBundle({ staging: resolve(staging), envFile: ctx.envFile })}.`);
  },

  async version() {
    const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    console.log(version);
  },
};

export function help() {
  return `Usage: minddy-ops <command> [options]

Operations tooling of a self-hosted minddy server, run by minddyctl.

Commands:
  install [options]        Ask three questions and write the configuration.
  adopt --mode managed|full [--supabase-dir <dir>]
                           Take over an installation made from a source clone.
  render-env               Rewrite the application's environment file.
  migrate [--status|--dry-run|--include-all]
                           Apply pending database migrations.
  bootstrap                Migrations, Storage buckets and database checks.
  doctor [options]         Read-only diagnosis.
  functions-stage <dir> [supabase-dir]
  functions-finish <dir>   Edge Functions bundle steps around the host compiler.
  version                  Print the release.

Environment: MINDDY_ENV_FILE (default /etc/minddy/minddy.env), MINDDY_MODE,
MINDDY_DEPLOY_DIR. The application file is ${appEnvironmentPath("<env file>")}.`;
}

export async function main(argv = process.argv.slice(2)) {
  const [command, ...args] = argv;
  if (!command || command === "--help" || command === "-h" || command === "help") return console.log(help());
  const run = COMMANDS[command];
  if (!run) fail(`unknown command: ${command}. See --help.`);
  await run(args, context());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
