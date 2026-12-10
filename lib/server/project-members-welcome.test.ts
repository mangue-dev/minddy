import { describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";

/**
 * MIN-1106: an ownership transfer writes a fresh membership row for the
 * former owner, which the welcome card read as a new arrival.
 */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("./avatar-seeds", () => ({ fetchAvatarSeeds: async () => new Map() }));
vi.mock("./entitlements", () => ({ getMemberLimit: async () => null }));

const { buildProjectMembers } = await import("./project-working-set-readers");

const FORMER_OWNER = "u-former";
const row = (createdAt: string) => ({
  user_id: FORMER_OWNER, role: "member", can_comment: false, created_at: createdAt, added_by: "u-new",
});

async function joinedFor(createdAt: string, handedOverAt: string | null) {
  const result = await buildProjectMembers(
    { supabase: {} as never, user: { id: FORMER_OWNER } },
    {
      ok: true, ownerId: "u-new", memberRows: [row(createdAt)], inviteRows: [],
      users: new Map<string, User>(), handedOverAt,
    } as never,
  );
  if (!result.ok) throw new Error("members failed");
  return result.data.joined;
}

describe("the membership the welcome card reads", () => {
  it("is not an arrival when the viewer's own transfer wrote it", async () => {
    const at = "2026-12-01T10:00:00.000Z";
    expect(await joinedFor(at, at)).toBeUndefined();
  });

  it("is an arrival when they rejoined after handing the project over", async () => {
    expect(await joinedFor("2026-12-05T10:00:00.000Z", "2026-12-01T10:00:00.000Z"))
      .toEqual({ at: "2026-12-05T10:00:00.000Z", invitedBy: "u-new" });
  });
});
