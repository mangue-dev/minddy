import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: vi.fn() }));

const { readStorageUsage } = await import("./storage-usage");

const rpc = vi.fn();
const service = { rpc } as unknown as SupabaseClient;
const LIMIT = 1024 ** 3;

beforeEach(() => {
  rpc.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("readStorageUsage", () => {
  it("measures the rows before reading the categories", async () => {
    rpc.mockResolvedValueOnce({ data: 900, error: null });
    rpc.mockResolvedValueOnce({
      data: [
        { category: "attachments", bytes: 100 },
        { category: "data", bytes: 900 },
      ],
      error: null,
    });
    const usage = await readStorageUsage("user-1", LIMIT, service);
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "refresh_account_data_bytes",
      "account_storage_usage",
    ]);
    expect(rpc).toHaveBeenNthCalledWith(1, "refresh_account_data_bytes", {
      p_user: "user-1",
      p_max_age_seconds: 600,
    });
    expect(usage).toMatchObject({ usedBytes: 1000, limitBytes: LIMIT });
  });

  it("still reads the categories when the measure fails", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "timeout" } });
    rpc.mockResolvedValueOnce({
      data: [{ category: "pages", bytes: 50 }],
      error: null,
    });
    expect((await readStorageUsage("user-1", LIMIT, service))?.usedBytes).toBe(50);
  });

  it("returns null rather than an empty usage when the read fails", async () => {
    rpc.mockResolvedValueOnce({ data: 0, error: null });
    rpc.mockResolvedValueOnce({ data: null, error: { message: "unavailable" } });
    expect(await readStorageUsage("user-1", LIMIT, service)).toBeNull();
  });
});
