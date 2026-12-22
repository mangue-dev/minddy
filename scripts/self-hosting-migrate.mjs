#!/usr/bin/env node
/**
 * MIN-1144: applies `supabase/migrations` to a PostgreSQL database without the
 * Supabase CLI, so a self-hosted server needs neither the CLI nor Node: the
 * operations image runs this module with its own `psql`.
 *
 * The history stays in `supabase_migrations.schema_migrations`, with the
 * columns the CLI writes (version, name, statements). A database migrated by
 * the CLI continues here, and the reverse holds too.
 *
 * Each pending file runs in one transaction that also records its version.
 * The record comes first: a second runner started at the same time waits on
 * the primary key, then fails without running the file. A file that opens and
 * commits its own transaction (many do) commits the record with it.
 *
 *   node scripts/self-hosting-migrate.mjs [--status] [--dry-run] [--include-all]
 *
 * The connection comes from MINDDY_DB_URL (or --db-url, which other processes
 * can read on the command line). The password reaches psql through PGPASSWORD.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MIGRATIONS_DIR = resolve(SCRIPT_DIR, "../supabase/migrations");
export const MIGRATION_FILE = /^(\d{14})_([a-z0-9_]+)\.sql$/;

export function fail(message) {
  throw new Error(`Migration failed: ${message}`);
}

/** The migration files of a directory, in version order. */
export function listMigrationFiles(directory = DEFAULT_MIGRATIONS_DIR) {
  if (!existsSync(directory)) fail(`migration directory is missing: ${directory}`);
  const migrations = [];
  const versions = new Set();
  for (const file of readdirSync(directory).filter((entry) => entry.endsWith(".sql")).sort()) {
    const match = MIGRATION_FILE.exec(file);
    if (!match) fail(`invalid migration name: ${file} (expected YYYYMMDDHHMMSS_name.sql).`);
    if (versions.has(match[1])) fail(`duplicate migration version: ${match[1]}.`);
    versions.add(match[1]);
    migrations.push({ version: match[1], name: match[2], file, path: resolve(directory, file) });
  }
  if (migrations.length === 0) fail(`no SQL migration in ${directory}.`);
  return migrations;
}

/**
 * Whether a chunk holds nothing but whitespace and comments. A linear scan
 * rather than a regular expression: the alternation of whitespace, line and
 * block comments under a repetition backtracks exponentially on a long run
 * of comment openers and closers.
 */
export function commentsOnly(text) {
  let index = 0;
  while (index < text.length) {
    if (/\s/.test(text[index])) { index += 1; continue; }
    if (text.startsWith("--", index)) {
      const end = text.indexOf("\n", index);
      if (end === -1) return true;
      index = end + 1;
      continue;
    }
    if (!text.startsWith("/*", index)) return false;
    let depth = 1;
    index += 2;
    while (index < text.length && depth > 0) {
      if (text.startsWith("/*", index)) { depth += 1; index += 2; }
      else if (text.startsWith("*/", index)) { depth -= 1; index += 2; }
      else index += 1;
    }
    if (depth > 0) return false;
  }
  return true;
}

/**
 * Splits SQL into statements on the semicolons outside strings, quoted
 * identifiers, dollar quotes and comments, as the CLI does before it records
 * them. `BEGIN ATOMIC … END` bodies stay whole. Execution never depends on
 * this split: PostgreSQL parses the file itself.
 */
export function splitStatements(sql) {
  const statements = [];
  let start = 0;
  let index = 0;
  let atomicDepth = 0;
  let word = "";
  let previousWord = "";
  const flushWord = () => {
    if (!word) return;
    const upper = word.toUpperCase();
    if (upper === "ATOMIC" && previousWord === "BEGIN") atomicDepth += 1;
    else if (upper === "END" && atomicDepth > 0) atomicDepth -= 1;
    previousWord = upper;
    word = "";
  };
  const push = (end) => {
    const text = sql.slice(start, end).trim();
    if (text && !commentsOnly(text)) statements.push(text);
  };
  while (index < sql.length) {
    const char = sql[index];
    const next = sql[index + 1];
    if (char === "-" && next === "-") {
      flushWord();
      const end = sql.indexOf("\n", index);
      index = end === -1 ? sql.length : end + 1;
      continue;
    }
    if (char === "/" && next === "*") {
      flushWord();
      let depth = 1;
      index += 2;
      while (index < sql.length && depth > 0) {
        if (sql[index] === "/" && sql[index + 1] === "*") { depth += 1; index += 2; }
        else if (sql[index] === "*" && sql[index + 1] === "/") { depth -= 1; index += 2; }
        else index += 1;
      }
      continue;
    }
    if (char === "'" || char === '"') {
      flushWord();
      // E'…' strings accept backslash escapes; standard strings only double quotes.
      const escapes = char === "'" && /[eE]$/.test(sql.slice(Math.max(0, index - 1), index)) &&
        !/[A-Za-z0-9_]/.test(sql[index - 2] ?? "");
      index += 1;
      while (index < sql.length) {
        if (escapes && sql[index] === "\\") { index += 2; continue; }
        if (sql[index] === char) {
          if (sql[index + 1] === char) { index += 2; continue; }
          index += 1;
          break;
        }
        index += 1;
      }
      continue;
    }
    if (char === "$") {
      const tag = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(index))?.[0];
      if (tag && !/[A-Za-z0-9_]/.test(word.slice(-1))) {
        flushWord();
        const end = sql.indexOf(tag, index + tag.length);
        index = end === -1 ? sql.length : end + tag.length;
        continue;
      }
    }
    if (/[A-Za-z0-9_]/.test(char)) {
      word += char;
      index += 1;
      continue;
    }
    flushWord();
    if (char === ";" && atomicDepth === 0) {
      push(index);
      start = index + 1;
    }
    index += 1;
  }
  push(sql.length);
  return statements;
}

/** Applied versions this release does not ship, in order. */
export function versionsAhead(migrations, appliedVersions) {
  const shipped = new Set(migrations.map((migration) => migration.version));
  return [...new Set(appliedVersions)].filter((version) => !shipped.has(version)).sort();
}

/** One line per migration of the release, then one per applied version it does not ship. */
export function statusLines(migrations, appliedVersions) {
  const applied = new Set(appliedVersions);
  return [
    ...migrations.map((migration) => `${applied.has(migration.version) ? "applied" : "pending"}  ${migration.file}`),
    ...versionsAhead(migrations, appliedVersions).map((version) => `ahead    ${version} (applied, not in this release)`),
  ];
}

/**
 * Pending migrations, in order. Refuses a database whose history names a
 * version this release does not ship, unless allowAhead is set, and, unless
 * includeAll is set, a pending migration older than the newest one already
 * applied (the CLI's `--include-all`). A version from another branch does not
 * make the release's own migrations late.
 */
export function planMigrations(migrations, appliedVersions, { includeAll = false, allowAhead = false } = {}) {
  const applied = new Set(appliedVersions);
  const unknown = versionsAhead(migrations, appliedVersions);
  if (unknown.length > 0 && !allowAhead) {
    fail(
      `the database records ${unknown.length} migration${unknown.length === 1 ? "" : "s"} this release does not ship ` +
        `(${unknown.slice(0, 5).join(", ")}${unknown.length > 5 ? ", …" : ""}). ` +
        "It was migrated by a newer release: install that release or a later one. Nothing was changed."
    );
  }
  const pending = migrations.filter((migration) => !applied.has(migration.version));
  const newestApplied = migrations.filter((migration) => applied.has(migration.version)).at(-1)?.version;
  const late = newestApplied ? pending.filter((migration) => migration.version < newestApplied) : [];
  if (late.length > 0 && !includeAll) {
    fail(
      `${late.map((migration) => migration.file).join(", ")} ${late.length === 1 ? "is" : "are"} older than the newest ` +
        `applied migration (${newestApplied}). Review ${late.length === 1 ? "it" : "them"}, then rerun with --include-all. Nothing was changed.`
    );
  }
  return pending;
}

/** The history table, created as the CLI creates it. */
export const HISTORY_SETUP_SQL = `CREATE SCHEMA IF NOT EXISTS supabase_migrations;
CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations (version text NOT NULL PRIMARY KEY);
ALTER TABLE supabase_migrations.schema_migrations ADD COLUMN IF NOT EXISTS statements text[];
ALTER TABLE supabase_migrations.schema_migrations ADD COLUMN IF NOT EXISTS name text;
`;

/** Lists applied versions, one per line, without failing on a database that has no history yet. */
export const APPLIED_VERSIONS_SQL = `SELECT to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS minddy_has_history \\gset
\\if :minddy_has_history
SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;
\\endif
`;

/** A dollar-quoted literal whose tag does not occur in the text. */
export function dollarQuote(text, random = () => randomBytes(6).toString("hex")) {
  let tag;
  do tag = `$minddy_${random()}$`; while (text.includes(tag));
  return `${tag}${text}${tag}`;
}

/** The psql script that applies one migration and records it, in one transaction. */
export function migrationScript(migration, sql, statements = splitStatements(sql)) {
  const array = statements.length === 0
    ? "ARRAY[]::text[]"
    : `ARRAY[${statements.map((statement) => dollarQuote(statement)).join(", ")}]::text[]`;
  return [
    "BEGIN;",
    "INSERT INTO supabase_migrations.schema_migrations (version, name, statements)",
    `VALUES ('${migration.version}', '${migration.name}', ${array});`,
    `-- ${migration.file}`,
    sql,
    // Closes a trailing comment or statement the file left open.
    "",
    ";",
    "COMMIT;",
    "",
  ].join("\n");
}

/** libpq settings for a postgres:// URL, the password kept out of the command line. */
export function connectionSettings(dbUrl) {
  let url;
  try {
    url = new URL(dbUrl);
  } catch {
    fail("the database URL is not a valid postgresql:// URL.");
  }
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") fail("the database URL must start with postgresql://.");
  const password = decodeURIComponent(url.password);
  url.password = "";
  return { conninfo: url.toString(), env: password ? { PGPASSWORD: password } : {} };
}

/** Runs psql scripts against one database. */
export function psqlDatabase({ dbUrl, psql = process.env.MINDDY_PSQL || "psql", spawn = spawnSync }) {
  const { conninfo, env } = connectionSettings(dbUrl);
  const execute = (script, { tuples = false } = {}) => {
    const result = spawn(psql, [
      "--no-psqlrc", "--quiet", "--set", "ON_ERROR_STOP=1", "--set", "VERBOSITY=default",
      ...(tuples ? ["--tuples-only", "--no-align"] : []),
      "--dbname", conninfo, "--file", "-",
    ], {
      input: `SET statement_timeout = 0;\nSET lock_timeout = 0;\n${script}`,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, ...env, PGAPPNAME: "minddy-migrate", PGCONNECT_TIMEOUT: process.env.PGCONNECT_TIMEOUT || "10" },
    });
    if (result.error?.code === "ENOENT") fail(`${psql} is missing. The operations image ships it; on a host, install the PostgreSQL client.`);
    if (result.error) fail(result.error.message);
    if (result.status !== 0) fail((result.stderr || result.stdout || `psql exited ${result.status}`).trim());
    return result.stdout;
  };
  return {
    appliedVersions() {
      return execute(APPLIED_VERSIONS_SQL, { tuples: true }).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    },
    ensureHistory() {
      execute(HISTORY_SETUP_SQL);
    },
    apply(migration, sql) {
      execute(migrationScript(migration, sql));
    },
  };
}

/**
 * Applies every pending migration in order and stops at the first failure,
 * whose transaction rolls back: the next run starts again from that file.
 */
export function migrate({
  database,
  directory = DEFAULT_MIGRATIONS_DIR,
  includeAll = false,
  allowAhead = false,
  dryRun = false,
  until,
  read = (path) => readFileSync(path, "utf8"),
  log = console.log,
}) {
  const migrations = listMigrationFiles(directory);
  // A restore stops at the migration its archive was taken at (MIN-1145).
  if (until !== undefined && !migrations.some((migration) => migration.version === until)) {
    fail(`migration ${until} is not in this release. Nothing was changed.`);
  }
  const appliedVersions = database.appliedVersions();
  const pending = planMigrations(migrations, appliedVersions, { includeAll, allowAhead })
    .filter((migration) => until === undefined || migration.version <= until);
  const ahead = versionsAhead(migrations, appliedVersions);
  if (ahead.length > 0) log(`→ the database is ahead of this release: ${ahead.join(", ")} left as applied.`);
  if (pending.length === 0) {
    const latest = until ?? migrations.at(-1).version;
    log(`→ the database is up to date (${migrations.length} migrations, latest ${latest}).`);
    return { pending, applied: [] };
  }
  log(`→ ${pending.length} migration${pending.length === 1 ? "" : "s"} to apply, from ${pending[0].file} to ${pending.at(-1).file}.`);
  if (dryRun) {
    for (const migration of pending) log(`  would apply ${migration.file}`);
    return { pending, applied: [] };
  }
  database.ensureHistory();
  const applied = [];
  for (const migration of pending) {
    log(`  applying ${migration.file}`);
    try {
      database.apply(migration, read(migration.path));
    } catch (error) {
      const message = error instanceof Error ? error.message.replace(/^Migration failed: /, "") : String(error);
      fail(`${migration.file} was rolled back: ${message}\n${applied.length} migration${applied.length === 1 ? "" : "s"} applied before it stay applied; fix the cause and run the command again.`);
    }
    applied.push(migration);
  }
  log(`✓ ${applied.length} migration${applied.length === 1 ? "" : "s"} applied.`);
  return { pending, applied };
}

export function parseArgs(argv, env = process.env) {
  const options = {
    dbUrl: env.MINDDY_DB_URL || env.SUPABASE_DB_URL,
    directory: DEFAULT_MIGRATIONS_DIR,
    includeAll: false,
    dryRun: false,
    status: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      const next = argv[++index];
      if (!next || next.startsWith("--")) fail(`${arg} expects a value.`);
      return next;
    };
    if (arg === "--") continue;
    else if (arg === "--db-url") options.dbUrl = value();
    else if (arg === "--migrations-dir") options.directory = resolve(value());
    else if (arg === "--include-all") options.includeAll = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--status") options.status = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else fail(`unknown option: ${arg}. See --help.`);
  }
  if (!options.help && !options.dbUrl) fail("set MINDDY_DB_URL to the database URL (or pass --db-url).");
  return options;
}

export function help() {
  return `Usage: node scripts/self-hosting-migrate.mjs [options]

Applies supabase/migrations in order, one transaction per file, and records
each version in supabase_migrations.schema_migrations like the Supabase CLI.

Options:
  --status               List applied and pending migrations, and applied versions this
                         release does not ship; change nothing.
  --dry-run              Show the migrations that would run; change nothing.
  --include-all          Also apply pending migrations older than the newest applied one.
  --migrations-dir <dir> Migrations to apply (default: supabase/migrations).
  --db-url <url>         Database URL. Prefer MINDDY_DB_URL: the command line is
                         visible to other processes.
  -h, --help             Show this help.`;
}

export function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) return console.log(help());
  const database = psqlDatabase({ dbUrl: options.dbUrl });
  if (options.status) {
    const migrations = listMigrationFiles(options.directory);
    for (const line of statusLines(migrations, database.appliedVersions())) console.log(line);
    return;
  }
  migrate({ database, directory: options.directory, includeAll: options.includeAll, dryRun: options.dryRun });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
