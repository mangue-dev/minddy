import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// A key registry where version 1 exists only once current() has created it,
// as for a project whose first blind-index key is not provisioned yet.
const keys = vi.hoisted(() => {
  let provisioned = false;
  return {
    reset() { provisioned = false; },
    registry: {
      current: vi.fn(async () => {
        provisioned = true;
        return { version: 1, bytes: Buffer.alloc(32, 7) };
      }),
      byVersion: vi.fn(async () => {
        if (!provisioned) throw new Error("Data key version is unavailable");
        return { version: 1, bytes: Buffer.alloc(32, 7) };
      }),
    },
  };
});

vi.mock("./encryption/registry", () => ({
  getBlindIndexKeys: () => keys.registry,
}));

vi.mock("@/lib/supabase-service", () => {
  const query = {
    select: () => query, eq: () => query, order: () => query,
    range: async () => ({ data: [], error: null }),
  };
  return { getServiceClient: () => ({ from: () => query }) };
});

vi.mock("./page-content", () => ({ decodePage: vi.fn() }));
vi.mock("./page-content-batch", () => ({ commitPageContentBatch: vi.fn() }));

import { convertProtectedPageDatabase } from "./page-database-conversion-protected";

const projectId = "00000000-0000-4000-8000-000000000001";
const page = {
  id: "00000000-0000-4000-8000-000000000002",
  project_id: projectId,
  database_revision: 3,
  database_schema: [{ id: "status", name: "Status", type: "text" }],
} as unknown as Parameters<typeof convertProtectedPageDatabase>[0]["page"];

describe("convertProtectedPageDatabase", () => {
  beforeEach(() => {
    keys.reset();
    vi.clearAllMocks();
  });

  it("previews a conversion in a project that has no index key yet", async () => {
    const result = await convertProtectedPageDatabase({
      projectId, page, actorId: "00000000-0000-4000-8000-000000000003",
      body: { propertyId: "status", revision: 3, targetType: "number", preview: true },
      kind: "human", mcpKeyId: null,
    });

    expect(result.status).toBe("preview");
    expect(keys.registry.current).toHaveBeenCalledWith({ kind: "project", id: projectId });
  });
});
