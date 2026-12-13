import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  DEFAULT_LOCAL_PORT,
  assertPortAvailable,
  browserCommand,
  cloneRuntimeEnvironment,
  help,
  instanceRuntimeEnvironment,
  parseArgs,
  prepareInstance,
  prepareStandaloneServer,
  productionBuildIsCurrent,
  stackEnvironment,
  standaloneServerInvocation,
  schedulerEnv,
  startScheduler,
  stopScheduler,
} from "./self-hosting-local.mjs";
import { preferredBlock } from "./local-instance.mjs";

const DEFAULTS = {
  port: null,
  open: true,
  stopBackendOnExit: true,
  prepareOnly: false,
  rebuild: false,
  instance: null,
  stop: false,
  destroy: false,
  yes: false,
};

test("the local self-hosting command uses minddy's dedicated port", () => {
  assert.deepEqual(parseArgs([]), DEFAULTS);
  assert.equal(DEFAULT_LOCAL_PORT, 6463);
  assert.equal(parseArgs(["--", "--port", "16463"]).port, 16463);
  assert.match(help(), /6463/);
});

test("the local launcher opens the right client and owns backend shutdown", () => {
  assert.deepEqual(parseArgs(["--no-open", "--keep-backend"]), { ...DEFAULTS, open: false, stopBackendOnExit: false });
  assert.deepEqual(browserCommand("http://localhost:6463/signup", "darwin"), {
    command: "open",
    args: ["http://localhost:6463/signup"],
  });
  assert.equal(browserCommand("http://localhost:6463/signup", "win32").command, "cmd.exe");
  assert.equal(browserCommand("http://localhost:6463/signup", "linux").command, "xdg-open");
});

test("the desktop installer can prepare the stack without starting the app", () => {
  assert.equal(parseArgs(["--", "--no-open", "--prepare-only"]).prepareOnly, true);
  assert.match(help(), /--prepare-only/);
  assert.equal(parseArgs(["--rebuild"]).rebuild, true);
});

test("the local port must be safe for an unprivileged process", () => {
  assert.throws(() => parseArgs(["--port", "80"]), /between 1024 and 65535/);
  assert.throws(() => parseArgs(["--port", "not-a-port"]), /between 1024 and 65535/);
});

test("an available loopback port passes the startup check", async () => {
  await assert.doesNotReject(assertPortAvailable(0));
});

test("an occupied loopback port stops startup with a recovery command", async () => {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0 }, resolve);
  });
  try {
    const address = server.address();
    assert.notEqual(address, null);
    assert.equal(typeof address, "object");
    await assert.rejects(
      assertPortAvailable(address.port),
      /pnpm self-host:local -- --port <another-port>/,
    );
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
});

test("the production build is reused for the same release, whatever instance serves it", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-local-build-"));
  const buildDirectory = join(directory, ".next");
  const buildIdFile = join(buildDirectory, "BUILD_ID");
  const stateFile = join(buildDirectory, "minddy-self-host-build.json");
  mkdirSync(buildDirectory);
  writeFileSync(buildIdFile, "build-id\n", "utf8");
  // A state written before MIN-858 still carries the address it was built for.
  writeFileSync(
    stateFile,
    `${JSON.stringify({ version: "1.2.3", appUrl: "http://localhost:6463", revision: "abc123" })}\n`,
    "utf8",
  );

  try {
    assert.equal(productionBuildIsCurrent({ buildIdFile, stateFile, version: "1.2.3", revision: "abc123" }), true);
    // A checkout that pulled new commits under the same version rebuilds.
    assert.equal(productionBuildIsCurrent({ buildIdFile, stateFile, version: "1.2.3", revision: "def456" }), false);
    assert.equal(productionBuildIsCurrent({ buildIdFile, stateFile, version: "1.2.4" }), false);
    rmSync(buildIdFile);
    assert.equal(productionBuildIsCurrent({ buildIdFile, stateFile, version: "1.2.3", revision: "abc123" }), false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the launcher serves the standalone server on the loopback, as the release image does (MIN-848)", () => {
  const invocation = standaloneServerInvocation(6464, { A: "1" }, { standaloneDir: "/clone/.next/standalone", node: "/bin/node" });
  assert.equal(invocation.command, "/bin/node");
  assert.deepEqual(invocation.args, ["/clone/.next/standalone/server.js"]);
  assert.equal(invocation.options.cwd, "/clone/.next/standalone");
  assert.equal(invocation.options.env.HOSTNAME, "127.0.0.1");
  assert.equal(invocation.options.env.PORT, "6464");
  assert.equal(invocation.options.env.A, "1");
});

test("the standalone server gets the build's static assets and public files, replacing stale ones", () => {
  const root = mkdtempSync(join(tmpdir(), "minddy-standalone-"));
  try {
    assert.equal(prepareStandaloneServer(root), false, "no build, nothing to prepare");
    mkdirSync(join(root, ".next/standalone/.next/static/old"), { recursive: true });
    writeFileSync(join(root, ".next/standalone/server.js"), "");
    writeFileSync(join(root, ".next/standalone/.next/static/old/stale.js"), "");
    mkdirSync(join(root, ".next/static/chunks"), { recursive: true });
    writeFileSync(join(root, ".next/static/chunks/app.js"), "chunk");
    mkdirSync(join(root, "public"), { recursive: true });
    writeFileSync(join(root, "public/icon.svg"), "<svg/>");

    assert.equal(prepareStandaloneServer(root), true);
    assert.equal(readFileSync(join(root, ".next/standalone/.next/static/chunks/app.js"), "utf8"), "chunk");
    assert.equal(readFileSync(join(root, ".next/standalone/public/icon.svg"), "utf8"), "<svg/>");
    assert.equal(existsSync(join(root, ".next/standalone/.next/static/old/stale.js")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the clone's server reads its .env files in Next's order, under the shell's values", () => {
  const root = mkdtempSync(join(tmpdir(), "minddy-clone-env-"));
  try {
    writeFileSync(join(root, ".env"), "ONLY_ENV=env\nSHARED=env\nFROM_SHELL=env\n");
    writeFileSync(join(root, ".env.local"), "SHARED=local\nCRON_SECRET=\"quoted\"\n");
    const env = cloneRuntimeEnvironment("http://localhost:6464", { root, baseEnv: { FROM_SHELL: "shell" } });
    assert.equal(env.ONLY_ENV, "env");
    assert.equal(env.SHARED, "local");
    assert.equal(env.CRON_SECRET, "quoted");
    assert.equal(env.FROM_SHELL, "shell");
    assert.equal(env.MINDDY_PUBLIC_APP_URL, "http://localhost:6464");
    // The copies of .env in .next/standalone must not load over these.
    assert.equal(env.__NEXT_PROCESSED_ENV, "true");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a named instance is chosen with --instance, and stopping or deleting needs one (MIN-858)", () => {
  assert.deepEqual(parseArgs(["--", "--instance", "test", "--port", "7000"]), { ...DEFAULTS, instance: "test", port: 7000 });
  assert.equal(parseArgs(["--instance", "test", "--stop"]).stop, true);
  assert.deepEqual(parseArgs(["--instance", "test", "--destroy", "--yes"]), { ...DEFAULTS, instance: "test", destroy: true, yes: true });
  assert.throws(() => parseArgs(["--stop"]), /--stop needs --instance/);
  assert.throws(() => parseArgs(["--destroy"]), /--destroy needs --instance/);
  assert.throws(() => parseArgs(["--instance", "test", "--stop", "--destroy"]), /cannot be combined/);
  assert.throws(() => parseArgs(["--instance", "test", "--yes"]), /--yes only confirms --destroy/);
  assert.throws(() => parseArgs(["--instance", "test", "--stop", "--port", "7000"]), /takes no other option/);
  assert.throws(() => parseArgs(["--instance", "../etc"]), /--instance expects a name/);
  assert.throws(() => parseArgs(["--instance"]), /--instance expects a name/);
  assert.match(help(), /--instance <name>/);
});

test("a named instance gets its own folder, remembers its ports and follows --port", async () => {
  const repoRoot = mkdtempSync(join(tmpdir(), "minddy-local-instance-"));
  const repository = fileURLToPath(new URL("..", import.meta.url));
  const quiet = () => {};
  try {
    mkdirSync(join(repoRoot, "supabase", "migrations"), { recursive: true });
    mkdirSync(join(repoRoot, "supabase", "email-templates"));
    writeFileSync(join(repoRoot, "supabase", "config.toml"), readFileSync(join(repository, "supabase", "config.toml")));
    writeFileSync(join(repoRoot, "supabase", "migrations", "fixture-first.sql"), "select 1;\n");
    writeFileSync(join(repoRoot, "supabase", "email-templates", "confirm-signup.html"), "<p></p>\n");

    const first = await prepareInstance("test", { repoRoot, isFree: async () => true, hasData: () => false, log: quiet });
    assert.equal(first.dir, join(repoRoot, ".minddy", "instances", "test"));
    assert.equal(first.state.projectId, "minddy-test");
    const config = readFileSync(join(first.dir, "supabase", "config.toml"), "utf8");
    assert.match(config, /^project_id = "minddy-test"$/m);
    assert.match(config, new RegExp(`^site_url = "http://localhost:${first.state.ports.app}"$`, "m"));
    assert.ok(existsSync(join(first.dir, "supabase", "migrations", "fixture-first.sql")));
    assert.ok(existsSync(join(first.dir, "supabase", "email-templates", "confirm-signup.html")));
    // The repository's own configuration is never edited.
    assert.match(readFileSync(join(repoRoot, "supabase", "config.toml"), "utf8"), /^project_id = "minddy"$/m);

    // A new migration reaches the instance; a removed one leaves it.
    rmSync(join(repoRoot, "supabase", "migrations", "fixture-first.sql"));
    writeFileSync(join(repoRoot, "supabase", "migrations", "fixture-second.sql"), "select 2;\n");
    const again = await prepareInstance("test", { repoRoot, isFree: async () => false, log: quiet });
    assert.deepEqual(again.state, first.state);
    assert.ok(!existsSync(join(first.dir, "supabase", "migrations", "fixture-first.sql")));
    assert.ok(existsSync(join(first.dir, "supabase", "migrations", "fixture-second.sql")));

    const moved = await prepareInstance("test", { repoRoot, port: 7100, isFree: async () => true, log: quiet });
    assert.deepEqual(moved.state.ports, { ...first.state.ports, app: 7100 });
    assert.match(readFileSync(join(first.dir, "supabase", "config.toml"), "utf8"), /^site_url = "http:\/\/localhost:7100"$/m);

    // A stopped instance binds nothing, yet a second one never takes its
    // ports, even when its name starts the search at the same block.
    const twin = Array.from({ length: 2_000 }, (_, index) => `twin${index}`).find((name) => preferredBlock(name) === preferredBlock("test"));
    assert.ok(twin);
    const other = await prepareInstance(twin, { repoRoot, isFree: async () => true, hasData: () => false, log: quiet });
    for (const port of Object.values(other.state.ports)) {
      assert.ok(!Object.values(moved.state.ports).includes(port), `port ${port} is given twice`);
    }
    // Data Docker already holds under the same project (another clone's
    // instance of that name) is never adopted.
    await assert.rejects(
      prepareInstance("third", { repoRoot, isFree: async () => true, hasData: (id) => id === "minddy-third", log: quiet }),
      /already holds data for the Supabase project minddy-third/,
    );
    assert.ok(!existsSync(join(repoRoot, ".minddy", "instances", "third", "instance.json")));

    writeFileSync(join(first.dir, "instance.json"), "{");
    await assert.rejects(prepareInstance("test", { repoRoot, log: quiet }), /not readable/);
  } finally {
    rmSync(repoRoot, { recursive: true, force: true });
  }
});

test("a named instance's server reads its own environment, never the clone's .env.local", () => {
  const env = instanceRuntimeEnvironment(
    { MINDDY_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55521", CRON_SECRET: "x" },
    "http://localhost:6475",
    { PATH: "/bin", MINDDY_PUBLIC_SUPABASE_URL: "https://elsewhere.example" },
  );
  assert.equal(env.MINDDY_PUBLIC_SUPABASE_URL, "http://127.0.0.1:55521");
  assert.equal(env.MINDDY_PUBLIC_APP_URL, "http://localhost:6475");
  assert.equal(env.PATH, "/bin");

  // The switch Next itself honours: with it set, `.env.local` is not loaded.
  const project = mkdtempSync(join(tmpdir(), "minddy-next-env-"));
  try {
    writeFileSync(join(project, ".env.local"), "MINDDY_TEST_FROM_FILE=leaked\n");
    const probe = `const { loadEnvConfig } = require(require.resolve("@next/env", { paths: [require.resolve("next/package.json")] })); loadEnvConfig(${JSON.stringify(project)}, false, { info() {}, error() {} }); process.stdout.write(process.env.MINDDY_TEST_FROM_FILE ?? "absent");`;
    const run = (extra) => spawnSync(process.execPath, ["-e", probe], {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      encoding: "utf8",
      // Next skips `.env.local` under NODE_ENV=test, which CI sets: the
      // probe loads it as `next start` does.
      env: { PATH: process.env.PATH, NODE_ENV: "production", ...extra },
    });
    // @next/env is Next's own dependency: pnpm keeps it out of the root node_modules.
    const loaded = run({});
    assert.equal(loaded.stdout, "leaked", loaded.stderr);
    const skipped = run({ __NEXT_PROCESSED_ENV: env.__NEXT_PROCESSED_ENV });
    assert.equal(skipped.stdout, "absent", skipped.stderr);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("the CLI addresses an instance's stack with that instance's keys", () => {
  const env = stackEnvironment(
    { SUPABASE_AUTH_JWT_SECRET: "s", SUPABASE_NETWORK_ID: "minddy_local", MINDDY_DATA_ROOT_KEY: "k" },
    { PATH: "/bin" },
  );
  assert.deepEqual(env, { PATH: "/bin", SUPABASE_AUTH_JWT_SECRET: "s", SUPABASE_NETWORK_ID: "minddy_local" });
});

test("the local scheduler calls the app on the loopback with the instance's CRON_SECRET (MIN-865)", () => {
  const secret = "c".repeat(64);
  assert.deepEqual(
    schedulerEnv(`# generated\nCRON_SECRET=${secret}\nOTHER=1\n`, 6463, { PATH: "/bin" }),
    { PATH: "/bin", CRON_SECRET: secret, MINDDY_SCHEDULER_URL: "http://127.0.0.1:6463" },
  );
  assert.equal(schedulerEnv(`CRON_SECRET="${secret}"`, 6463, {}).CRON_SECRET, secret);
  assert.equal(schedulerEnv("OTHER=1\n", 6463, {}), null);
});

/** A stand-in app: one due job, and the runs the scheduler reports. */
async function fakeApp(secret) {
  const seen = { jobCalls: 0, reports: [] };
  const server = http.createServer((request, response) => {
    if (request.headers.authorization !== `Bearer ${secret}`) {
      response.writeHead(401).end();
      return;
    }
    if (request.url === "/api/cron/schedule" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ jobs: [{ path: "/api/cron/data-retention", due: seen.reports.length === 0, occurrence: "2026-12-12T03:45:00.000Z" }] }));
      return;
    }
    if (request.url === "/api/cron/schedule" && request.method === "POST") {
      let body = "";
      request.on("data", (chunk) => { body += chunk; });
      request.on("end", () => {
        seen.reports.push(JSON.parse(body));
        response.writeHead(200).end("{}");
      });
      return;
    }
    if (request.url === "/api/cron/data-retention") {
      seen.jobCalls += 1;
      response.writeHead(200).end("{}");
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, seen, port: server.address().port };
}

async function until(condition, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("timed out");
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

test("the local scheduler catches up at start and stops with the launcher", async () => {
  const secret = "d".repeat(64);
  const dir = mkdtempSync(join(tmpdir(), "minddy-local-scheduler-"));
  const envFile = join(dir, ".env.local");
  writeFileSync(envFile, `CRON_SECRET=${secret}\n`);
  const { server, seen, port } = await fakeApp(secret);
  try {
    const child = startScheduler(port, { PATH: process.env.PATH }, { envFile });
    assert.ok(child);
    // A missed daily pass runs at start, once, and is reported.
    await until(() => seen.reports.length === 1);
    assert.equal(seen.jobCalls, 1);
    assert.equal(seen.reports[0].path, "/api/cron/data-retention");
    assert.equal(seen.reports[0].status, 200);
    const exited = new Promise((resolve) => child.once("exit", (code, signal) => resolve({ code, signal })));
    stopScheduler(child);
    assert.deepEqual(await exited, { code: null, signal: "SIGTERM" });
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the local scheduler exits when its launcher's channel closes, as when the launcher is killed", async () => {
  const secret = "e".repeat(64);
  const dir = mkdtempSync(join(tmpdir(), "minddy-local-scheduler-"));
  const envFile = join(dir, ".env.local");
  writeFileSync(envFile, `CRON_SECRET=${secret}\n`);
  const { server, port } = await fakeApp(secret);
  try {
    const child = startScheduler(port, { PATH: process.env.PATH }, { envFile });
    const exited = new Promise((resolve) => child.once("exit", (code) => resolve(code)));
    child.stopping = true;
    child.disconnect();
    assert.equal(await exited, 0);
  } finally {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
