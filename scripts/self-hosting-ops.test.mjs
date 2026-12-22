import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { listMigrationFiles } from "./self-hosting-migrate.mjs";
import { COMMANDS, ensureOfficialSupabase, maintenanceUrls, renderCtlConfig } from "./self-hosting-ops.mjs";

const quiet = () => {};

function fakeRelease(composeText) {
  const root = mkdtempSync(join(tmpdir(), "minddy-ops-root-"));
  mkdirSync(join(root, "deploy/self-hosted"), { recursive: true });
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "9.9.9" }));
  writeFileSync(join(root, "deploy/self-hosted/compatibility.json"), JSON.stringify({
    schemaVersion: 1,
    entries: [{
      minddyRelease: "9.9.9",
      supabase: { completeOfficial: { release: "self-hosted/v0.0.1", dockerComposeSha256: createHash("sha256").update(composeText).digest("hex") } },
    }],
  }));
  return root;
}

test("minddyctl settings accept only plain absolute paths", () => {
  const text = renderCtlConfig({ mode: "full", envFile: "/etc/minddy/minddy.env", deployDir: "/opt/minddy/current", supabaseDir: "/var/lib/minddy/supabase" });
  assert.match(text, /^MINDDY_MODE=full$/m);
  assert.match(text, /^MINDDY_SUPABASE_DIR=\/var\/lib\/minddy\/supabase$/m);
  assert.doesNotMatch(renderCtlConfig({ mode: "managed", envFile: "/etc/minddy/minddy.env", deployDir: "/opt/minddy/current" }), /SUPABASE_DIR/);
  for (const deployDir of ["relative/path", "/opt/minddy current", "/opt/$(reboot)", "/opt/minddy\n/x"]) {
    assert.throws(() => renderCtlConfig({ mode: "managed", envFile: "/etc/minddy/minddy.env", deployDir }), /absolute path/);
  }
  assert.throws(() => renderCtlConfig({ mode: "other", envFile: "/e", deployDir: "/d" }), /managed or full/);
});

test("the ops image reaches the full stack through the maintenance proxy", () => {
  assert.deepEqual(maintenanceUrls({ POSTGRES_PASSWORD: "p@ss/word" }, "full"), {
    dbUrl: "postgresql://postgres:p%40ss%2Fword@database-access:5432/postgres",
    apiUrl: "http://database-access:8000",
  });
  assert.deepEqual(maintenanceUrls({ MINDDY_DB_URL: "postgresql://u@db.example/postgres", MINDDY_PUBLIC_SUPABASE_URL: "https://x.supabase.co" }, "managed"), {
    dbUrl: "postgresql://u@db.example/postgres",
    apiUrl: "https://x.supabase.co",
  });
  assert.throws(() => maintenanceUrls({}, "managed"), /MINDDY_DB_URL is missing/);
  assert.throws(() => maintenanceUrls({}, "full"), /POSTGRES_PASSWORD is missing/);
});

test("only a preview deployment accepts a database ahead of its release", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-ops-ahead-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const versions = [...listMigrationFiles().map((migration) => migration.version), "29990101000000"];
  writeFileSync(join(directory, "versions"), `${versions.join("\n")}\n`);
  const psql = join(directory, "psql");
  writeFileSync(psql, `#!/bin/sh\ncat > /dev/null\ncat "${join(directory, "versions")}"\n`);
  chmodSync(psql, 0o755);
  const previous = process.env.MINDDY_PSQL;
  process.env.MINDDY_PSQL = psql;
  t.after(() => { if (previous === undefined) delete process.env.MINDDY_PSQL; else process.env.MINDDY_PSQL = previous; });
  const logs = [];
  t.mock.method(console, "log", (line) => logs.push(line));
  const run = (appEnv) => {
    const envFile = join(directory, "minddy.env");
    writeFileSync(envFile, `POSTGRES_PASSWORD=test\n${appEnv === undefined ? "" : `MINDDY_APP_ENV=${appEnv}\n`}`);
    return COMMANDS.migrate([], { envFile, mode: "full" });
  };
  for (const appEnv of [undefined, "", "production", "development"]) {
    await assert.rejects(run(appEnv), /does not ship \(29990101000000\)/);
  }
  await run("preview");
  assert.ok(logs.some((line) => /ahead of this release: 29990101000000/.test(line)));
});

test("the official Supabase files are copied once and an existing data folder is kept", (t) => {
  const compose = "services: {}\n";
  const root = fakeRelease(compose);
  const source = mkdtempSync(join(tmpdir(), "minddy-ops-source-"));
  const target = join(mkdtempSync(join(tmpdir(), "minddy-ops-target-")), "supabase");
  t.after(() => [root, source, target].forEach((path) => rmSync(path, { recursive: true, force: true })));
  mkdirSync(join(source, "docker/volumes/db"), { recursive: true });
  writeFileSync(join(source, "docker/docker-compose.yml"), compose);
  writeFileSync(join(source, "docker/volumes/db/roles.sql"), "-- roles");

  assert.equal(ensureOfficialSupabase(target, { source, root, log: quiet }), "copied");
  assert.equal(readFileSync(join(target, "docker/volumes/db/roles.sql"), "utf8"), "-- roles");
  mkdirSync(join(target, "docker/volumes/db/data"));
  writeFileSync(join(target, "docker/volumes/db/data/PG_VERSION"), "17");
  assert.equal(ensureOfficialSupabase(target, { source, root, log: quiet }), "current");
  assert.equal(readFileSync(join(target, "docker/volumes/db/data/PG_VERSION"), "utf8"), "17");

  writeFileSync(join(target, "docker/docker-compose.yml"), "services: { changed: {} }\n");
  assert.throws(() => ensureOfficialSupabase(target, { source, root, log: quiet }), /not the official Supabase/);
});

test("adopt keeps the deployment file and writes the application file and minddyctl settings", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "minddy-ops-adopt-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const envFile = join(dir, "minddy.env");
  const deployment = [
    "MINDDY_PUBLIC_APP_URL=https://tickets.example.com",
    "MINDDY_PUBLIC_SUPABASE_URL=https://supabase.example.com",
    "SUPABASE_SERVICE_ROLE_KEY=service",
    "MINDDY_DATA_ROOT_KEY=root",
    "MINDDY_DEPLOY_DIR=/srv/minddy/deploy/self-hosted",
    "POSTGRES_PASSWORD=secret",
    "",
  ].join("\n");
  writeFileSync(envFile, deployment, { mode: 0o600 });
  const supabaseDir = join(dir, "supabase");
  mkdirSync(join(supabaseDir, "docker/volumes/db/data"), { recursive: true });
  writeFileSync(join(supabaseDir, "docker/docker-compose.yml"), "services: {}\n");

  const logs = [];
  const original = console.log;
  console.log = (line) => logs.push(line);
  try {
    await COMMANDS.adopt(["--mode", "full", "--supabase-dir", supabaseDir], { envFile, deployDir: "/opt/minddy/current" });
  } finally {
    console.log = original;
  }
  assert.equal(readFileSync(envFile, "utf8"), deployment, "the deployment file is unchanged");
  const app = readFileSync(`${envFile}.app`, "utf8");
  assert.match(app, /^MINDDY_PUBLIC_APP_URL=/m);
  assert.doesNotMatch(app, /POSTGRES_PASSWORD/);
  assert.equal(statSync(`${envFile}.app`).mode & 0o777, 0o600);
  const settings = readFileSync(join(dir, "minddyctl.conf"), "utf8");
  assert.match(settings, /^MINDDY_MODE=full$/m);
  assert.match(settings, new RegExp(`^MINDDY_SUPABASE_DIR=${supabaseDir}$`, "m"));
  assert.ok(logs.some((line) => /mounts the release files from \/opt\/minddy\/current/.test(line)));
});

test("render-env adds the session signing keys in the complete profile only", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "minddy-ops-render-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const envFile = join(dir, "minddy.env");
  const deployment = "JWT_SECRET=test-secret\nJWT_KEYS=\nJWT_JWKS=\nMINDDY_PUBLIC_APP_URL=https://tickets.example.com\n";
  const original = console.log;
  console.log = () => {};
  try {
    writeFileSync(envFile, deployment, { mode: 0o600 });
    await COMMANDS["render-env"]([], { envFile, mode: "managed" });
    assert.equal(readFileSync(envFile, "utf8"), deployment, "the managed profile's Supabase is not this file's");
    await COMMANDS["render-env"]([], { envFile, mode: "full" });
  } finally {
    console.log = original;
  }
  assert.match(readFileSync(envFile, "utf8"), /^JWT_KEYS=\[\{"kty":"EC"/m);
  assert.doesNotMatch(readFileSync(`${envFile}.app`, "utf8"), /JWT_KEYS|JWT_JWKS/);
});

test("adopt refuses an incomplete deployment file without writing anything", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "minddy-ops-adopt-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const envFile = join(dir, "minddy.env");
  writeFileSync(envFile, "MINDDY_PUBLIC_APP_URL=https://tickets.example.com\n");
  await assert.rejects(COMMANDS.adopt(["--mode", "managed"], { envFile, deployDir: "/opt/minddy/current" }), /MINDDY_PUBLIC_SUPABASE_URL is missing/);
  assert.equal(existsSync(join(dir, "minddyctl.conf")), false);
  assert.equal(existsSync(`${envFile}.app`), false);
});

test("an update moves one published release at a time and never across a Supabase release in the complete profile", async () => {
  const { updateRefusal } = await import("./self-hosting-ops.mjs");
  const row = (minddyRelease, supabase = "self-hosted/v0.8.4") => ({ minddyRelease, supabase: { completeOfficial: { release: supabase } } });
  const entries = [row("0.50.0", "self-hosted/v0.8.3"), row("0.51.0"), row("0.9.0"), row("0.52.0")];
  // Numeric order, not the order of the file: 0.9.0 comes before 0.50.0.
  assert.equal(updateRefusal(entries, { from: "0.51.0", to: "0.52.0", mode: "full" }), null);
  assert.equal(updateRefusal(entries, { from: "0.9.0", to: "0.50.0", mode: "managed" }), null);
  assert.match(updateRefusal(entries, { from: "0.9.0", to: "0.51.0", mode: "managed" }), /update to 0\.50\.0 first \(sudo minddyctl update --to 0\.50\.0\)/);
  assert.match(updateRefusal(entries, { from: "0.52.0", to: "0.51.0", mode: "managed" }), /not older than 0\.51\.0/);
  assert.match(updateRefusal(entries, { from: "0.48.3", to: "0.51.0", mode: "managed" }), /0\.48\.3 is not a published release/);
  assert.match(updateRefusal(entries, { from: "0.51.0", to: "0.53.0", mode: "managed" }), /0\.53\.0 has no row/);
  // The managed profile does not run the official Supabase files.
  assert.equal(updateRefusal(entries, { from: "0.50.0", to: "0.51.0", mode: "managed" }), null);
  assert.match(updateRefusal(entries, { from: "0.50.0", to: "0.51.0", mode: "full" }), /from self-hosted\/v0\.8\.3 to self-hosted\/v0\.8\.4.*#supabase-release/);
});
