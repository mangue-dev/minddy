import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  MINIMAL_LOCAL_EXCLUDES,
  appendMissingEnv,
  configuredTotp,
  generatedSecrets,
  listMigrations,
  localAuthContainer,
  parseArgs,
  ensureLoopbackNetwork,
  exposedContainers,
  parseEnv,
  prepareLocalStackSecrets,
  reconcileLocalStack,
  runningTotp,
} from "./bootstrap-supabase.mjs";
import { LOCAL_NETWORK_ID, hasOwnLocalSecrets, parseLocalEnv } from "./local-supabase-secrets.mjs";
import { EXPECTED_BUCKETS, parseArgs as parseStorageArgs } from "./reconcile-storage-buckets.mjs";
import { checkLocalConfig, localDatabaseContainer, verificationSql } from "./verify-supabase-bootstrap.mjs";
import { BASELINE_VERSION } from "./repair-squashed-migration-history.mjs";

test("minimal local mode skips only services that minddy does not require", () => {
  const options = parseArgs(["--minimal", "--app-url", "http://localhost:6463"]);
  assert.equal(options.local, true);
  assert.equal(options.minimal, true);
  assert.equal(options.appUrl, "http://localhost:6463");
  assert.deepEqual(MINIMAL_LOCAL_EXCLUDES, [
    "studio",
    "imgproxy",
    "postgres-meta",
    "edge-runtime",
    "logflare",
    "vector",
    "supavisor",
    "mailpit",
  ]);
});

test("bootstrap always generates the forge secrets; optional secrets follow capabilities", () => {
  const minimal = generatedSecrets();
  assert.ok(minimal.AI_KEY_ENCRYPTION_SECRET);
  assert.ok(minimal.FEEDBACK_SSO_ENCRYPTION_SECRET);
  assert.match(minimal.MINDDY_DATA_ROOT_KEY, /^[a-f0-9]{64}$/);
  assert.notEqual(minimal.MINDDY_DATA_ROOT_KEY, minimal.AI_KEY_ENCRYPTION_SECRET);
  // Forge secrets are unconditional: GitHub/GitLab connect through the
  // managed forge relay by default.
  assert.ok(minimal.GIT_STATE_SECRET);
  assert.ok(minimal.GIT_TOKEN_ENCRYPTION_SECRET);
  assert.equal(minimal.CRON_SECRET, undefined);

  const selected = generatedSecrets(new Set(["scheduler"]));
  assert.ok(selected.GIT_STATE_SECRET);
  assert.ok(selected.GIT_TOKEN_ENCRYPTION_SECRET);
  assert.ok(selected.CRON_SECRET);
  assert.deepEqual([...parseArgs(["--enable", "scheduler"]).capabilities], ["scheduler"]);
  assert.throws(() => parseArgs(["--enable", "posthog"]), /unknown optional capability/);
  assert.throws(() => parseArgs(["--enable", "github"]), /unknown optional capability/);
});

test("migrations are sorted, include the vector extension, and repair Realtime policies", () => {
  const migrations = listMigrations();
  assert.deepEqual([...migrations].sort(), migrations);
  assert.deepEqual(migrations.slice(0, 3), [
    "20270106090000_baseline.sql",
    "20270106091000_initial_data.sql",
    "20270106092000_reapply_realtime_policies.sql",
  ]);

  const requiredMigrations = [
    "20270106094000_page_broadcast_and_pull_request_notification_deduplication.sql",
    "20270106095000_github_issue_sync_metadata.sql",
    "20270106110000_forge_relay_control_plane.sql",
    "20270106170000_forge_relay_self_provisioning.sql",
    "20270106180000_page_viewers.sql",
    "20270106190000_feedback_board_page_tabs.sql",
  ];
  for (const required of requiredMigrations) {
    assert.ok(migrations.includes(required), `missing required migration: ${required}`);
  }

  const versions = migrations.map((migration) => migration.split("_")[0]);
  assert.equal(new Set(versions).size, migrations.length);
  assert.equal(migrations[0].split("_")[0], BASELINE_VERSION);
});

test("the environment file is completed without replacing existing values", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-bootstrap-"));
  const file = join(directory, ".env.local");
  try {
    writeFileSync(file, "CRON_SECRET=existing-secret\n# comment\n", { mode: 0o600 });
    const values = {
      CRON_SECRET: "must-not-replace",
      GIT_STATE_SECRET: "new-secret",
      MINDDY_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    };

    assert.deepEqual(appendMissingEnv(file, values), ["GIT_STATE_SECRET", "MINDDY_PUBLIC_SUPABASE_URL"]);
    assert.deepEqual(appendMissingEnv(file, values), []);

    const parsed = parseEnv(readFileSync(file, "utf8"));
    assert.equal(parsed.get("CRON_SECRET"), "existing-secret");
    assert.equal(parsed.get("GIT_STATE_SECRET"), "new-secret");
    assert.equal(parsed.get("MINDDY_PUBLIC_SUPABASE_URL"), "http://127.0.0.1:54321");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("adding secrets repairs an unsafe existing environment-file mode", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-bootstrap-mode-"));
  const file = join(directory, ".env.local");
  try {
    writeFileSync(file, "CRON_SECRET=existing-secret\n", { mode: 0o644 });
    // The process umask may have made creation stricter; force the unsafe mode
    // whose repair this regression exercises.
    chmodSync(file, 0o644);

    assert.deepEqual(appendMissingEnv(file, { GIT_STATE_SECRET: "new-secret" }), [
      "GIT_STATE_SECRET",
    ]);
    assert.equal(statSync(file).mode & 0o777, 0o600);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a no-op completion does not change an existing environment-file mode", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-bootstrap-noop-mode-"));
  const file = join(directory, ".env.local");
  try {
    writeFileSync(file, "CRON_SECRET=existing-secret\n", { mode: 0o644 });
    chmodSync(file, 0o644);

    assert.deepEqual(appendMissingEnv(file, { CRON_SECRET: "must-not-replace" }), []);
    assert.equal(statSync(file).mode & 0o777, 0o644);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("remote mode requires a database URL and the verifier covers invariants", () => {
  assert.equal(parseArgs([]).local, true);
  assert.equal(parseArgs(["--", "--local"]).local, true);
  assert.equal(parseArgs(["--db-url", "postgresql://example"]).local, false);
  assert.throws(() => parseArgs(["--unknown"]), /unknown option/);
  assert.throws(() => parseArgs(["--app-url", "localhost:6463"]), /absolute http\(s\) origin/);
  assert.doesNotThrow(() => checkLocalConfig());
  const sql = verificationSql();
  assert.match(sql, /vector_extension/);
  assert.match(sql, /attachments insert/);
  assert.match(sql, /supabase_realtime/);
  assert.match(sql, /members_receive_page_presence/);
});

test("local verification derives Storage credentials from Supabase status", () => {
  const options = parseStorageArgs(["--local"], () => ({
    supabaseUrl: "http://127.0.0.1:54321",
    serviceRoleKey: "local-service-role",
  }));
  assert.equal(options.local, true);
  assert.equal(options.supabaseUrl, "http://127.0.0.1:54321");
  assert.equal(options.serviceRoleKey, "local-service-role");
});

test("local startup preserves private forge storage and migration-controlled icon activation", () => {
  const config = readFileSync(new URL("../supabase/config.toml", import.meta.url), "utf8");
  const forge = config.match(/\[storage\.buckets\.forge-attachments\]([^[]*)/);
  assert.ok(forge, "the local forge bucket must be configured");
  assert.match(forge[1], /public\s*=\s*false/);
  assert.match(forge[1], /file_size_limit\s*=\s*"32MiB"/);
  assert.equal(EXPECTED_BUCKETS["forge-attachments"].public, false);
  assert.equal(EXPECTED_BUCKETS["forge-attachments"].file_size_limit, 32 * 1024 * 1024);
  // Supabase reconciles declarative buckets after migrations and on restart.
  // Icons change visibility during verified activation, so SQL owns this bucket.
  assert.doesNotMatch(config, /\[storage\.buckets\.project-icons\]/);
});


test("a reference bootstrap can read an explicit external environment without enabling external writes", () => {
  const options = parseArgs(["--db-url", "postgresql://postgres:fixture@127.0.0.1:54322/postgres", "--existing-env", "--env-file", "/etc/minddy/instance.env", "--supabase-url", "http://127.0.0.1:8001"]);
  assert.equal(options.existingEnv, true);
  assert.equal(options.envFile, "/etc/minddy/instance.env");
  assert.equal(options.supabaseUrl, "http://127.0.0.1:8001");
  assert.throws(() => parseArgs(["--local", "--existing-env"]), /requires remote database mode/);
  assert.throws(() => parseArgs(["--env-file", "/etc/minddy/instance.env"]), /must stay inside/);
});

test("the local verification queries the container named after project_id", () => {
  assert.equal(localDatabaseContainer(), "supabase_db_minddy");
});

const TOTP_CONFIG = `project_id = "minddy"

[auth.mfa]
max_enrolled_factors = 10

[auth.mfa.totp]
enroll_enabled = true
verify_enabled = true

[auth.email]
enable_signup = true
`;

test("the TOTP switches are read from config.toml and from the running Auth container", () => {
  assert.deepEqual(configuredTotp(TOTP_CONFIG), { enroll: true, verify: true });
  assert.deepEqual(configuredTotp('project_id = "minddy"\n[auth.mfa]\nmax_enrolled_factors = 10\n'), { enroll: false, verify: false });
  assert.equal(localAuthContainer(TOTP_CONFIG), "supabase_auth_minddy");
  assert.deepEqual(
    runningTotp(["JWT_SECRET=x", "GOTRUE_MFA_TOTP_ENROLL_ENABLED=false", "GOTRUE_MFA_TOTP_VERIFY_ENABLED=false"]),
    { enroll: false, verify: false },
  );
  assert.deepEqual(
    runningTotp(["GOTRUE_MFA_TOTP_ENROLL_ENABLED=true", "GOTRUE_MFA_TOTP_VERIFY_ENABLED=true"]),
    { enroll: true, verify: true },
  );
  assert.equal(runningTotp(["JWT_SECRET=x"]), null);
  assert.equal(runningTotp("not a list"), null);
});

const TOTP_ON = ["GOTRUE_MFA_TOTP_ENROLL_ENABLED=true", "GOTRUE_MFA_TOTP_VERIFY_ENABLED=true"];
const LOOPBACK_PORTS = { supabase_db_minddy: { "5432/tcp": [{ HostIp: "127.0.0.1", HostPort: "54322" }] } };

function reconcile({
  authEnv = [...TOTP_ON, "GOTRUE_JWT_SECRET=own-secret"],
  ports = LOOPBACK_PORTS,
  portsAfterRestart = LOOPBACK_PORTS,
  dryRun = false,
} = {}) {
  let restarted = false;
  const calls = [];
  const logs = [];
  const outcome = reconcileLocalStack({
    startArgs: ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")],
    dryRun,
    configText: TOTP_CONFIG,
    jwtSecret: "own-secret",
    env: { SUPABASE_NETWORK_ID: LOCAL_NETWORK_ID },
    inspectEnv: (container) => {
      calls.push(["inspect", container]);
      return authEnv;
    },
    inspectPorts: (projectId) => {
      calls.push(["ports", projectId]);
      return restarted ? portsAfterRestart : ports;
    },
    exec: (command, args, options) => {
      if (args[0] === "start") restarted = true;
      calls.push([command, ...args, options?.env?.SUPABASE_NETWORK_ID]);
    },
    log: (line) => logs.push(line),
  });
  return { outcome, calls, logs };
}

const RESTART = [
  ["supabase", "stop", LOCAL_NETWORK_ID],
  ["supabase", "start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(","), LOCAL_NETWORK_ID],
];

test("a local stack started with TOTP off is stopped and started again with the same services", () => {
  const { outcome, calls, logs } = reconcile({ authEnv: ["GOTRUE_MFA_TOTP_ENROLL_ENABLED=false", "GOTRUE_MFA_TOTP_VERIFY_ENABLED=false"] });
  assert.equal(outcome, "restarted");
  assert.deepEqual(calls, [["inspect", "supabase_auth_minddy"], ["ports", "minddy"], ...RESTART, ["ports", "minddy"]]);
  assert.ok(!calls.some((call) => call.includes("--no-backup")), "stopping must keep the data volumes");
  assert.match(logs.join("\n"), /refuses TOTP/);
});

test("a local stack still signing with another JWT secret is restarted with the installation's keys", () => {
  const { outcome, calls, logs } = reconcile({ authEnv: [...TOTP_ON, "GOTRUE_JWT_SECRET=super-secret-jwt-token-with-at-least-32-characters-long"] });
  assert.equal(outcome, "restarted");
  assert.deepEqual(calls.slice(2), [...RESTART, ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /JWT secret that is not this installation's/);
  assert.doesNotMatch(logs.join("\n"), /super-secret|own-secret/, "secrets never reach the output");
});

test("a local stack publishing ports on every interface is restarted on the loopback network", () => {
  const { outcome, calls, logs } = reconcile({
    ports: {
      supabase_db_minddy: { "5432/tcp": [{ HostIp: "0.0.0.0", HostPort: "54322" }, { HostIp: "::", HostPort: "54322" }] },
      supabase_kong_minddy: { "8000/tcp": [{ HostIp: "127.0.0.1", HostPort: "54321" }] },
    },
  });
  assert.equal(outcome, "restarted");
  assert.deepEqual(calls.slice(2), [...RESTART, ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /supabase_db_minddy \(0\.0\.0\.0:54322, :::54322\)/);
  assert.doesNotMatch(logs.join("\n"), /still publishes/);
});

test("a stack Docker keeps publishing beyond the loopback after the restart is reported", () => {
  const exposed = { supabase_db_minddy: { "5432/tcp": [{ HostIp: "0.0.0.0", HostPort: "54322" }] } };
  const { outcome, logs } = reconcile({ ports: exposed, portsAfterRestart: exposed });
  assert.equal(outcome, "restarted");
  assert.match(logs.join("\n"), /still publishes ports beyond this computer: supabase_db_minddy \(0\.0\.0\.0:54322\)/);
});

test("a local stack already on its own keys, TOTP and the loopback is not restarted", () => {
  const { outcome, calls } = reconcile();
  assert.equal(outcome, "current");
  assert.deepEqual(calls, [["inspect", "supabase_auth_minddy"], ["ports", "minddy"]]);
});

test("an unreadable Auth container is reported, never restarted for its keys", () => {
  const { outcome, calls, logs } = reconcile({ authEnv: null });
  assert.equal(outcome, "unknown");
  assert.deepEqual(calls, [["inspect", "supabase_auth_minddy"], ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /not checked/);
});

test("an Auth container that does not report its JWT secret is not restarted in a loop", () => {
  const { outcome } = reconcile({ authEnv: TOTP_ON });
  assert.equal(outcome, "current");
});

test("the dry run never inspects or restarts", () => {
  const { outcome, calls } = reconcile({ dryRun: true });
  assert.equal(outcome, "skipped");
  assert.deepEqual(calls, []);
});

test("exposed containers list only the bindings beyond the loopback", () => {
  assert.deepEqual(exposedContainers(LOOPBACK_PORTS), []);
  assert.deepEqual(exposedContainers({ studio: { "3000/tcp": [{ HostIp: "", HostPort: "54323" }] }, idle: { "80/tcp": null } }), [
    "studio (0.0.0.0:54323)",
  ]);
  assert.deepEqual(exposedContainers(null), []);
});

test("the loopback network is created, kept, or replaced when it binds every interface", () => {
  const calls = [];
  const exec = (command, args) => calls.push([command, ...args]);
  const quiet = { exec, log: () => {} };
  assert.equal(ensureLoopbackNetwork(LOCAL_NETWORK_ID, { ...quiet, inspect: () => undefined }), "created");
  assert.deepEqual(calls.pop(), [
    "docker", "network", "create", "--driver", "bridge", "--opt", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", LOCAL_NETWORK_ID,
  ]);
  assert.equal(
    ensureLoopbackNetwork(LOCAL_NETWORK_ID, { ...quiet, inspect: () => ({ "com.docker.network.bridge.host_binding_ipv4": "127.0.0.1" }) }),
    "current",
  );
  assert.equal(calls.length, 0);
  assert.equal(ensureLoopbackNetwork(LOCAL_NETWORK_ID, { ...quiet, inspect: () => ({}) }), "replaced");
  assert.deepEqual(calls.map((call) => call.slice(0, 3)), [["docker", "network", "rm"], ["docker", "network", "create"]]);
  assert.equal(ensureLoopbackNetwork("my_network", { ...quiet, inspect: () => assert.fail("a custom network is not touched") }), "custom");
  assert.throws(
    () => ensureLoopbackNetwork(LOCAL_NETWORK_ID, { ...quiet, inspect: () => ({}), exec: () => { throw new Error("in use"); } }),
    /in use\. Run `supabase stop`/,
  );
});

test("the bootstrap gives a new local installation its own keys in a private file", () => {
  const dir = mkdtempSync(join(tmpdir(), "minddy-stack-"));
  try {
    const envFile = join(dir, ".env.local");
    const logs = [];
    const first = prepareLocalStackSecrets(envFile, { log: (line) => logs.push(line) });
    const written = readFileSync(envFile, "utf8");
    assert.equal(first.rotated, false, "a new installation has no session to invalidate");
    assert.equal(logs.length, 0);
    assert.ok(hasOwnLocalSecrets(parseLocalEnv(written)));
    assert.equal(parseLocalEnv(written).SUPABASE_NETWORK_ID, LOCAL_NETWORK_ID);
    assert.equal(statSync(envFile).mode & 0o777, 0o600);
    assert.equal(prepareLocalStackSecrets(envFile).text, written, "a second run keeps the keys");
    assert.equal(readFileSync(envFile, "utf8"), written);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the dry run computes the keys without writing the file", () => {
  const dir = mkdtempSync(join(tmpdir(), "minddy-stack-"));
  try {
    const envFile = join(dir, ".env.local");
    const update = prepareLocalStackSecrets(envFile, { dryRun: true });
    assert.ok(hasOwnLocalSecrets(update.secrets));
    assert.throws(() => statSync(envFile));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the repository's config.toml turns TOTP on", () => {
  assert.deepEqual(configuredTotp(readFileSync(new URL("../supabase/config.toml", import.meta.url), "utf8")), { enroll: true, verify: true });
});
