import { beforeEach, describe, expect, it, vi } from "vitest";

/** MIN-1106: a personal view's public link follows its owner's rights. */

const TOKEN = "t".repeat(32);
const db: {
  view: Record<string, unknown>;
  membership: Record<string, unknown> | null;
} = { view: {}, membership: null };

function table(name: string) {
  const rows: Record<string, () => unknown> = {
    view_shares: () => ({
      id: "share-1", token: TOKEN, level: "public", password_salt: null, password_hash: null,
      created_by: "member-b", include_children: false, access: "read", generation: 1,
      disabled_at: null, view_id: "view-1", page_id: null,
    }),
    views: () => db.view,
    projects: () => ({ id: "proj", key: "PRJ", name: "Project", owner_id: "owner-a",
      icon_url: null, orb_seed: null }),
    project_members: () => db.membership,
  };
  const query = {
    select: () => query,
    eq: () => query,
    is: () => query,
    maybeSingle: async () => ({ data: rows[name]?.() ?? null, error: null }),
  };
  return query;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ from: table }) }));
vi.mock("@/lib/server/encryption/share-token-content", () => ({
  shouldProtectShareTokens: async () => false,
  decodeShareToken: async (_id: string, token: string) => token,
  encodeShareToken: async () => null,
  shareTokenLookup: async () => "",
}));
vi.mock("@/lib/server/project-content", () => ({ decodeProjectName: async () => "Project" }));
vi.mock("@/lib/server/view-content", () => ({ decodeView: async (row: unknown) => row }));

const { getPublicShareTarget } = await import("@/lib/server/view-shares");

beforeEach(() => {
  db.view = { id: "view-1", project_id: "proj", user_id: "member-b" };
  db.membership = { role: "member", can_comment: true };
});

describe("public link of a personal view", () => {
  it("serves while its owner can still write in the project", async () => {
    expect(await getPublicShareTarget(TOKEN)).toMatchObject({ kind: "view" });
  });

  it("closes once its owner leaves the project", async () => {
    db.membership = null;
    expect(await getPublicShareTarget(TOKEN)).toBeNull();
  });

  it("closes once its owner becomes a reader", async () => {
    db.membership = { role: "reader", can_comment: true };
    expect(await getPublicShareTarget(TOKEN)).toBeNull();
  });

  it("keeps serving a shared view and the project owner's personal views", async () => {
    db.membership = null;
    db.view = { id: "view-1", project_id: "proj", user_id: null };
    expect(await getPublicShareTarget(TOKEN)).toMatchObject({ kind: "view" });
    db.view = { id: "view-1", project_id: "proj", user_id: "owner-a" };
    expect(await getPublicShareTarget(TOKEN)).toMatchObject({ kind: "view" });
  });
});
