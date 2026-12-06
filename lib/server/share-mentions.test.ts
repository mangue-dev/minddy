import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/page-actor", () => ({ resolvePageActor: vi.fn() }));
vi.mock("@/lib/server/view-shares", () => ({ findShareByToken: vi.fn(), liveSharedPageProject: vi.fn() }));
vi.mock("@/lib/server/mention-access", () => ({ UNTITLED_PAGE_LABEL: "Untitled" }));
vi.mock("@/lib/server/page-content", () => ({
  decodePageProjection: async (row: Record<string, unknown>) => row,
}));
vi.mock("@/lib/server/page-guest", () => ({
  guestBranch: async () => new Set(["inside", "untitled"]),
}));
vi.mock("@/lib/server/share-members", () => ({
  projectMembersForGuest: async () => ({
    members: [{ user_id: "ana", full_name: "Ana Owner", avatar_seed: "seed-ana" }],
  }),
}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: vi.fn() }));
vi.mock("@/lib/server/share-guests", () => ({
  shareGuestNames: async (_project: string, ids: string[]) =>
    new Map(ids.map((id) => [id, "Bo"])),
}));

const asked: string[][] = [];
const G2 = "10000000-0000-4000-8000-0000000000b0";
const STRANGER = "10000000-0000-4000-8000-0000000000c0";
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      if (table === "share_guests") {
        const guests = {
          select: () => guests, eq: () => guests,
          // Of the ids asked, only one belongs to the reader's link.
          in: async (_column: string, ids: string[]) => ({
            data: ids.filter((id) => id === G2).map((id) => ({ id })), error: null,
          }),
        };
        return guests;
      }
      const query = {
        select: () => query,
        in: (_column: string, ids: string[]) => { asked.push(ids); return query; },
        eq: () => query,
        is: async () => ({
          data: [
            { id: "inside", title: " Roadmap ", icon: "🗺️", database_schema: [] },
            { id: "untitled", title: null, icon: null, database_schema: null },
          ],
          error: null,
        }),
      };
      return query;
    },
  }),
}));

import type { GuestPageActor } from "./page-guest";
import { resolvedMentionsForGuest } from "./share-mentions";

const guest = { kind: "guest", projectId: "p1", shareId: "s1", rootPageId: "inside", includeChildren: true } as GuestPageActor;

describe("the mentions a share guest resolves (MIN-1065)", () => {
  it("names members and the pages of the shared branch, and nothing else", async () => {
    const mentions = await resolvedMentionsForGuest(guest, [
      { type: "member", id: "ana" },
      { type: "member", id: STRANGER },
      { type: "member", id: G2 },
      { type: "page", id: "inside" },
      { type: "page", id: "untitled" },
      { type: "page", id: "outside" },
      { type: "issue", id: "i1" },
    ], (name) => `${name} (guest)`);
    expect(mentions).toEqual([
      { type: "member", id: "ana", label: "Ana Owner", seed: "seed-ana" },
      { type: "member", id: STRANGER, label: null },
      { type: "member", id: G2, label: "Bo (guest)", seed: G2 },
      { type: "page", id: "inside", label: "Roadmap", icon: "🗺️", database: true },
      { type: "page", id: "untitled", label: "Untitled", icon: null, database: false },
      { type: "page", id: "outside", label: null },
      { type: "issue", id: "i1", label: null },
    ]);
    // A page outside the branch is never read.
    expect(asked).toEqual([["inside", "untitled"]]);
  });
});
