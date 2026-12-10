import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * MIN-1106: an integration key's project used to carry the sealed name
 * envelope, which the v1 options route then returned as is.
 */

function chain(row: Record<string, unknown>) {
  const query = {
    select: () => query,
    eq: () => query,
    is: () => query,
    maybeSingle: async () => ({ data: row }),
    update: () => ({ eq: async () => ({ error: null }) }),
  };
  return query;
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => table === "integrations"
      ? chain({ id: "i1", project_id: "p1", name: "Site", kind: "issues", objective_id: null })
      : chain({ id: "p1", name: null, key: "MIN", encrypted_content: "sealed", encryption_version: 2 }),
  }),
}));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: () => undefined }));
vi.mock("@/lib/server/project-content", () => ({ decodeProjectName: async () => "Minddy" }));
vi.mock("@/lib/server/integration-content", () => ({
  decodeIntegrationField: async (_row: unknown, _field: string, value: string) => value,
}));

const { authenticateIntegrationKey } = await import("./integration-auth");
const { INTEGRATION_KEY_PREFIX } = await import("./integration-key");

describe("authenticateIntegrationKey", () => {
  it("returns only the project's public fields", async () => {
    const auth = await authenticateIntegrationKey(`${INTEGRATION_KEY_PREFIX}abc`);
    expect(auth.ok && auth.project).toEqual({ id: "p1", key: "MIN", name: "Minddy" });
  });
});
