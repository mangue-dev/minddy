import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/encryption/registry", async (importOriginal) => ({
  ...await importOriginal<typeof import("./encryption/registry")>(),
  getBlindIndexKeys: () => ({
    current: async () => ({ bytes: Buffer.alloc(32, 11), version: 1 }),
    byVersion: async () => ({ bytes: Buffer.alloc(32, 11), version: 1 }),
  }),
}));

const { insertAttachments, ResourceScopeError } = await import("./attachments");

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ISSUE = "22222222-2222-4222-8222-222222222222";
const ALICE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BOB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OLD_PATH = `projects/${PROJECT}/abc/diagram.png`;
const NEW_PATH = `projects/${PROJECT}/objects/9f2c.bin`;

/** Storage after the encryption backfill: the old path names nothing, its alias names Alice's object. */
function backfilledStorage() {
  const inserted: Record<string, unknown>[] = [];
  const client = {
    rpc: async (_fn: string, params: { paths: string[] }) => ({
      data: params.paths.filter((p) => p === NEW_PATH).map((p) => ({ name: p, owner_id: ALICE })),
      error: null,
    }),
    from: (table: string) => {
      if (table === "attachment_object_aliases") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () =>
          ({ data: { new_path: NEW_PATH }, error: null }) }) }) };
      }
      if (table === "attachment_metadata_encryption_scope") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
      }
      return {
        insert: (batch: Record<string, unknown>[]) => {
          inserted.push(...batch);
          return { select: async () => ({ data: batch.map((r) => ({ ...r, id: "row-1" })), error: null }) };
        },
      };
    },
  } as unknown as SupabaseClient;
  return { client, inserted };
}

beforeEach(() => { vi.stubEnv("MINDDY_DATA_ROOT_KEY", Buffer.alloc(32, 7).toString("hex")); });
afterEach(() => { vi.unstubAllEnvs(); });

// MIN-1106: removal follows the alias the backfill left, so registration must
// judge the object the alias names, not the empty old path.
describe("registering a resource on a path the encryption backfill moved", () => {
  const resource = { storage_path: OLD_PATH, file_name: "diagram.png", mime_type: "image/png", size_bytes: 12 };

  it("rejects the old path of someone else's object", async () => {
    const { client, inserted } = backfilledStorage();
    await expect(insertAttachments(client, {
      projectId: PROJECT, issueId: ISSUE, commentId: null, createdBy: BOB, resources: [resource],
    })).rejects.toBeInstanceOf(ResourceScopeError);
    expect(inserted).toHaveLength(0);
  });

  it("accepts the old path of the actor's own object", async () => {
    const { client } = backfilledStorage();
    await expect(insertAttachments(client, {
      projectId: PROJECT, issueId: ISSUE, commentId: null, createdBy: ALICE, resources: [resource],
    })).resolves.toHaveLength(1);
  });
});
