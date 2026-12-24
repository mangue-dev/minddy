#!/usr/bin/env node
/** MIN-379 — checks an instance after `scripts/bootstrap-supabase.mjs`. */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { selfHostRoot } from "./self-host-root.mjs";
import { EXPECTED_BUCKETS, parseArgs as parseStorageArgs, reconcileBuckets } from "./reconcile-storage-buckets.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = selfHostRoot(SCRIPT_DIR);
const CONFIG_PATH = resolve(ROOT_DIR, "supabase/config.toml");
const REQUIRED_CONFIG = [
  'jwt_expiry = 3600',
  'enable_refresh_token_rotation = true',
  'enabled = true',
  'extra_search_path = ["public", "extensions"]',
];
// `app_config` must exist, but none of its rows: an absent setting is the
// product default (`clearAppConfigValue`), and saving a model deletes the
// rows it retires, such as `assistant_model` (MIN-1097). Requiring the rows
// the first migration seeds failed every later update of such an instance.
const REQUIRED_TABLES = ["projects", "issues", "attachments", "feedback_posts", "pages", "conversations", "app_config"];

function fail(message) {
  throw new Error(`Supabase verification failed: ${message}`);
}

export function parseArgs(argv) {
  return parseStorageArgs(argv);
}

/**
 * The database container of the local stack: the Supabase CLI names it after
 * the `project_id` of supabase/config.toml, so a renamed or second local
 * stack (a disposable test next to a desktop-managed instance) is found too.
 */
export function localDatabaseContainer(path = CONFIG_PATH) {
  const projectId = /^\s*project_id\s*=\s*"([^"]+)"/m.exec(readFileSync(path, "utf8"))?.[1];
  if (!projectId) fail("supabase/config.toml has no project_id.");
  return `supabase_db_${projectId}`;
}

function query(dbUrl, sql, { dryRun = false, local = false } = {}) {
  if (dryRun) {
    console.log("→ would query PostgreSQL with psql for extensions, schemas, tables, config, and policies.");
    return {};
  }
  const command = local ? "docker" : "psql";
  const args = local
    ? ["exec", localDatabaseContainer(), "psql", "-U", "postgres", "-d", "postgres", "-X", "-v", "ON_ERROR_STOP=1", "-At", "-c", sql]
    : [dbUrl, "-X", "-v", "ON_ERROR_STOP=1", "-At", "-c", sql];
  const result = spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
  });
  if (result.error?.code === "ENOENT") fail(`${command} is missing. Install it to verify the instance.`);
  if (result.status !== 0) fail(`${local ? "the local Docker database" : "psql"} failed: ${(result.stderr || result.stdout).trim()}`);
  try {
    return JSON.parse(result.stdout.trim());
  } catch {
    fail(`psql returned an unreadable response: ${result.stdout.trim()}`);
  }
}

export function checkLocalConfig(path = CONFIG_PATH) {
  const content = readFileSync(path, "utf8");
  const missing = REQUIRED_CONFIG.filter((entry) => !content.includes(entry));
  if (missing.length > 0) fail(`supabase/config.toml does not contain: ${missing.join(", ")}.`);
}

export function verificationSql() {
  const schemas = ["auth", "storage", "realtime", "extensions"];
  // Public buckets are read by their Storage endpoint, not through a
  // policy SELECT. Only the direct upload in `attachments` should remain open.
  const policyNames = ["attachments insert"];
  return `
with checks as (
  select 'schemas' as name, array(select unnest(array[${schemas.map((value) => `'${value}'`).join(",")}]) except select nspname from pg_namespace)::text[] as missing
  union all
  select 'tables', array(select unnest(array[${REQUIRED_TABLES.map((value) => `'${value}'`).join(",")}]) except select tablename from pg_tables where schemaname = 'public')::text[]
  union all
  select 'policies', array(select unnest(array[${policyNames.map((value) => `'${value}'`).join(",")}]) except select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects')::text[]
  union all
  select 'realtime_policies', array(select unnest(array['members_receive_broadcasts','members_receive_page_presence','members_track_page_presence']) except select policyname from pg_policies where schemaname = 'realtime' and tablename = 'messages')::text[]
  union all
  select 'vector_extension', case when exists (select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'vector' and n.nspname = 'extensions') then array[]::text[] else array['vector@extensions']::text[] end
  union all
  select 'realtime_publication', case when exists (select 1 from pg_publication where pubname = 'supabase_realtime') then array[]::text[] else array['supabase_realtime']::text[] end
)
select json_object_agg(name, missing) from checks;`;
}

/** The checks of `main`, for options already read (the bootstrap calls it in its own process). */
export async function verifyInstance(options) {
  if (options.dryRun) {
    console.log(`→ would check ${options.local ? "supabase/config.toml, " : ""}PostgreSQL and the Storage API.`);
    return;
  }
  // Only the Supabase CLI reads this file. The operations image, which checks
  // the instances of minddyctl, does not carry it.
  if (options.local) checkLocalConfig();
  const checks = query(options.dbUrl, verificationSql(), options);
  const failures = Object.entries(checks).filter(([, missing]) => Array.isArray(missing) && missing.length > 0);
  if (failures.length > 0) {
    fail(failures.map(([name, missing]) => `${name} : ${missing.join(", ")}`).join(" ; "));
  }
  await reconcileBuckets(options);
  console.log(`✓ Verification passed: ${Object.keys(EXPECTED_BUCKETS).join(", ")}, vector, and Realtime.`);
}

export async function main(argv = process.argv.slice(2)) {
  await verifyInstance(parseArgs(argv));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
