import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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
  currentDockerHost,
  findExecutable,
  prepareLoopbackDocker,
  reconcileLocalStack,
  runningTotp,
  configuredSignupsClosed,
  signupDrift,
} from "./bootstrap-supabase.mjs";
import { LOCAL_NETWORK_ID, hasOwnLocalSecrets, loopbackDockerWrapper, parseLocalEnv } from "./local-supabase-secrets.mjs";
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
  // A setting reset to its default has no row: only the table is required.
  assert.match(sql, /'app_config'/);
  assert.doesNotMatch(sql, /assistant_model|from public\.app_config/);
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
  loopbackPublish = true,
  configText = TOTP_CONFIG,
} = {}) {
  let restarted = false;
  const calls = [];
  const logs = [];
  const outcome = () => reconcileLocalStack({
    startArgs: ["start", "--exclude", MINIMAL_LOCAL_EXCLUDES.join(",")],
    dryRun,
    configText,
    jwtSecret: "own-secret",
    env: { SUPABASE_NETWORK_ID: LOCAL_NETWORK_ID },
    loopbackPublish,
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
  let result;
  let error;
  try {
    result = outcome();
  } catch (caught) {
    error = caught;
  }
  return { outcome: result, error, calls, logs };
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

test("sign-ups closed by the desktop app's configuration restart a stack that still accepts them (MIN-1163)", () => {
  const closed = `${TOTP_CONFIG}\n[auth]\nenable_signup = false\n`;
  // `[auth.email] enable_signup` is the email provider, not sign-ups.
  assert.equal(configuredSignupsClosed(TOTP_CONFIG), false);
  assert.equal(configuredSignupsClosed(closed), true);
  assert.equal(signupDrift(true, ["GOTRUE_DISABLE_SIGNUP=true"]), false);
  assert.equal(signupDrift(true, ["JWT_SECRET=x"]), false);
  assert.equal(signupDrift(false, ["GOTRUE_DISABLE_SIGNUP=false"]), false);
  const authEnv = [...TOTP_ON, "GOTRUE_JWT_SECRET=own-secret", "GOTRUE_DISABLE_SIGNUP=false"];
  const { outcome, logs } = reconcile({ configText: closed, authEnv });
  assert.equal(outcome, "restarted");
  assert.match(logs.join("\n"), /accepts sign-ups/);
  assert.equal(reconcile({ authEnv }).outcome, "current", "a clone's stack keeps its open sign-ups");
});

test("a local stack still signing with another JWT secret is restarted with the installation's keys", () => {
  const { outcome, calls, logs } = reconcile({ authEnv: [...TOTP_ON, "GOTRUE_JWT_SECRET=super-secret-jwt-token-with-at-least-32-characters-long"] });
  assert.equal(outcome, "restarted");
  assert.deepEqual(calls.slice(2), [...RESTART, ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /JWT secret that is not this installation's/);
  assert.doesNotMatch(logs.join("\n"), /super-secret|own-secret/, "secrets never reach the output");
});

const EVERY_INTERFACE = {
  supabase_db_minddy: { "5432/tcp": [{ HostIp: "0.0.0.0", HostPort: "54322" }, { HostIp: "::", HostPort: "54322" }] },
  supabase_kong_minddy: { "8000/tcp": [{ HostIp: "127.0.0.1", HostPort: "54321" }] },
};

test("a stack published on every interface is created again through the loopback wrapper", () => {
  const { outcome, calls, logs } = reconcile({ ports: EVERY_INTERFACE });
  assert.equal(outcome, "restarted");
  assert.deepEqual(calls.slice(2), [...RESTART, ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /supabase_db_minddy \(0\.0\.0\.0:54322, :::54322\)/);
});

test("ports still published beyond the loopback after the restart stop the stack and fail with a catalog code", () => {
  const { error, calls } = reconcile({ ports: EVERY_INTERFACE, portsAfterRestart: EVERY_INTERFACE });
  assert.match(error?.message ?? "", /still publishes ports beyond this computer: supabase_db_minddy \(0\.0\.0\.0:54322, :::54322\)/);
  assert.match(error.message, /\[minddy:localStackExposed\]$/);
  assert.deepEqual(calls.slice(2), [...RESTART, ["ports", "minddy"], ["supabase", "stop", LOCAL_NETWORK_ID]]);
  assert.equal(calls.filter((call) => call[1] === "start").length, 1, "one restart, never a loop");
});

test("without the wrapper, exposed ports are reported and the stack is not restarted for nothing", () => {
  const { outcome, calls, logs } = reconcile({ ports: EVERY_INTERFACE, loopbackPublish: false });
  assert.equal(outcome, "exposed");
  assert.deepEqual(calls, [["inspect", "supabase_auth_minddy"], ["ports", "minddy"]]);
  assert.match(logs.join("\n"), /publishes ports beyond this computer: supabase_db_minddy/);
});

test("without the wrapper, a restart for a setting reports ports it could not move", () => {
  const { outcome, error, logs } = reconcile({
    authEnv: ["GOTRUE_MFA_TOTP_ENROLL_ENABLED=false", "GOTRUE_MFA_TOTP_VERIFY_ENABLED=false"],
    ports: EVERY_INTERFACE,
    portsAfterRestart: EVERY_INTERFACE,
    loopbackPublish: false,
  });
  assert.equal(error, undefined);
  assert.equal(outcome, "restarted");
  assert.match(logs.join("\n"), /still publishes ports beyond this computer/);
});

/** Runs the wrapper with a stand-in Docker that prints each argument on its own line. */
function wrapped(args) {
  const dir = mkdtempSync(join(tmpdir(), "minddy-wrapper-"));
  try {
    const fake = join(dir, "real docker's");
    writeFileSync(fake, "#!/bin/sh\nfor a do printf '%s\\n' \"$a\"; done\n", { mode: 0o700 });
    const wrapper = join(dir, "docker");
    writeFileSync(wrapper, loopbackDockerWrapper(fake), { mode: 0o700 });
    const result = spawnSync(wrapper, args, { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.split("\n").slice(0, -1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("the docker wrapper publishes create and run ports on the loopback and passes the rest through", { skip: process.platform === "win32" }, () => {
  assert.deepEqual(
    wrapped(["create", "--name", "supabase_kong_minddy", "-e", "KONG_DNS_ORDER=LAST,A", "-p", "54321:8000", "--publish", "54329:5432/udp", "-p", "8080", "image"]),
    ["create", "--name", "supabase_kong_minddy", "-e", "KONG_DNS_ORDER=LAST,A", "-p", "127.0.0.1:54321:8000", "--publish", "127.0.0.1:54329:5432/udp", "-p", "127.0.0.1::8080", "image"],
  );
  assert.deepEqual(wrapped(["container", "run", "-p", "1:2", "image"]), ["container", "run", "-p", "127.0.0.1:1:2", "image"]);
  // An address already given is kept, and so are values with spaces or quotes.
  assert.deepEqual(wrapped(["run", "-p", "0.0.0.0:1:2", "--health-cmd", "curl -sf 'http://x' \"$HOME\"", "image"]), [
    "run", "-p", "0.0.0.0:1:2", "--health-cmd", "curl -sf 'http://x' \"$HOME\"", "image",
  ]);
  // Other commands are untouched, `-p` included.
  assert.deepEqual(wrapped(["exec", "db", "psql", "-p", "5432:1"]), ["exec", "db", "psql", "-p", "5432:1"]);
  assert.deepEqual(wrapped([]), []);
});

test("the wrapper is written first on PATH, outside Windows, and removed after the run", async () => {
  assert.equal(await prepareLoopbackDocker({ platform: "darwin", pathValue: "/nowhere", isExecutable: () => false }), null);
  assert.equal(await prepareLoopbackDocker({ platform: "darwin", dryRun: true }), null);
  const root = mkdtempSync(join(tmpdir(), "minddy-loopback-"));
  try {
    const folder = join(root, "wrapper");
    mkdirSync(folder);
    const loopback = await prepareLoopbackDocker({
      platform: "linux",
      pathValue: "relative:/opt/docker/bin",
      isExecutable: (file) => file === "/opt/docker/bin/docker",
      directory: () => folder,
    });
    assert.equal(loopback?.env.PATH, `${folder}:relative:/opt/docker/bin`);
    assert.match(readFileSync(join(folder, "docker"), "utf8"), /exec '\/opt\/docker\/bin\/docker' "\$@"/);
    assert.equal(statSync(join(folder, "docker")).mode & 0o777, 0o700);
    await loopback.dispose();
    assert.equal(existsSync(folder), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  assert.equal(findExecutable("docker", "/a:/b", { isExecutable: (file) => file.startsWith("/b"), skip: "/a" }), "/b/docker");
});

test("on Windows the CLI reaches Docker through the loopback proxy, stopped after the run", async () => {
  const started = [];
  let stopped = 0;
  const startProxy = async (options) => {
    started.push(options);
    return { stop: async () => void stopped++ };
  };
  const loopback = await prepareLoopbackDocker({
    platform: "win32",
    dockerHost: () => "npipe:////./pipe/dockerDesktopLinuxEngine",
    startProxy,
  });
  assert.equal(started.length, 1);
  assert.equal(started[0].upstream, "\\\\.\\pipe\\dockerDesktopLinuxEngine");
  assert.match(started[0].socketPath, /^\\\\\.\\pipe\\minddy-docker-[0-9a-f]{24}$/);
  assert.match(loopback?.env.DOCKER_HOST ?? "", /^npipe:\/\/\/\/\.\/pipe\/minddy-docker-[0-9a-f]{24}$/);
  assert.equal(loopback.env.DOCKER_HOST.slice(-24), started[0].socketPath.slice(-24));
  assert.equal(loopback.env.PATH, undefined);
  await loopback.dispose();
  assert.equal(stopped, 1);

  // A TCP endpoint may need TLS, which the proxy does not speak: no proxy.
  assert.equal(await prepareLoopbackDocker({ platform: "win32", dockerHost: () => "tcp://localhost:2375", startProxy }), null);
  assert.equal(await prepareLoopbackDocker({ platform: "win32", dockerHost: () => null, startProxy }), null);
  assert.equal(await prepareLoopbackDocker({ platform: "win32", dryRun: true, startProxy }), null);
  assert.equal(started.length, 1);
});

test("the Docker endpoint comes from DOCKER_HOST, else from the current context", () => {
  const never = () => assert.fail("docker context inspect ran");
  assert.equal(currentDockerHost({ env: { DOCKER_HOST: "unix:///x.sock" }, spawn: never }), "unix:///x.sock");
  assert.equal(
    currentDockerHost({ env: {}, spawn: () => ({ status: 0, stdout: "npipe:////./pipe/docker_engine\r\n" }) }),
    "npipe:////./pipe/docker_engine",
  );
  assert.equal(currentDockerHost({ env: {}, spawn: () => ({ status: 1, stdout: "" }) }), null);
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
