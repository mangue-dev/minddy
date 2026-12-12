import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  DEFAULT_SUPABASE_PORTS,
  FIRST_INSTANCE_BLOCK,
  PORT_BLOCK_LIMIT,
  chooseInstancePorts,
  instanceDir,
  instanceName,
  instanceProjectId,
  parseInstanceFile,
  preferredBlock,
  renderInstanceConfig,
  renderInstanceFile,
  supabasePortBlock,
  tomlValue,
} from "./local-instance.mjs";

const REPOSITORY_CONFIG = readFileSync(new URL("../supabase/config.toml", import.meta.url), "utf8");

test("an instance name stays a safe folder and project name", () => {
  assert.equal(instanceName("test"), "test");
  assert.equal(instanceName("branch-42"), "branch-42");
  for (const bad of ["", "Test", "1st", "../x", "a_b", "x-", "a".repeat(31), undefined]) {
    assert.throws(() => instanceName(bad), /--instance expects a name/, String(bad));
  }
});

test("a named instance never shares a project with the clone's stack or the desktop app's", () => {
  assert.equal(instanceProjectId("test"), "minddy-test");
  assert.notEqual(instanceProjectId("test"), "minddy");
  assert.doesNotMatch(instanceProjectId("desktop"), /^minddy_desktop_/);
  assert.equal(instanceDir("/repo", "test"), "/repo/.minddy/instances/test");
});

test("blocks of three ports follow the repository's own", () => {
  assert.deepEqual(supabasePortBlock(0), DEFAULT_SUPABASE_PORTS);
  assert.deepEqual(supabasePortBlock(12), { shadow: 55520, api: 55521, db: 55522 });
});

test("a name always starts its search at the same block, above the desktop app's first ones", () => {
  for (const name of ["test", "staging", "branch-42", "a"]) {
    const block = preferredBlock(name);
    assert.equal(preferredBlock(name), block);
    assert.ok(block >= FIRST_INSTANCE_BLOCK && block < PORT_BLOCK_LIMIT, `${name} → ${block}`);
  }
});

test("the first free block from the name's own is kept, with an app port of its own", async () => {
  const start = preferredBlock("test");
  const taken = new Set([supabasePortBlock(start).db]);
  const ports = await chooseInstancePorts("test", async (port) => !taken.has(port));
  const next = start + 1 < PORT_BLOCK_LIMIT ? start + 1 : FIRST_INSTANCE_BLOCK;
  assert.deepEqual(ports, { app: 6463 + next, ...supabasePortBlock(next) });
});

test("a given app port is used as is, and a busy app port moves to the next block otherwise", async () => {
  const start = preferredBlock("test");
  assert.equal((await chooseInstancePorts("test", async () => true, { appPort: 7000 })).app, 7000);
  const busyApp = 6463 + start;
  const ports = await chooseInstancePorts("test", async (port) => port !== busyApp);
  assert.notEqual(ports.app, busyApp);
  assert.equal(await chooseInstancePorts("test", async () => false), null);
});

test("instance.json is read back only for the instance that wrote it", () => {
  const state = { format: 1, name: "test", projectId: "minddy-test", ports: { app: 6475, api: 55521, db: 55522, shadow: 55520 } };
  const text = renderInstanceFile(state);
  assert.deepEqual(parseInstanceFile(text, "test"), state);
  assert.equal(parseInstanceFile(text, "other"), null);
  assert.equal(parseInstanceFile("{", "test"), null);
  assert.equal(parseInstanceFile(JSON.stringify({ ...state, projectId: "minddy" }), "test"), null);
  assert.equal(parseInstanceFile(JSON.stringify({ ...state, ports: { ...state.ports, db: 80 } }), "test"), null);
});

test("the repository's configuration is rendered for the instance and keeps everything else", () => {
  const state = { projectId: "minddy-test", ports: { app: 6475, api: 55521, db: 55522, shadow: 55520 } };
  const text = renderInstanceConfig(REPOSITORY_CONFIG, state);
  assert.match(text, /^project_id = "minddy-test"$/m);
  assert.equal(tomlValue(text, "api", "port"), "55521");
  assert.equal(tomlValue(text, "db", "port"), "55522");
  assert.equal(tomlValue(text, "db", "shadow_port"), "55520");
  assert.equal(tomlValue(text, "auth", "site_url"), '"http://localhost:6475"');
  assert.equal(tomlValue(text, "db", "major_version"), tomlValue(REPOSITORY_CONFIG, "db", "major_version"));
  assert.equal(tomlValue(text, "auth.mfa.totp", "enroll_enabled"), "true");
  assert.match(text, /content_path = "\.\/supabase\/email-templates\/confirm-signup\.html"/);
  assert.throws(() => renderInstanceConfig("[api]\nport = 1\n", state), /project_id/);
});
