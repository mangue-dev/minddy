import { describe, expect, it, vi } from "vitest";

/**
 * MIN-1065: the guest of a share link as the page modules see them. A guest
 * actor id is never an account id, and it only names a guest inside the
 * request that authenticated them.
 */

vi.mock("server-only", () => ({}));

import {
  actorGuestId,
  actorUserId,
  authorColumns,
  currentPageGuest,
  guestActorId,
  guestReachesPage,
  isGuestActorId,
  withPageGuest,
  type GuestPageActor,
} from "./page-guest";

const SHARE = "11111111-1111-4111-8111-111111111111";
const GUEST = "22222222-2222-4222-8222-222222222222";
const USER = "33333333-3333-4333-8333-333333333333";
const ROOT = "44444444-4444-4444-8444-444444444444";
const CHILD = "55555555-5555-4555-8555-555555555555";
const OUTSIDE = "66666666-6666-4666-8666-666666666666";

function guest(overrides: Partial<GuestPageActor> = {}): GuestPageActor {
  return {
    kind: "guest", id: guestActorId(SHARE, GUEST), shareId: SHARE, token: "token",
    guestId: GUEST, name: "Ada", projectId: "project", rootPageId: ROOT,
    includeChildren: true, access: "edit", canComment: true, canWrite: true, generation: 1,
    ...overrides,
  };
}

/** A service client whose `pages` table holds one root, one child, one outsider. */
function pagesClient(rootLive = true) {
  const rows = [
    { id: ROOT, parent_id: null },
    { id: CHILD, parent_id: ROOT },
    { id: OUTSIDE, parent_id: null },
  ];
  const query = (single: boolean) => {
    const builder: Record<string, unknown> = {};
    for (const method of ["select", "eq", "is", "order", "limit", "gt"]) builder[method] = () => builder;
    builder.maybeSingle = async () => ({ data: rootLive ? { id: ROOT } : null, error: null });
    builder.then = (resolve: (value: unknown) => void) =>
      resolve(single ? { data: null, error: null } : { data: rows, error: null });
    return builder;
  };
  return { from: () => query(false) } as never;
}

describe("guest actor ids", () => {
  it("never looks like an account id, with or without a session", () => {
    expect(guestActorId(SHARE, GUEST)).toBe(`guest:${GUEST}`);
    expect(guestActorId(SHARE, null)).toBe(`share:${SHARE}`);
    expect(isGuestActorId(guestActorId(SHARE, null))).toBe(true);
    expect(isGuestActorId(USER)).toBe(false);
    expect(isGuestActorId(null)).toBe(false);
  });

  it("writes one author column at most", () => {
    expect(authorColumns(USER, "author_id", "guest_id")).toEqual({ author_id: USER, guest_id: null });
    expect(authorColumns(`guest:${GUEST}`, "author_id", "guest_id"))
      .toEqual({ author_id: null, guest_id: GUEST });
    // A reader who gave no name signs nothing.
    expect(authorColumns(`share:${SHARE}`, "created_by", "guest_id"))
      .toEqual({ created_by: null, guest_id: null });
    expect(actorUserId(`guest:${GUEST}`)).toBeNull();
    expect(actorGuestId(USER)).toBeNull();
  });
});

describe("the guest of a request", () => {
  it("is unknown outside the request that authenticated them", () => {
    expect(currentPageGuest(`guest:${GUEST}`)).toBeNull();
  });

  it("answers for its own id only", () => {
    const actor = guest();
    withPageGuest(actor, () => {
      expect(currentPageGuest(actor.id)).toBe(actor);
      expect(currentPageGuest("guest:someone-else")).toBeNull();
      expect(currentPageGuest(USER)).toBeNull();
    });
  });
});

describe("the shared branch", () => {
  it("holds the root and its descendants when sub-pages are included", async () => {
    const actor = guest();
    await withPageGuest(actor, async () => {
      expect(await guestReachesPage(pagesClient(), actor, ROOT)).toBe(true);
      expect(await guestReachesPage(pagesClient(), actor, CHILD)).toBe(true);
      expect(await guestReachesPage(pagesClient(), actor, OUTSIDE)).toBe(false);
    });
  });

  it("stops at the root when the link shares one page", async () => {
    const actor = guest({ includeChildren: false });
    await withPageGuest(actor, async () => {
      expect(await guestReachesPage(pagesClient(), actor, ROOT)).toBe(true);
      expect(await guestReachesPage(pagesClient(), actor, CHILD)).toBe(false);
    });
  });

  it("is empty once the shared page is in the trash", async () => {
    const actor = guest();
    await withPageGuest(actor, async () => {
      expect(await guestReachesPage(pagesClient(false), actor, ROOT)).toBe(false);
      expect(await guestReachesPage(pagesClient(false), actor, CHILD)).toBe(false);
    });
  });
});
