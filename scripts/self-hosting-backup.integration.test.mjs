/**
 * MIN-1145: a hot backup restores into a new database and passes verification.
 *
 * Starts the local Supabase stack, creates a user through Auth, uploads a
 * file through Storage and stores a data key wrapped with a test root key.
 * The minddy-ops image backs the running stack up, then the stack is
 * destroyed with its volumes and started again without migrations. The
 * restore steps of minddyctl run in the image (open the archive, load the
 * database, put the Storage files back), and the user, the file and the row
 * counts must come back. Last, backup-verify restores the same archive into a
 * throwaway supabase/postgres and opens the data key with the archived root
 * key. Between the two, the image runs the bootstrap minddyctl ends every
 * installation, restore and update with.
 *
 * Needs Docker, the Supabase CLI (SUPABASE_CLI, default
 * `npx --yes supabase@2.115.0`) and a built minddy-ops image, which brings
 * pg_dump 17 and GNU tar. CI runs it in the self-hosting job:
 *   MINDDY_OPS_TEST_IMAGE=minddy-ops:ci node --test scripts/self-hosting-backup.integration.test.mjs
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { RootKeyCrypto } from "../lib/server/encryption/root-key-crypto.mjs";
import { MINIMAL_LOCAL_EXCLUDES } from "./bootstrap-supabase.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = (process.env.SUPABASE_CLI || "npx --yes supabase@2.115.0").split(" ");
const OPS_IMAGE = process.env.MINDDY_OPS_TEST_IMAGE;
const DB_CONTAINER = "supabase_db_minddy";
const STORAGE_CONTAINER = "supabase_storage_minddy";
// The Supabase CLI gives both roles the password "postgres".
const SUPERUSER_URL = "postgresql://supabase_admin:postgres@127.0.0.1:54322/postgres";
const POSTGRES_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
// Inside the database container, PostgreSQL listens on its own port.
const IN_CONTAINER_URL = "postgresql://supabase_admin:postgres@127.0.0.1:5432/postgres";
const PASSPHRASE = "integration test passphrase";

function supabase(workdir, args) {
  const result = spawnSync(CLI[0], [...CLI.slice(1), ...args, "--workdir", workdir], {
    cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(`supabase ${args.join(" ")} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}

function stackKeys(workdir) {
  const values = {};
  for (const line of supabase(workdir, ["status", "-o", "env"]).split("\n")) {
    const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  assert.ok(values.API_URL && values.SERVICE_ROLE_KEY && values.ANON_KEY, "supabase status gives the API URL and keys");
  return values;
}

function sql(statement) {
  return execFileSync("docker", ["exec", DB_CONTAINER, "psql", IN_CONTAINER_URL, "-X", "-At", "-v", "ON_ERROR_STOP=1", "-c", statement], {
    encoding: "utf8",
  }).trim();
}

/** The Storage container's file volume and where it is mounted. */
function storageVolume() {
  const env = JSON.parse(execFileSync("docker", ["inspect", STORAGE_CONTAINER, "--format", "{{json .Config.Env}}"], { encoding: "utf8" }));
  const path = env.find((entry) => entry.startsWith("FILE_STORAGE_BACKEND_PATH="))?.split("=")[1];
  const mounts = JSON.parse(execFileSync("docker", ["inspect", STORAGE_CONTAINER, "--format", "{{json .Mounts}}"], { encoding: "utf8" }));
  const mount = mounts.find((entry) => entry.Destination === path && entry.Name);
  assert.ok(mount, `the Storage container keeps its files (${path}) in a named volume`);
  return mount.Name;
}

/** Runs the operations image as minddyctl does: read-only, no capability unless given. */
function ops(args, { volumes = [], env = {}, caps = [], entrypoint } = {}) {
  const result = spawnSync("docker", [
    "run", "--rm", "--network", "host", "--read-only", "--tmpfs", "/tmp", "--cap-drop", "ALL",
    ...caps.flatMap((cap) => ["--cap-add", cap]),
    ...volumes.flatMap((volume) => ["--volume", volume]),
    ...Object.entries(env).flatMap(([key, value]) => ["--env", `${key}=${value}`]),
    ...(entrypoint ? ["--entrypoint", entrypoint] : []),
    OPS_IMAGE, ...args,
  ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  process.stdout.write(result.stdout);
  if (result.status !== 0) throw new Error(`minddy-ops ${args[0]} failed (${result.status}):\n${result.stderr || result.stdout}`);
  return result.stdout;
}

async function api(keys, path, { method = "GET", body, headers = {}, key = keys.SERVICE_ROLE_KEY } = {}) {
  const response = await fetch(`${keys.API_URL}${path}`, {
    method, body, headers: { apikey: key, Authorization: `Bearer ${key}`, ...headers },
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${bytes.toString("utf8")}`);
  return bytes;
}

/** Retries a call to the restored stack for a minute: its gateway and services may still settle. */
async function eventually(label, call) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      process.stdout.write(`  ${label}, attempt ${attempt}: ${error.message}${error.cause ? ` (${error.cause.message})` : ""}\n`);
      if (attempt === 30) throw error;
      await new Promise((done) => setTimeout(done, 2000));
    }
  }
}

test("a hot backup restores into a new stack and passes verification", { skip: !OPS_IMAGE && "set MINDDY_OPS_TEST_IMAGE to a built minddy-ops image", timeout: 40 * 60 * 1000 }, async (t) => {
  const workdir = mkdtempSync(join(tmpdir(), "minddy-restore-"));
  const scratch = mkdtempSync(join(tmpdir(), "minddy-backup-"));
  const verifyNet = `minddy-verify-${process.pid}`;
  const verifyDb = `minddy-verify-db-${process.pid}`;
  t.after(() => {
    spawnSync("docker", ["rm", "-f", verifyDb], { stdio: "ignore" });
    spawnSync("docker", ["network", "rm", verifyNet], { stdio: "ignore" });
    spawnSync(CLI[0], [...CLI.slice(1), "stop", "--no-backup", "--workdir", ROOT], { stdio: "ignore" });
    spawnSync(CLI[0], [...CLI.slice(1), "stop", "--no-backup", "--workdir", workdir], { stdio: "ignore" });
    // The image writes as root: its files leave with the runner.
    for (const dir of [workdir, scratch]) {
      try { rmSync(dir, { recursive: true, force: true }); } catch { /* CI runners are discarded. */ }
    }
  });

  // The image runs as root without DAC_OVERRIDE: it reaches these folders through their mode.
  const config = join(scratch, "etc");
  const output = join(scratch, "backups");
  const status = join(scratch, "status");
  const work = join(scratch, "work");
  for (const dir of [config, output, status, work]) {
    mkdirSync(dir, { recursive: true });
    chmodSync(dir, 0o777);
  }
  const rootKey = randomBytes(32).toString("hex");
  writeFileSync(join(config, "minddy.env"), [
    "POSTGRES_PASSWORD=postgres",
    "JWT_SECRET=super-secret-jwt-token-with-at-least-32-characters-long",
    `MINDDY_DATA_ROOT_KEY=${rootKey}`,
    "MINDDY_CONTENT_ENCRYPTION_ENABLED=true",
    "",
  ].join("\n"), { mode: 0o644 });
  writeFileSync(join(config, "backup.passphrase"), `${PASSPHRASE}\n`, { mode: 0o644 });
  const envFile = join(config, "minddy.env");
  const opsEnv = { MINDDY_ENV_FILE: envFile, MINDDY_MODE: "full", MINDDY_BACKUP_DB_URL: SUPERUSER_URL };

  // 1. A running instance with a user, a file and an encrypted data key.
  const start = ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")];
  supabase(ROOT, start);
  let keys = stackKeys(ROOT);
  const email = `backup-${randomUUID().slice(0, 8)}@example.test`;
  const password = randomBytes(18).toString("base64url");
  const user = JSON.parse((await api(keys, "/auth/v1/admin/users", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  })).toString("utf8"));
  // The attachments bucket only takes objects under an existing project; an
  // avatar needs no project, and Storage does not inspect the bytes.
  const file = randomBytes(300 * 1024);
  const objectPath = `user-avatars/users/${user.id}.webp`;
  await api(keys, `/storage/v1/object/${objectPath}`, {
    method: "POST", body: file, headers: { "Content-Type": "image/webp" },
  });
  const scope = { kind: "system", id: randomUUID() };
  const wrapped = new RootKeyCrypto(rootKey, "content").wrap(scope, randomBytes(32)).toString("base64");
  sql(`INSERT INTO public.envelope_data_keys (scope_kind, scope_id, purpose, version, wrapped_key, is_current)
       VALUES ('system', '${scope.id}', 'content', 1, '${wrapped}', true)`);
  const counted = "SELECT (SELECT count(*) FROM auth.users) || ',' || (SELECT count(*) FROM storage.objects) || ',' || (SELECT count(*) FROM public.envelope_data_keys)";
  const before = sql(counted);

  // 2. Back up while it runs, as minddyctl backup does.
  const volume = storageVolume();
  ops(["backup", "--output", output, "--storage", "/srv/minddy-backup/storage", "--status-file", join(status, "backup.json"), "--run-id", "ci"], {
    volumes: [`${config}:${config}`, `${output}:${output}`, `${status}:${status}`, `${volume}:/srv/minddy-backup/storage:ro`],
    env: opsEnv, caps: ["DAC_READ_SEARCH"],
  });
  const backupStatus = JSON.parse(readFileSync(join(status, "backup.json"), "utf8"));
  assert.equal(backupStatus.ok, true, "the status file records a successful backup");
  assert.equal(backupStatus.runId, "ci");
  assert.equal(backupStatus.scope, "complete");
  const archives = readdirSync(output).filter((name) => name.endsWith(".minddy-backup"));
  assert.equal(archives.length, 1, "one archive is written");
  const archive = join(output, archives[0]);
  // The archive is root's, mode 0600, as on a server: read it from the image.
  const shown = ops(["-c", 'if grep -qF "$0" "$1"; then echo shown; else echo hidden; fi', email, archive], {
    volumes: [`${output}:${output}:ro`], entrypoint: "sh",
  });
  assert.equal(shown.trim(), "hidden", "the archive does not show its content");

  // 3. Lose the instance: the stack and its volumes go.
  supabase(ROOT, ["stop", "--no-backup"]);

  // 4. A new stack with the same configuration and no migrations, then the restore steps.
  mkdirSync(join(workdir, "supabase/migrations"), { recursive: true });
  cpSync(join(ROOT, "supabase/config.toml"), join(workdir, "supabase/config.toml"));
  cpSync(join(ROOT, "supabase/email-templates"), join(workdir, "supabase/email-templates"), { recursive: true });
  writeFileSync(join(workdir, "supabase/migrations/.keep"), "");
  supabase(workdir, start);
  keys = stackKeys(workdir);
  assert.equal(sql("SELECT count(*) FROM pg_tables WHERE schemaname = 'public'"), "0", "the new stack starts without the application");

  const opened = join(work, "archive");
  const openOutput = ops(["backup-open", archive, "--into", opened, "--same-owner"], {
    volumes: [`${config}:${config}:ro`, `${output}:${output}:ro`, `${work}:${work}`],
    env: opsEnv, caps: ["CHOWN", "FOWNER", "DAC_OVERRIDE"],
  });
  assert.match(openOutput, /^scope=complete$/m);
  assert.match(openOutput, /^mode=full$/m);
  ops(["restore-database", opened], {
    volumes: [`${config}:${config}:ro`, `${work}:${work}:ro`],
    env: { ...opsEnv, MINDDY_RESTORE_MIGRATE_URL: POSTGRES_URL },
  });
  const restoredVolume = storageVolume();
  ops(["-c", `cp -a ${opened}/storage/. /srv/storage/`], {
    volumes: [`${work}:${work}:ro`, `${restoredVolume}:/srv/storage`],
    caps: ["CHOWN", "FOWNER", "DAC_OVERRIDE"], entrypoint: "sh",
  });

  // 5. The instance is back: rows, the owner of the restored objects, the user, the file.
  assert.equal(sql(counted), before, "users, Storage objects and data keys are all back");
  assert.equal(sql("SELECT tableowner FROM pg_tables WHERE schemaname = 'public' AND tablename = 'envelope_data_keys'"), "postgres",
    "restored application tables keep the owner minddyctl migrate gives them");
  const session = JSON.parse((await eventually("sign-in", () => api(keys, "/auth/v1/token?grant_type=password", {
    method: "POST", key: keys.ANON_KEY, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }))).toString("utf8"));
  assert.ok(session.access_token, "the archived user signs in on the restored instance");
  const downloaded = await eventually("download", () => api(keys, `/storage/v1/object/${objectPath}`));
  assert.ok(downloaded.equals(file), "the restored Storage file has the uploaded bytes");

  // 6. The bootstrap that ends every installation, restore and update, from the image alone.
  writeFileSync(join(config, "bootstrap.env"), [
    `MINDDY_DB_URL=${POSTGRES_URL}`,
    `MINDDY_PUBLIC_SUPABASE_URL=${keys.API_URL}`,
    `MINDDY_PUBLIC_SUPABASE_ANON_KEY=${keys.ANON_KEY}`,
    `SUPABASE_SERVICE_ROLE_KEY=${keys.SERVICE_ROLE_KEY}`,
    "MINDDY_PUBLIC_APP_URL=http://127.0.0.1:3000",
    `MINDDY_DATA_ROOT_KEY=${rootKey}`,
    "MINDDY_CONTENT_ENCRYPTION_ENABLED=true",
    "",
  ].join("\n"), { mode: 0o644 });
  const bootstrapped = ops(["bootstrap"], {
    volumes: [`${config}:${config}:ro`],
    env: { MINDDY_ENV_FILE: join(config, "bootstrap.env"), MINDDY_MODE: "managed" },
  });
  assert.match(bootstrapped, /Verification passed/);

  // 7. backup verify: the same archive in a throwaway database of the instance's image.
  const dbImage = execFileSync("docker", ["inspect", DB_CONTAINER, "--format", "{{.Config.Image}}"], { encoding: "utf8" }).trim();
  execFileSync("docker", ["network", "create", "--internal", verifyNet], { stdio: "ignore" });
  const verifyPassword = randomBytes(16).toString("hex");
  execFileSync("docker", ["run", "-d", "--name", verifyDb, "--network", verifyNet, "--env", `POSTGRES_PASSWORD=${verifyPassword}`, dbImage], { stdio: "ignore" });
  const verifyWork = join(work, "verify");
  mkdirSync(verifyWork);
  chmodSync(verifyWork, 0o777);
  const verified = spawnSync("docker", [
    "run", "--rm", "--network", verifyNet, "--read-only", "--tmpfs", "/tmp", "--cap-drop", "ALL",
    "--volume", `${config}:${config}:ro`, "--volume", `${output}:${output}:ro`,
    "--volume", `${verifyWork}:${verifyWork}`, "--volume", `${status}:${status}`,
    "--env", `MINDDY_ENV_FILE=${envFile}`,
    "--env", `MINDDY_VERIFY_DB_URL=postgresql://supabase_admin:${verifyPassword}@${verifyDb}:5432/postgres`,
    OPS_IMAGE, "backup-verify", archive, "--work", verifyWork, "--status-file", join(status, "verify.json"),
  ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  process.stdout.write(verified.stdout);
  assert.equal(verified.status, 0, verified.stderr || verified.stdout);
  const verifyStatus = JSON.parse(readFileSync(join(status, "verify.json"), "utf8"));
  assert.equal(verifyStatus.ok, true);
  assert.equal(verifyStatus.keysOpened, 1, "the archived root key opens the stored data key");
});
