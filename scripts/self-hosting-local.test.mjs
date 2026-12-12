import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  DEFAULT_LOCAL_PORT,
  assertPortAvailable,
  browserCommand,
  help,
  parseArgs,
  productionBuildIsCurrent,
  schedulerEnv,
  startScheduler,
  stopScheduler,
} from "./self-hosting-local.mjs";

test("the local self-hosting command uses minddy's dedicated port", () => {
  assert.deepEqual(parseArgs([]), {
    port: DEFAULT_LOCAL_PORT,
    open: true,
    stopBackendOnExit: true,
    prepareOnly: false,
    rebuild: false,
  });
  assert.equal(DEFAULT_LOCAL_PORT, 6463);
  assert.equal(parseArgs(["--", "--port", "16463"]).port, 16463);
  assert.match(help(), /6463/);
});

test("the local launcher opens the right client and owns backend shutdown", () => {
  assert.deepEqual(parseArgs(["--no-open", "--keep-backend"]), {
    port: DEFAULT_LOCAL_PORT,
    open: false,
    stopBackendOnExit: false,
    prepareOnly: false,
    rebuild: false,
  });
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

test("the production build is reused only for the same release and origin", () => {
  const directory = mkdtempSync(join(tmpdir(), "minddy-local-build-"));
  const buildDirectory = join(directory, ".next");
  const buildIdFile = join(buildDirectory, "BUILD_ID");
  const stateFile = join(buildDirectory, "minddy-self-host-build.json");
  mkdirSync(buildDirectory);
  writeFileSync(buildIdFile, "build-id\n", "utf8");
  writeFileSync(
    stateFile,
    `${JSON.stringify({ version: "1.2.3", appUrl: "http://localhost:6463", revision: "abc123" })}\n`,
    "utf8",
  );

  try {
    assert.equal(
      productionBuildIsCurrent({
        buildIdFile,
        stateFile,
        version: "1.2.3",
        appUrl: "http://localhost:6463",
        revision: "abc123",
      }),
      true,
    );
    // A checkout that pulled new commits under the same version rebuilds.
    assert.equal(
      productionBuildIsCurrent({
        buildIdFile,
        stateFile,
        version: "1.2.3",
        appUrl: "http://localhost:6463",
        revision: "def456",
      }),
      false,
    );
    assert.equal(
      productionBuildIsCurrent({
        buildIdFile,
        stateFile,
        version: "1.2.4",
        appUrl: "http://localhost:6463",
      }),
      false,
    );
    assert.equal(
      productionBuildIsCurrent({
        buildIdFile,
        stateFile,
        version: "1.2.3",
        appUrl: "http://localhost:16463",
      }),
      false,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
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
