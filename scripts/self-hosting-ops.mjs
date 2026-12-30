#!/usr/bin/env node
/**
 * MIN-1144: entry point of the minddy-ops image, the operations tooling of a
 * self-hosted server. `minddyctl` on the host runs it with `docker run` for
 * the installation and with `docker compose run --rm ops` afterwards.
 *
 * The image has Node, psql, the migrations and the pinned official Supabase
 * files, but never the Docker socket: every step that needs Docker (starting
 * and stopping the stack) stays in minddyctl.
 */
import { copyFileSync, cpSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { main as bootstrapMain } from "./bootstrap-supabase.mjs";
import { main as doctorMain } from "./self-hosting-doctor.mjs";
import {
  appEnvironmentPath,
  DEFAULT_ENV_FILE,
  ensureSigningKeys,
  installHooks,
  main as installMain,
  OPS_SUPABASE_DIR,
  parseEnvironment,
  retireSigningKey,
  rotateSigningKey,
  writeAppEnvironment,
} from "./self-hosting-install.mjs";
import { listMigrationFiles, migrate, psqlDatabase, statusLines } from "./self-hosting-migrate.mjs";
import {
  assertRestorable, createBackup, formatBytes, openArchive, pruneArchives, readPassphrase, remoteSettings,
  restoreDatabase, uploadArchive, verifyDatabase, writeJsonAtomic,
} from "./self-hosting-backup.mjs";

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

function compareReleases(left, right) {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

/**
 * Whether the release `to` may update an instance running `from` (MIN-853),
 * from `to`'s own compatibility table: one published release at a time, and,
 * in the complete profile, never across a change of the official Supabase
 * release, which moves the database files by hand. Returns the reason to
 * refuse, or null.
 */
export function updateRefusal(entries, { from, to, mode }) {
  const releases = entries.map((entry) => entry.minddyRelease).sort(compareReleases);
  const toIndex = releases.indexOf(to);
  if (toIndex === -1) return `minddy ${to} has no row in its own compatibility table.`;
  const fromIndex = releases.indexOf(from);
  if (fromIndex === -1) return `minddy ${from} is not a published release that ${to} knows. Nothing was changed.`;
  if (fromIndex >= toIndex) return `minddy ${from} is not older than ${to}. Nothing was changed.`;
  if (fromIndex + 1 !== toIndex) {
    const next = releases[fromIndex + 1];
    return `minddy moves one release at a time: update to ${next} first (sudo minddyctl update --to ${next}). Nothing was changed.`;
  }
  if (mode === "full") {
    const row = (release) => entries.find((entry) => entry.minddyRelease === release);
    const before = row(from).supabase?.completeOfficial?.release;
    const after = row(to).supabase?.completeOfficial?.release;
    if (before && after && before !== after) {
      return `minddy ${to} moves the official Supabase files from ${before} to ${after}, which minddyctl update does not do yet. Follow https://www.minddy.app/docs/update-an-instance#supabase-release. Nothing was changed.`;
    }
  }
  return null;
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

/** The PostgreSQL superuser of the complete profile, for backups and restores (MIN-1145). */
export function superuserUrl(values) {
  if (process.env.MINDDY_BACKUP_DB_URL) return process.env.MINDDY_BACKUP_DB_URL;
  if (!values.POSTGRES_PASSWORD) fail("POSTGRES_PASSWORD is missing from the deployment file.");
  return `postgresql://supabase_admin:${encodeURIComponent(values.POSTGRES_PASSWORD)}@${MAINTENANCE_HOST}:5432/postgres`;
}

/** Backup settings: /etc/minddy/backup.env, every key optional. */
export function backupSettings(configDir) {
  const file = join(configDir, "backup.env");
  const values = existsSync(file) ? parseEnvironment(readFileSync(file, "utf8")) : {};
  const count = (key, fallback) => {
    const value = values[key] === undefined || values[key] === "" ? fallback : Number(values[key]);
    if (!Number.isSafeInteger(value) || value < 0 || value > 1000) fail(`${key} in ${file} must be a whole number.`);
    return value;
  };
  return {
    values,
    keepDaily: count("MINDDY_BACKUP_KEEP_DAILY", 7),
    keepWeekly: count("MINDDY_BACKUP_KEEP_WEEKLY", 4),
    remote: remoteSettings(values),
  };
}

function option(args, name) {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) fail(`${name} expects a value.`);
  return value;
}

function assertOptions(args, allowed, flags = []) {
  for (let index = 0; index < args.length; index += 1) {
    if (flags.includes(args[index])) continue;
    if (allowed.includes(args[index])) { index += 1; continue; }
    if (index === 0 && !args[index].startsWith("--")) continue;
    fail(`unknown option: ${args[index]}.`);
  }
}

function ownRelease(root = ROOT) {
  return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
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

/**
 * Whether this deployment accepts a database ahead of its release. The preview
 * database receives migrations from branches before they merge, so another
 * merge to `main` deploys a release that does not ship them yet. Everywhere
 * else, such a database was migrated by a newer release: refuse it.
 */
export function acceptsMigrationsAhead(values) {
  return values.MINDDY_APP_ENV?.trim() === "preview";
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

  /**
   * Runs before every start and update. In the complete profile it also adds
   * the session signing keys to a deployment file made before they existed;
   * a rollback puts back the file saved before the update, without them.
   */
  async "render-env"(_args, ctx) {
    readValues(ctx.envFile);
    if (ctx.mode === "full") ensureSigningKeys(ctx.envFile);
    writeAppEnvironment(ctx.envFile);
  },

  /** Run by minddyctl signing-key, which then restarts the services that read the keys. */
  async "signing-key"(args, ctx) {
    if (ctx.mode !== "full") fail("the session signing key belongs to the complete profile.");
    readValues(ctx.envFile);
    if (args.length === 1 && args[0] === "rotate") rotateSigningKey(ctx.envFile);
    else if (args.length === 1 && args[0] === "retire") retireSigningKey(ctx.envFile);
    else fail("signing-key needs rotate or retire.");
  },

  async migrate(args, ctx) {
    const values = readValues(ctx.envFile);
    const { dbUrl } = maintenanceUrls(values, ctx.mode);
    const status = args.includes("--status");
    const database = psqlDatabase({ dbUrl });
    if (status) {
      for (const line of statusLines(listMigrationFiles(), database.appliedVersions())) console.log(line);
      return;
    }
    for (const arg of args) if (!["--dry-run", "--include-all"].includes(arg)) fail(`unknown migrate option: ${arg}.`);
    migrate({
      database,
      dryRun: args.includes("--dry-run"),
      includeAll: args.includes("--include-all"),
      allowAhead: acceptsMigrationsAhead(values),
    });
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

  /** A hot backup to --output (MIN-1145); its result also goes to --status-file for the administration. */
  async backup(args, ctx) {
    assertOptions(args, ["--output", "--storage", "--status-file", "--passphrase-file", "--run-id"]);
    const startedAt = new Date();
    const configDir = dirname(ctx.envFile);
    const statusFile = option(args, "--status-file");
    // minddyctl looks for its run id to tell a failure reported here from one that stopped the container.
    const status = { operation: "backup", runId: option(args, "--run-id") ?? null, ok: false, startedAt: startedAt.toISOString() };
    try {
      if (!ctx.mode) fail("MINDDY_MODE is not set.");
      const output = option(args, "--output");
      if (!output) fail("backup needs --output.");
      const values = readValues(ctx.envFile);
      const settings = backupSettings(configDir);
      const passphrase = readPassphrase(option(args, "--passphrase-file") ?? join(configDir, "backup.passphrase"));
      const complete = ctx.mode === "full";
      const result = await createBackup({
        output: resolve(output),
        passphrase,
        release: ownRelease(),
        mode: ctx.mode,
        supabaseRelease: complete ? compatibilityEntry().supabase.completeOfficial.release : null,
        configDir,
        envFile: ctx.envFile,
        dbUrl: complete ? superuserUrl(values) : undefined,
        storageDir: complete ? option(args, "--storage") : undefined,
        now: startedAt,
      });
      if (!complete) console.log("! managed profile: the archive holds the configuration and keys. The database and Storage files belong to your Supabase project and its backups.");
      for (const warning of result.warnings) console.log(`! ${warning}`);
      const pruned = pruneArchives(resolve(output), { ...settings, protect: result.name });
      let remote = null;
      if (settings.remote) {
        console.log(`→ copy the archive to ${settings.remote.endpoint}/${settings.remote.bucket}.`);
        remote = { key: await uploadArchive(result.archive, settings.remote), endpoint: settings.remote.endpoint, bucket: settings.remote.bucket };
      }
      Object.assign(status, {
        ok: true, archive: result.name, path: result.archive, bytes: result.bytes, sha256: result.sha256,
        scope: result.manifest.scope, release: result.manifest.release, remote, pruned: pruned.length, warnings: result.warnings,
      });
      console.log(`✓ backup written: ${result.archive} (${formatBytes(result.bytes)}).`);
    } catch (error) {
      status.error = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      const finishedAt = new Date();
      Object.assign(status, { finishedAt: finishedAt.toISOString(), durationSeconds: Math.round((finishedAt - startedAt) / 1000) });
      if (statusFile) writeJsonAtomic(statusFile, status);
    }
  },

  /** Decrypts an archive into --into and checks that this release can restore it. */
  async "backup-open"(args, ctx) {
    assertOptions(args, ["--into", "--passphrase-file"], ["--same-owner"]);
    const [archive] = args;
    const into = option(args, "--into");
    if (!archive || archive.startsWith("--") || !into) fail("backup-open needs <archive> --into <folder>.");
    const passphrase = readPassphrase(option(args, "--passphrase-file") ?? join(dirname(ctx.envFile), "backup.passphrase"));
    const { manifest } = await openArchive({ archive: resolve(archive), passphrase, into: resolve(into), sameOwner: args.includes("--same-owner") });
    assertRestorable(manifest, {
      release: ownRelease(),
      migrations: listMigrationFiles(),
      supabaseRelease: compatibilityEntry().supabase.completeOfficial.release,
    });
    // minddyctl reads these lines.
    console.log(`scope=${manifest.scope}`);
    console.log(`mode=${manifest.mode}`);
  },

  /** Puts the archived configuration back; the current files are kept beside it. */
  async "restore-config"(args, ctx) {
    assertOptions(args, ["--passphrase-file"]);
    const [root] = args;
    if (!root || root.startsWith("--")) fail("restore-config needs the opened archive folder.");
    const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
    const configDir = dirname(ctx.envFile);
    const archived = (file) => join(root, "config", file);
    const suffix = `before-restore-${manifest.id}`;
    if (existsSync(ctx.envFile) && readFileSync(ctx.envFile, "utf8") !== readFileSync(archived("minddy.env"), "utf8")) {
      copyFileSync(ctx.envFile, `${ctx.envFile}.${suffix}`);
      console.log(`→ the current configuration is kept as ${ctx.envFile}.${suffix}.`);
    }
    const temporary = `${ctx.envFile}.restore.tmp`;
    writeFileSync(temporary, readFileSync(archived("minddy.env")), { mode: 0o600 });
    renameSync(temporary, ctx.envFile);
    writeAppEnvironment(ctx.envFile);

    const ctlFile = join(configDir, CTL_CONFIG_NAME);
    const archivedCtl = existsSync(archived(CTL_CONFIG_NAME)) ? parseEnvironment(readFileSync(archived(CTL_CONFIG_NAME), "utf8")) : {};
    const supabaseDir = archivedCtl.MINDDY_SUPABASE_DIR || OPS_SUPABASE_DIR;
    if (existsSync(ctlFile)) {
      const current = parseEnvironment(readFileSync(ctlFile, "utf8"));
      if (current.MINDDY_MODE !== manifest.mode) {
        fail(`this server runs the ${current.MINDDY_MODE} profile and the archive comes from the ${manifest.mode} profile. Nothing else was changed; restore ${ctx.envFile}.${suffix} to undo.`);
      }
    } else {
      if (!ctx.deployDir) fail("MINDDY_DEPLOY_DIR is not set.");
      writeCtlConfig({ mode: manifest.mode, envFile: ctx.envFile, deployDir: ctx.deployDir, supabaseDir }, { configDir });
    }
    for (const file of ["backup.env"]) {
      if (!existsSync(join(configDir, file)) && existsSync(archived(file))) writeFileSync(join(configDir, file), readFileSync(archived(file)), { mode: 0o600 });
    }
    const passphraseFile = option(args, "--passphrase-file");
    const ownPassphrase = join(configDir, "backup.passphrase");
    if (passphraseFile && resolve(passphraseFile) !== ownPassphrase && !existsSync(ownPassphrase)) {
      writeFileSync(ownPassphrase, `${readPassphrase(passphraseFile)}
`, { mode: 0o600 });
      console.log(`→ the archive's passphrase now protects this server's backups (${ownPassphrase}).`);
    }
    if (manifest.mode === "full") ensureOfficialSupabase(parseEnvironment(readFileSync(ctlFile, "utf8")).MINDDY_SUPABASE_DIR || supabaseDir);
    console.log("✓ configuration restored.");
  },

  /** Loads the archived database into the newly started complete profile. */
  async "restore-database"(args, ctx) {
    assertOptions(args, []);
    const [root] = args;
    if (!root) fail("restore-database needs the opened archive folder.");
    if (ctx.mode !== "full") fail("only the complete profile restores a database; a managed profile restores its configuration only.");
    const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
    assertRestorable(manifest, {
      release: ownRelease(),
      migrations: listMigrationFiles(),
      supabaseRelease: compatibilityEntry().supabase.completeOfficial.release,
    });
    const values = readValues(ctx.envFile);
    await restoreDatabase({
      dbUrl: superuserUrl(values),
      migrateUrl: process.env.MINDDY_RESTORE_MIGRATE_URL || maintenanceUrls(values, "full").dbUrl,
      root, manifest, work: "/tmp",
    });
  },

  /** Opens an archive, checks every file and restores its database into a throwaway PostgreSQL. */
  async "backup-verify"(args, ctx) {
    assertOptions(args, ["--work", "--passphrase-file", "--status-file"]);
    const [archive] = args;
    const work = option(args, "--work");
    if (!archive || archive.startsWith("--") || !work) fail("backup-verify needs <archive> --work <folder>.");
    const statusFile = option(args, "--status-file");
    const status = { operation: "verify", ok: false, archive: archive.split("/").at(-1), startedAt: new Date().toISOString() };
    const into = join(resolve(work), "archive");
    try {
      const passphrase = readPassphrase(option(args, "--passphrase-file") ?? join(dirname(ctx.envFile), "backup.passphrase"));
      const { manifest } = await openArchive({ archive: resolve(archive), passphrase, into });
      const values = parseEnvironment(readFileSync(join(into, "config/minddy.env"), "utf8"));
      const problems = [];
      if (values.MINDDY_CONTENT_ENCRYPTION_ENABLED === "true" && !values.MINDDY_DATA_ROOT_KEY) problems.push("the archived configuration has no MINDDY_DATA_ROOT_KEY");
      if (manifest.mode === "full" && !values.JWT_SECRET) problems.push("the archived configuration has no JWT_SECRET");
      console.log(`✓ ${manifest.config.length} configuration files and ${manifest.storage?.files ?? 0} Storage files match the manifest.`);
      if (manifest.database) {
        if (!process.env.MINDDY_VERIFY_DB_URL) fail("MINDDY_VERIFY_DB_URL is not set: minddyctl starts the throwaway database.");
        const report = await verifyDatabase({ dbUrl: process.env.MINDDY_VERIFY_DB_URL, root: into, manifest });
        problems.push(...report.problems);
        console.log(`  ${report.tables} tables, ${report.rows} rows, ${report.keysOpened} data keys opened with the archived root key.`);
        if (report.restoreWarnings > 0) {
          console.log(`! pg_restore reported ${report.restoreWarnings} statements it could not replay outside the instance (privileges, publications). They do not affect the data:`);
          for (const line of report.restoreErrors) console.log(`    ${line}`);
        }
        Object.assign(status, { tables: report.tables, rows: report.rows, keysOpened: report.keysOpened });
      }
      Object.assign(status, { release: manifest.release, createdAt: manifest.createdAt, scope: manifest.scope });
      if (problems.length > 0) fail(`the archive did not pass verification:\n  ${problems.join("\n  ")}`);
      status.ok = true;
      console.log(`✓ ${status.archive} restores: the backup is usable.`);
    } catch (error) {
      status.error = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      rmSync(into, { recursive: true, force: true });
      status.finishedAt = new Date().toISOString();
      if (statusFile) writeJsonAtomic(statusFile, status);
    }
  },

  /** Run by minddyctl update with the new release's image, before anything changes. */
  async "update-check"(args, ctx) {
    assertOptions(args, ["--from"]);
    const from = option(args, "--from");
    if (!from || !/^\d+\.\d+\.\d+$/.test(from)) fail("update-check needs --from <release>.");
    const matrix = JSON.parse(readFileSync(join(ROOT, "deploy/self-hosted/compatibility.json"), "utf8"));
    const refusal = updateRefusal(matrix.entries, { from, to: ownRelease(), mode: ctx.mode });
    if (refusal) fail(refusal);
    console.log(`✓ minddy ${ownRelease()} can follow ${from}.`);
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
  render-env               Rewrite the application's environment file; in the
                           complete profile, add missing session signing keys.
  signing-key rotate|retire
                           Replace the session signing key, or stop accepting
                           the previous one (complete profile).
  migrate [--status|--dry-run|--include-all]
                           Apply pending database migrations.
  bootstrap                Migrations, Storage buckets and database checks.
  backup --output <dir> [--storage <dir>] [--status-file <file>]
                           Write an encrypted archive while the instance runs.
  backup-open <archive> --into <dir> [--same-owner]
  restore-config <dir>
  restore-database <dir>   Restoration steps around minddyctl restore.
  backup-verify <archive> --work <dir>
                           Check an archive in a throwaway database.
  update-check --from <release>
                           Whether this release can update an instance on <release>.
  doctor [options]         Read-only diagnosis.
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
