import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  connectionSettings,
  dollarQuote,
  listMigrationFiles,
  migrate,
  migrationScript,
  parseArgs,
  planMigrations,
  psqlDatabase,
  commentsOnly,
  splitStatements,
  statusLines,
} from "./self-hosting-migrate.mjs";

// Fixture file names are assembled: lib/sql-migration-references.test.ts reads
// every literal shaped like a migration file name as a reference to
// supabase/migrations, and these exist only in temporary directories.
const sql = (version, name) => `${version}_${name}.sql`;

function migrationsDir(files) {
  const directory = mkdtempSync(join(tmpdir(), "minddy-migrate-"));
  mkdirSync(directory, { recursive: true });
  for (const [name, sql] of Object.entries(files)) writeFileSync(join(directory, name), sql);
  return directory;
}

/** A database that records what the runner applies and can fail on one file. */
function fakeDatabase(applied = [], { failOn } = {}) {
  const state = { applied: [...applied], calls: [], historyReady: applied.length > 0 };
  return {
    state,
    appliedVersions: () => [...state.applied],
    ensureHistory: () => { state.historyReady = true; },
    apply(migration, sql) {
      state.calls.push(migration.file);
      if (!state.historyReady) throw new Error("history table missing");
      if (migration.version === failOn) throw new Error(`syntax error in ${migration.file}: ${sql.trim()}`);
      state.applied.push(migration.version);
    },
  };
}

const quiet = () => {};

test("migrations apply in version order and record each version", (t) => {
  const directory = migrationsDir({
    [sql("20270102000000", "second")]: "select 2;",
    [sql("20270101000000", "first")]: "select 1;",
    [sql("20270103000000", "third")]: "select 3;",
  });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const database = fakeDatabase();
  const result = migrate({ database, directory, log: quiet });
  assert.deepEqual(database.state.calls, [
    sql("20270101000000", "first"),
    sql("20270102000000", "second"),
    sql("20270103000000", "third"),
  ]);
  assert.deepEqual(database.state.applied, ["20270101000000", "20270102000000", "20270103000000"]);
  assert.equal(result.applied.length, 3);
});

test("a failed migration stops the run and the next run resumes from it", (t) => {
  const directory = migrationsDir({
    [sql("20270101000000", "first")]: "select 1;",
    [sql("20270102000000", "broken")]: "selec 2;",
    [sql("20270103000000", "third")]: "select 3;",
  });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const database = fakeDatabase([], { failOn: "20270102000000" });
  assert.throws(() => migrate({ database, directory, log: quiet }), /20270102000000_broken\.sql was rolled back: syntax error/);
  assert.deepEqual(database.state.applied, ["20270101000000"]);
  assert.deepEqual(database.state.calls, [sql("20270101000000", "first"), sql("20270102000000", "broken")]);

  const fixed = fakeDatabase(database.state.applied);
  migrate({ database: fixed, directory, log: quiet });
  assert.deepEqual(fixed.state.calls, [sql("20270102000000", "broken"), sql("20270103000000", "third")]);
});

test("an up-to-date database runs nothing, and a dry run changes nothing", (t) => {
  const directory = migrationsDir({ [sql("20270101000000", "first")]: "select 1;", [sql("20270102000000", "second")]: "select 2;" });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const current = fakeDatabase(["20270101000000", "20270102000000"]);
  assert.deepEqual(migrate({ database: current, directory, log: quiet }).applied, []);
  assert.deepEqual(current.state.calls, []);

  const fresh = fakeDatabase();
  const planned = migrate({ database: fresh, directory, dryRun: true, log: quiet });
  assert.equal(planned.pending.length, 2);
  assert.deepEqual(fresh.state.calls, []);
  assert.equal(fresh.state.historyReady, false);
});

test("a restore stops at its archive's migration, then a second run continues", (t) => {
  const directory = migrationsDir({
    [sql("20270101000000", "first")]: "select 1;",
    [sql("20270102000000", "second")]: "select 2;",
    [sql("20270103000000", "third")]: "select 3;",
  });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const database = fakeDatabase();
  migrate({ database, directory, until: "20270102000000", log: quiet });
  assert.deepEqual(database.state.applied, ["20270101000000", "20270102000000"]);
  migrate({ database, directory, log: quiet });
  assert.deepEqual(database.state.applied, ["20270101000000", "20270102000000", "20270103000000"]);
  assert.throws(() => migrate({ database: fakeDatabase(), directory, until: "20270104000000", log: quiet }), /20270104000000 is not in this release/);
});

test("a database ahead of the release is refused before anything runs", (t) => {
  const directory = migrationsDir({ [sql("20270101000000", "first")]: "select 1;", [sql("20270102000000", "second")]: "select 2;" });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const ahead = fakeDatabase(["20270101000000", "20270109000000"]);
  assert.throws(() => migrate({ database: ahead, directory, log: quiet }), /does not ship \(20270109000000\).*Nothing was changed/s);
  assert.deepEqual(ahead.state.calls, []);
});

test("a preview database ahead of the release still receives the release's own migrations", (t) => {
  const directory = migrationsDir({ [sql("20270101000000", "first")]: "select 1;", [sql("20270102000000", "second")]: "select 2;" });
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const ahead = fakeDatabase(["20270101000000", "20270109000000"]);
  const logs = [];
  migrate({ database: ahead, directory, allowAhead: true, log: (line) => logs.push(line) });
  assert.deepEqual([...ahead.state.applied].sort(), ["20270101000000", "20270102000000", "20270109000000"]);
  assert.ok(logs.some((line) => /ahead of this release: 20270109000000/.test(line)));
  assert.deepEqual(statusLines(listMigrationFiles(directory), ["20270101000000", "20270109000000"]), [
    "applied  20270101000000_first.sql",
    "pending  20270102000000_second.sql",
    "ahead    20270109000000 (applied, not in this release)",
  ]);
});

test("a version ahead does not hide a late migration of the release", () => {
  const migrations = ["20270101000000", "20270102000000", "20270103000000"].map((version) => ({ version, file: sql(version, "a") }));
  assert.throws(
    () => planMigrations(migrations, ["20270101000000", "20270103000000", "20270109000000"], { allowAhead: true }),
    /20270102000000_a\.sql is older than the newest applied migration \(20270103000000\)/,
  );
});

test("a pending migration older than the newest applied one needs --include-all", () => {
  const migrations = [
    { version: "20270101000000", file: sql("20270101000000", "a") },
    { version: "20270102000000", file: sql("20270102000000", "b") },
    { version: "20270103000000", file: sql("20270103000000", "c") },
  ];
  assert.throws(() => planMigrations(migrations, ["20270101000000", "20270103000000"]), /20270102000000_b\.sql is older.*--include-all/);
  assert.deepEqual(
    planMigrations(migrations, ["20270101000000", "20270103000000"], { includeAll: true }).map((migration) => migration.version),
    ["20270102000000"],
  );
});

test("migration files must follow the CLI naming and stay unique", (t) => {
  const bad = migrationsDir({ "2027_first.sql": "select 1;" });
  const duplicate = migrationsDir({ [sql("20270101000000", "a")]: "", [sql("20270101000000", "b")]: "" });
  t.after(() => [bad, duplicate].forEach((directory) => rmSync(directory, { recursive: true, force: true })));
  assert.throws(() => listMigrationFiles(bad), /invalid migration name/);
  assert.throws(() => listMigrationFiles(duplicate), /duplicate migration version/);
  assert.equal(listMigrationFiles().length > 300, true, "the repository migrations follow the naming");
});

test("statements split outside strings, comments, dollar quotes and atomic bodies", () => {
  const sql = `-- header; not a statement
create table a (b text default 'x;y'); /* block; comment */
create function f() returns int language plpgsql as $body$ begin return 1; end; $body$;
select E'it\\'s; fine', "odd;name" from a;
create function g() returns int language sql begin atomic select 1; select 2; end;
select 1 -- trailing; comment
`;
  assert.deepEqual(splitStatements(sql), [
    "-- header; not a statement\ncreate table a (b text default 'x;y')",
    "/* block; comment */\ncreate function f() returns int language plpgsql as $body$ begin return 1; end; $body$",
    "select E'it\\'s; fine', \"odd;name\" from a",
    "create function g() returns int language sql begin atomic select 1; select 2; end",
    "select 1 -- trailing; comment",
  ]);
});

test("the migration script records the version first and inside the same transaction", () => {
  const script = migrationScript({ version: "20270101000000", name: "first", file: sql("20270101000000", "first") }, "BEGIN;\nselect 1;\nCOMMIT;\n-- end");
  const lines = script.split("\n");
  assert.equal(lines[0], "BEGIN;");
  assert.match(lines[2], /^VALUES \('20270101000000', 'first', ARRAY\[\$minddy_[0-9a-f]+\$BEGIN\$minddy_/);
  assert.ok(script.indexOf("INSERT INTO supabase_migrations.schema_migrations") < script.indexOf("select 1;"));
  assert.match(script, /-- end\n\n;\nCOMMIT;\n$/);
});

test("dollar quotes pick a tag absent from the text", () => {
  const tags = ["aaa", "bbb"];
  assert.equal(dollarQuote("x $minddy_aaa$ y", () => tags.shift()), "$minddy_bbb$x $minddy_aaa$ y$minddy_bbb$");
});

test("the database password reaches psql through the environment only", () => {
  const settings = connectionSettings("postgresql://postgres:p%40ss%2Fword@db.example:5432/postgres?sslmode=require");
  assert.equal(settings.env.PGPASSWORD, "p@ss/word");
  assert.equal(settings.conninfo, "postgresql://postgres@db.example:5432/postgres?sslmode=require");
  assert.throws(() => connectionSettings("mysql://x@y/z"), /postgresql:\/\//);

  const calls = [];
  const database = psqlDatabase({
    dbUrl: "postgresql://postgres:secret@db:5432/postgres",
    psql: "psql",
    spawn: (command, args, options) => {
      calls.push({ command, args, options });
      return { status: 0, stdout: "20270101000000\n20270102000000\n", stderr: "" };
    },
  });
  assert.deepEqual(database.appliedVersions(), ["20270101000000", "20270102000000"]);
  assert.ok(!calls[0].args.join(" ").includes("secret"));
  assert.equal(calls[0].options.env.PGPASSWORD, "secret");
  assert.match(calls[0].options.input, /\\if :minddy_has_history/);
});

test("psql failures surface their message", () => {
  const database = psqlDatabase({
    dbUrl: "postgresql://postgres@db/postgres",
    spawn: () => ({ status: 3, stdout: "", stderr: "psql:<stdin>:12: ERROR:  relation \"x\" does not exist\n" }),
  });
  assert.throws(() => database.apply({ version: "20270101000000", name: "a", file: sql("20270101000000", "a") }, "select * from x;"), /relation "x" does not exist/);
});

test("the URL comes from MINDDY_DB_URL unless given on the command line", () => {
  assert.equal(parseArgs([], { MINDDY_DB_URL: "postgresql://a@b/c" }).dbUrl, "postgresql://a@b/c");
  assert.equal(parseArgs(["--db-url", "postgresql://d@e/f"], { MINDDY_DB_URL: "postgresql://a@b/c" }).dbUrl, "postgresql://d@e/f");
  assert.throws(() => parseArgs([], {}), /MINDDY_DB_URL/);
  assert.equal(parseArgs(["--help"], {}).help, true);
});

test("commentsOnly tells comment-only chunks from statements in linear time", () => {
  assert.equal(commentsOnly("  -- note\n/* block /* nested */ still */\n-- last"), true);
  assert.equal(commentsOnly("/* open"), false);
  assert.equal(commentsOnly("-- note\nselect 1"), false);
  assert.equal(commentsOnly("/* a */ select 1"), false);
  // The input that made the former regular expression backtrack exponentially.
  const hostile = "/*" + "*//*".repeat(50_000) + "x";
  const started = performance.now();
  assert.equal(commentsOnly(hostile), false);
  assert.ok(performance.now() - started < 1000, "the scan stays linear");
});
