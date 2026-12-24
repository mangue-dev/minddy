import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { opsDir, readAgentState, STATE_STALE_MS } from "@/lib/server/instance-ops/state";
import { pendingRequestIds, writeOperationRequest } from "@/lib/server/instance-ops/requests";

/**
 * The application's side of the host agent's channel (MIN-1146): a state it
 * only reads, tolerantly, and request files it only writes, from a closed
 * list.
 */

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function opsFolder(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "instance-ops-"));
  dirs.push(dir);
  mkdirSync(path.join(dir, "state"));
  mkdirSync(path.join(dir, "requests"));
  return dir;
}

const NOW = Date.parse("2026-12-12T10:00:00.000Z");

function writeState(dir: string, state: unknown): void {
  writeFileSync(path.join(dir, "state/status.json"), typeof state === "string" ? state : JSON.stringify(state));
}

const baseState = (generatedAt: string) => ({
  schema: 1,
  generatedAt,
  release: "0.51.0",
  mode: "full",
  services: [
    { Service: "minddy", State: "running", Health: "healthy", Name: "minddy-full-minddy-1" },
    { Service: "db", State: "exited", Health: "" },
  ],
  disk: { path: "/var/lib/docker", availableBytes: 10_000_000_000, totalBytes: 40_000_000_000 },
  backup: { ok: true, finishedAt: "2026-12-12T03:31:00.000Z", archive: "minddy-backup.tar.gz.enc", bytes: 1200 },
  operations: [],
});

describe("opsDir", () => {
  it("is off unless MINDDY_OPS_DIR names an absolute folder", () => {
    expect(opsDir({})).toBeNull();
    expect(opsDir({ MINDDY_OPS_DIR: "" })).toBeNull();
    expect(opsDir({ MINDDY_OPS_DIR: "relative/ops" })).toBeNull();
    expect(opsDir({ MINDDY_OPS_DIR: "/var/lib/minddy-ops" })).toBe("/var/lib/minddy-ops");
  });
});

describe("readAgentState", () => {
  it("reads a state written in the last five minutes as fresh", async () => {
    const dir = opsFolder();
    writeState(dir, baseState(new Date(NOW - 60_000).toISOString()));
    const read = await readAgentState(dir, NOW);
    expect(read.kind).toBe("fresh");
    if (read.kind !== "fresh") return;
    expect(read.state.services.map((service) => service.Service)).toEqual(["minddy", "db"]);
    expect(read.state.backup?.ok).toBe(true);
  });

  it("reports a state older than five minutes as stale, still with its content", async () => {
    const dir = opsFolder();
    writeState(dir, baseState(new Date(NOW - STATE_STALE_MS - 1).toISOString()));
    const read = await readAgentState(dir, NOW);
    expect(read.kind).toBe("stale");
    if (read.kind === "stale") expect(read.state.release).toBe("0.51.0");
  });

  it("tells an absent file from an unreadable one", async () => {
    const dir = opsFolder();
    expect((await readAgentState(dir, NOW)).kind).toBe("absent");
    writeState(dir, "{ not json");
    expect((await readAgentState(dir, NOW)).kind).toBe("unreadable");
    writeState(dir, { schema: 2, generatedAt: new Date(NOW).toISOString() });
    expect((await readAgentState(dir, NOW)).kind).toBe("unreadable");
  });

  it("keeps the valid parts of a state and drops the broken ones", async () => {
    const dir = opsFolder();
    writeState(dir, {
      ...baseState(new Date(NOW).toISOString()),
      backup: { ok: "yes" },
      services: [{ Service: "minddy", State: "running" }, { nope: true }],
      operations: [
        { id: "0f8b7a52-6c1c-4e7e-9a34-2e1f0d9c8b7a", operation: "backup", state: "succeeded" },
        { id: "0f8b7a52-6c1c-4e7e-9a34-2e1f0d9c8b7b", operation: "rm -rf /", state: "succeeded" },
      ],
    });
    const read = await readAgentState(dir, NOW);
    expect(read.kind).toBe("fresh");
    if (read.kind !== "fresh") return;
    expect(read.state.backup).toBeNull();
    expect(read.state.services).toHaveLength(1);
    expect(read.state.operations.map((entry) => entry.operation)).toEqual(["backup"]);
  });

  it("reads the memory, processor and archive, and drops a measure out of range", async () => {
    const dir = opsFolder();
    const measures = {
      memory: { availableBytes: 7e9, totalBytes: 12e9 },
      cpu: { usedPercent: 25, cores: 6 },
      archive: { lastSentAt: "2026-12-12T09:58:00Z", pendingSince: null },
    };
    writeState(dir, { ...baseState(new Date(NOW).toISOString()), ...measures });
    const read = await readAgentState(dir, NOW);
    if (read.kind !== "fresh") throw new Error(read.kind);
    expect(read.state).toMatchObject(measures);
    writeState(dir, { ...baseState(new Date(NOW).toISOString()), memory: { availableBytes: 1, totalBytes: 0 }, cpu: { usedPercent: 140, cores: 6 } });
    const broken = await readAgentState(dir, NOW);
    if (broken.kind !== "fresh") throw new Error(broken.kind);
    expect(broken.state).toMatchObject({ memory: null, cpu: null, archive: null });
    expect(broken.state.backup?.ok).toBe(true);
  });

  it("reads the last update and the next release, and drops an update report it cannot trust", async () => {
    const dir = opsFolder();
    const update = { operation: "update", from: "0.51.0", to: "0.52.0", state: "running", step: "migrate", startedAt: new Date(NOW).toISOString(), finishedAt: null, error: null, archive: null };
    writeState(dir, { ...baseState(new Date(NOW).toISOString()), nextRelease: "0.52.0", latestRelease: "0.52.1", update });
    const read = await readAgentState(dir, NOW);
    if (read.kind !== "fresh") throw new Error(read.kind);
    expect(read.state.nextRelease).toBe("0.52.0");
    expect(read.state.update).toMatchObject({ from: "0.51.0", to: "0.52.0", state: "running", step: "migrate" });
    for (const broken of [{ ...update, to: "latest" }, { ...update, state: "exploded" }]) {
      writeState(dir, { ...baseState(new Date(NOW).toISOString()), update: broken });
      const again = await readAgentState(dir, NOW);
      if (again.kind !== "fresh") throw new Error(again.kind);
      expect(again.state.update).toBeNull();
      expect(again.state.backup?.ok).toBe(true);
    }
    writeState(dir, { ...baseState(new Date(NOW).toISOString()), update: { ...update, state: "succeeded", step: "finished" } });
    const ended = await readAgentState(dir, NOW);
    if (ended.kind !== "fresh") throw new Error(ended.kind);
    expect(ended.state.update?.step).toBeNull();
  });
});

describe("writeOperationRequest", () => {
  it("writes one canonical line under the request's own id", async () => {
    const dir = opsFolder();
    const result = await writeOperationRequest(dir, "backup", { running: false, now: new Date(NOW) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const files = readdirSync(path.join(dir, "requests"));
    expect(files).toEqual([`${result.id}.json`]);
    const line = readFileSync(path.join(dir, "requests", files[0]), "utf8");
    expect(line).toBe(`{"id":"${result.id}","operation":"backup","requestedAt":"2026-12-12T10:00:00.000Z"}\n`);
    // The pattern minddyctl's agent accepts (deploy/self-hosted/minddyctl, agent_accepts).
    expect(line.trimEnd()).toMatch(
      /^\{"id":"[0-9a-f-]{36}","operation":"(backup|restart|doctor|update)","requestedAt":"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]{8,12}Z"\}$/,
    );
    expect(await pendingRequestIds(dir)).toEqual([result.id]);
  });

  it("refuses an operation outside the list, and anything that is not a name", async () => {
    const dir = opsFolder();
    for (const operation of ["upgrade", "restore", "sh -c reboot", { operation: "backup" }, ["backup"], null]) {
      expect(await writeOperationRequest(dir, operation, { running: false })).toEqual({ ok: false, reason: "unknown_operation" });
    }
    expect(readdirSync(path.join(dir, "requests"))).toEqual([]);
  });

  it("refuses a second request while one waits or runs", async () => {
    const dir = opsFolder();
    expect((await writeOperationRequest(dir, "doctor", { running: false })).ok).toBe(true);
    expect(await writeOperationRequest(dir, "backup", { running: false })).toEqual({ ok: false, reason: "busy" });
    const empty = opsFolder();
    expect(await writeOperationRequest(empty, "backup", { running: true })).toEqual({ ok: false, reason: "busy" });
  });

  it("reports a folder it cannot write as unavailable, without throwing", async () => {
    const dir = opsFolder();
    rmSync(path.join(dir, "requests"), { recursive: true });
    expect(await writeOperationRequest(dir, "backup", { running: false })).toEqual({ ok: false, reason: "unavailable" });
  });
});
