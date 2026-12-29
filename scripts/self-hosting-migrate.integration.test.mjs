/**
 * MIN-1144: the migration runner produces the database the Supabase CLI does.
 *
 * Starts the local Supabase stack twice. The first start lets the CLI apply
 * every migration; the second starts the same stack without migrations, then
 * runs scripts/self-hosting-migrate.mjs. The public schema, the policies,
 * triggers and functions of every schema, and the recorded history must match.
 * Every table of the public schema must have row level security enabled.
 * The first database also deletes an account that owns a project
 * (test/account-deletion.sql), which only a fully migrated database can prove.
 *
 * Needs Docker and the Supabase CLI (SUPABASE_CLI, default
 * `npx --yes supabase@2.115.0`). With MINDDY_OPS_TEST_IMAGE set to a built
 * minddy-ops image, the runner runs in it, with its own psql and migrations;
 * otherwise it runs here and needs psql. CI runs it in the self-hosting job:
 *   MINDDY_OPS_TEST_IMAGE=minddy-ops:ci node --test scripts/self-hosting-migrate.integration.test.mjs
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { MINIMAL_LOCAL_EXCLUDES } from "./bootstrap-supabase.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = (process.env.SUPABASE_CLI || "npx --yes supabase@2.115.0").split(" ");
const CONTAINER = "supabase_db_minddy";
const DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const OPS_IMAGE = process.env.MINDDY_OPS_TEST_IMAGE;

function runMigrations() {
  if (OPS_IMAGE) {
    return spawnSync("docker", [
      "run", "--rm", "--network", "host", "--read-only", "--tmpfs", "/tmp", "--cap-drop", "ALL",
      "--env", `MINDDY_DB_URL=${DB_URL}`, "--entrypoint", "node", OPS_IMAGE,
      "/opt/minddy-ops/scripts/self-hosting-migrate.mjs",
    ], { encoding: "utf8" });
  }
  return spawnSync(process.execPath, [join(ROOT, "scripts/self-hosting-migrate.mjs")], {
    cwd: ROOT, env: { ...process.env, MINDDY_DB_URL: DB_URL }, encoding: "utf8",
  });
}

function supabase(workdir, args) {
  const result = spawnSync(CLI[0], [...CLI.slice(1), ...args, "--workdir", workdir], {
    cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(`supabase ${args.join(" ")} failed:\n${result.stderr || result.stdout}`);
}

function inDatabase(command, args) {
  return execFileSync("docker", ["exec", CONTAINER, command, "-U", "postgres", "-d", "postgres", ...args], {
    encoding: "utf8", maxBuffer: 256 * 1024 * 1024,
  });
}

/** Deletes an account the way GoTrue does, on the migrated database (MIN-1239). */
function deleteOwningAccount() {
  return spawnSync("docker", [
    "exec", "-i", CONTAINER, "psql", "-X", "-At", "-h", "127.0.0.1", "-U", "supabase_admin", "-d", "postgres",
  ], { encoding: "utf8", input: readFileSync(join(ROOT, "test/account-deletion.sql"), "utf8") });
}

const CATALOG_SQL = `
select 'policy', schemaname || '.' || tablename || '.' || policyname,
  concat_ws(' | ', permissive, roles::text, cmd, qual, with_check)
from pg_policies
union all
select 'trigger', n.nspname || '.' || c.relname || '.' || t.tgname, pg_get_triggerdef(t.oid)
from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
union all
select 'function', n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
  md5(pg_get_functiondef(p.oid))
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where p.prokind in ('f', 'p') and n.nspname not in ('pg_catalog', 'information_schema')
union all
select 'publication', pubname || '.' || schemaname || '.' || tablename, '' from pg_publication_tables
union all
select 'history', version, coalesce(name, '') from supabase_migrations.schema_migrations
order by 1, 2, 3;`;

/** Lists the tables a stray GRANT would expose: public, without row level security. */
const TABLES_WITHOUT_RLS_SQL = `
select c.relname from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity
order by 1;`;

function snapshot() {
  // Dump ordering is deterministic; the header carries versions only.
  const schema = inDatabase("pg_dump", ["--schema-only", "--schema=public", "--no-comments"])
    .replace(/^-- Dumped (?:from|by) .*$/gm, "")
    .replace(/^\\(?:un)?restrict \S+$/gm, "");
  const catalog = inDatabase("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c", CATALOG_SQL]);
  return { schema, catalog };
}

test("the runner applies every migration exactly as the Supabase CLI", { timeout: 30 * 60 * 1000 }, (t) => {
  const workdir = mkdtempSync(join(tmpdir(), "minddy-runner-"));
  t.after(() => {
    spawnSync(CLI[0], [...CLI.slice(1), "stop", "--no-backup", "--workdir", ROOT], { stdio: "ignore" });
    spawnSync(CLI[0], [...CLI.slice(1), "stop", "--no-backup", "--workdir", workdir], { stdio: "ignore" });
    rmSync(workdir, { recursive: true, force: true });
  });
  const start = ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")];

  supabase(ROOT, start);
  const cli = snapshot();
  const withoutRls = inDatabase("psql", ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-c", TABLES_WITHOUT_RLS_SQL]).trim();
  const deletion = deleteOwningAccount();
  supabase(ROOT, ["stop", "--no-backup"]);

  // Same configuration and templates, no migrations.
  mkdirSync(join(workdir, "supabase/migrations"), { recursive: true });
  cpSync(join(ROOT, "supabase/config.toml"), join(workdir, "supabase/config.toml"));
  cpSync(join(ROOT, "supabase/email-templates"), join(workdir, "supabase/email-templates"), { recursive: true });
  writeFileSync(join(workdir, "supabase/migrations/.keep"), "");
  supabase(workdir, start);
  const before = inDatabase("psql", ["-X", "-At", "-c", "select count(*) from pg_tables where schemaname = 'public'"]).trim();
  assert.equal(before, "0", "the second stack starts without the application schema");
  const first = runMigrations();
  process.stdout.write(first.stdout);
  assert.equal(first.status, 0, first.stderr);
  const runner = snapshot();

  assert.equal(runner.catalog, cli.catalog, "policies, triggers, functions, publications and history match");
  assert.equal(runner.schema, cli.schema, "the public schema matches");
  const again = runMigrations();
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /up to date/);
  // Asserted last, so that they never hide a difference between the two databases.
  assert.equal(withoutRls, "", "every public table enables row level security, with no policy when only the server uses it");
  assert.equal(deletion.status, 0, `account deletion: ${deletion.stderr}`);
});
