import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * An `app_config` stand-in that behaves like the table: `insert…IfAbsent`
 * keeps the first row (ON CONFLICT DO NOTHING), and every call yields to the
 * event loop so concurrent callers really interleave.
 */
const db = vi.hoisted(() => ({
  rows: new Map<string, string>(),
  inserts: 0,
  failReads: false,
}));

vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValue: vi.fn(async (key: string) => {
    await new Promise((resolve) => setTimeout(resolve, 1));
    if (db.failReads) throw new Error("Unable to read app configuration");
    return db.rows.get(key) ?? null;
  }),
  insertAppConfigValueIfAbsent: vi.fn(async (key: string, value: string) => {
    await new Promise((resolve) => setTimeout(resolve, 1));
    db.inserts++;
    if (!db.rows.has(key)) db.rows.set(key, value);
  }),
  setAppConfigValue: vi.fn(async (key: string, value: string) => {
    db.rows.set(key, value);
  }),
}));

import {
  hydrateInstanceVapid,
  instanceVapidPair,
  regenerateInstanceVapid,
} from "./instance-vapid";
import { configureWebPush, currentVapidKeys } from "./vapid";

const STATE_KEY = Symbol.for("minddy.instanceVapid");

/** A fresh server process: its in-memory state is gone, the table stays. */
function newProcess(): void {
  delete (globalThis as Record<symbol, unknown>)[STATE_KEY];
}

beforeEach(() => {
  db.rows.clear();
  db.inserts = 0;
  db.failReads = false;
  newProcess();
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  vi.stubEnv("MINDDY_PUBLIC_APP_URL", "https://minddy.example.test");
  vi.stubEnv("MINDDY_PUBLIC_VAPID_PUBLIC_KEY", "");
  vi.stubEnv("VAPID_PRIVATE_KEY", "");
  vi.stubEnv("VAPID_SUBJECT", "");
  delete process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  delete process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY;
});

describe("the instance's own VAPID pair", () => {
  it("creates one pair for concurrent calls in one process", async () => {
    await Promise.all([hydrateInstanceVapid(), hydrateInstanceVapid(), hydrateInstanceVapid()]);

    expect(db.inserts).toBe(1);
    const pair = instanceVapidPair();
    expect(pair?.publicKey).toMatch(/^[A-Za-z0-9_-]{80,}$/);
    expect(pair?.createdBy).toBeNull();
    expect(process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY).toBe(pair?.publicKey);
    // The private key is never published to the environment.
    expect(Object.values(process.env)).not.toContain(pair?.privateKey);
  });

  it("keeps the first pair written when two processes start together", async () => {
    const first = hydrateInstanceVapid();
    newProcess();
    const second = hydrateInstanceVapid();
    await Promise.all([first, second]);

    expect(db.inserts).toBe(2);
    expect(db.rows.size).toBe(1);
    const stored = JSON.parse([...db.rows.values()][0]) as { public_key: string };
    expect(instanceVapidPair()?.publicKey).toBe(stored.public_key);
  });

  it("reuses the stored pair on the next start", async () => {
    await hydrateInstanceVapid();
    const before = instanceVapidPair()?.publicKey;
    newProcess();
    await hydrateInstanceVapid();

    expect(instanceVapidPair()?.publicKey).toBe(before);
    expect(db.inserts).toBe(1);
  });

  it("lets the environment file's pair win, without generating one", async () => {
    vi.stubEnv("MINDDY_PUBLIC_VAPID_PUBLIC_KEY", "file-public");
    vi.stubEnv("VAPID_PRIVATE_KEY", "file-private");
    await hydrateInstanceVapid();

    expect(db.inserts).toBe(0);
    expect(instanceVapidPair()).toBeNull();
    expect(currentVapidKeys()).toMatchObject({ publicKey: "file-public", source: "file" });
  });

  it("never generates a pair on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    await hydrateInstanceVapid();

    expect(db.inserts).toBe(0);
    expect(currentVapidKeys()).toBeNull();
  });

  it("signs with the instance's address, or not at all without HTTPS", async () => {
    await hydrateInstanceVapid();
    expect(currentVapidKeys()).toMatchObject({ subject: "https://minddy.example.test", source: "instance" });

    vi.stubEnv("MINDDY_PUBLIC_APP_URL", "http://192.168.1.50:3000");
    expect(currentVapidKeys()).toBeNull();

    vi.stubEnv("VAPID_SUBJECT", "mailto:push@example.test");
    expect(currentVapidKeys()?.subject).toBe("mailto:push@example.test");
  });

  it("refuses an invalid explicit subject instead of replacing it", async () => {
    await hydrateInstanceVapid();
    vi.stubEnv("VAPID_SUBJECT", "push@example.test");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(currentVapidKeys()).toBeNull();
    expect(log.mock.calls.flat().join(" ")).not.toContain("push@example.test");
  });

  it("replaces the pair at once and re-arms web-push with it", async () => {
    await hydrateInstanceVapid();
    const before = instanceVapidPair()!;
    expect(configureWebPush()).toBe(true);

    await regenerateInstanceVapid("admin-1");
    const after = instanceVapidPair()!;

    expect(after.publicKey).not.toBe(before.publicKey);
    expect(after.createdBy).toBe("admin-1");
    expect(process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY).toBe(after.publicKey);
    expect(currentVapidKeys()?.publicKey).toBe(after.publicKey);
    expect(configureWebPush()).toBe(true);
  });

  it("refuses to regenerate while the environment file supplies the pair", async () => {
    vi.stubEnv("VAPID_PRIVATE_KEY", "file-private");
    await expect(regenerateInstanceVapid("admin-1")).rejects.toThrow();
    expect(db.rows.size).toBe(0);
  });

  it("keeps the current pair when the database is unreachable", async () => {
    await hydrateInstanceVapid();
    const before = instanceVapidPair()?.publicKey;
    db.failReads = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    await hydrateInstanceVapid();

    expect(instanceVapidPair()?.publicKey).toBe(before);
  });
});
