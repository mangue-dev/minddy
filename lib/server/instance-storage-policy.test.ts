import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  upserts: [] as Array<{ row: unknown; options: unknown }>,
  error: null as { message: string } | null,
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => ({
      upsert: async (row: unknown, options: unknown) => {
        expect(table).toBe("instance_storage_policy");
        db.upserts.push({ row, options });
        return { error: db.error };
      },
    }),
  }),
}));

import { startInstanceStoragePolicy } from "./instance-storage-policy";

beforeEach(() => {
  db.upserts = [];
  db.error = null;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("startInstanceStoragePolicy", () => {
  it("gives a self-hosted instance a policy without limit, keeping one that exists", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    await startInstanceStoragePolicy();
    expect(db.upserts).toEqual([
      {
        row: { singleton: true, account_quota_bytes: null },
        options: { onConflict: "singleton", ignoreDuplicates: true },
      },
    ]);
  });

  it("never writes on minddy Cloud, whose accounts keep their plan quota", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    await startInstanceStoragePolicy();
    expect(db.upserts).toEqual([]);
  });

  it("lets the server start when the database refuses the row", async () => {
    vi.stubEnv("MINDDY_EDITION", "self-hosted");
    db.error = { message: "relation does not exist" };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(startInstanceStoragePolicy()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
  });
});
