import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/avatar-seeds", () => ({
  fetchAvatarSeeds: async () => new Map([["owner", "seed-owner"]]),
}));
vi.mock("@/lib/server/auth-users", () => ({
  fetchAuthUsersById: async () => new Map([
    ["owner", { email: "owner@example.com", user_metadata: { display_name: "Ana Owner" } }],
    ["reader", { email: "reader.secret@example.com", user_metadata: {} }],
  ]),
  toNamed: (user: { email?: string; user_metadata?: { display_name?: string } } | undefined) => ({
    email: user?.email ?? null, full_name: user?.user_metadata?.display_name ?? null,
  }),
}));

let project: { owner_id: string } | null = { owner_id: "owner" };
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query, eq: () => query, is: () => query, order: () => query,
        limit: async () => ({ data: [{ user_id: "reader" }], error: null }),
        maybeSingle: async () => ({ data: table === "projects" ? project : null, error: null }),
      };
      return query;
    },
  }),
}));

import { projectMembersForGuest } from "./share-members";

describe("the members a share guest reads (MIN-1065)", () => {
  it("names people without their address, role or invitations", async () => {
    project = { owner_id: "owner" };
    const view = await projectMembersForGuest("p1");
    expect(view?.members).toEqual([
      { user_id: "owner", full_name: "Ana Owner", email: null, avatar_seed: "seed-owner",
        role: "member", can_comment: false, is_owner: false },
      // No display name: the address's local part, as everywhere in the
      // application, and never the address.
      { user_id: "reader", full_name: "reader.secret", email: null, avatar_seed: "reader",
        role: "member", can_comment: false, is_owner: false },
    ]);
    expect(view?.invitations).toEqual([]);
    expect(view?.isOwner).toBe(false);
    expect(JSON.stringify(view)).not.toContain("@example.com");
  });

  it("answers nothing for a project that is gone", async () => {
    project = null;
    expect(await projectMembersForGuest("p1")).toBeNull();
  });
});
