import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * MIN-1065 — who a page request acts for. The boundary every guest request
 * crosses: a share header opens nothing by itself, and what it opens stops
 * at the shared branch.
 */

vi.mock("server-only", () => ({}));

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ROOT = "22222222-2222-4222-8222-222222222222";
const CHILD = "33333333-3333-4333-8333-333333333333";
const OUTSIDE = "44444444-4444-4444-8444-444444444444";
const USER = "55555555-5555-4555-8555-555555555555";
const GUEST = "66666666-6666-4666-8666-666666666666";
const TOKEN = "share-token-abcdefghijklmnop";

const state = {
  user: null as { id: string } | null,
  member: false,
  share: null as Record<string, unknown> | null,
  unlocked: true,
  session: null as { id: string; name: string } | null,
  rootLive: true,
};

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => state.user
    ? { ok: true, user: state.user, supabase: {} }
    : { ok: false, response: new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }) },
}));
vi.mock("@/lib/server/project-access", () => ({
  hasProjectAccess: async () => state.member,
}));
vi.mock("@/lib/server/view-shares", () => ({
  findShareByToken: async (token: string) => token === TOKEN ? state.share : null,
}));
vi.mock("@/lib/server/share-unlock", () => ({
  shareUnlockedBy: () => state.unlocked,
}));
vi.mock("@/lib/server/share-guests", () => ({
  shareGuestCookieName: () => "mdy_share_guest_x",
  resolveShareGuest: async () => state.session,
}));
vi.mock("@/lib/server/request-ip", () => ({ getClientIp: () => "203.0.113.9" }));

/** `pages` rows: the shared root, one child below it, one page elsewhere. */
const PAGES = [
  { id: ROOT, parent_id: null },
  { id: CHILD, parent_id: ROOT },
  { id: OUTSIDE, parent_id: null },
];

function pagesQuery() {
  const filters: Record<string, unknown> = {};
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => { filters[column] = value; return query; },
    is: () => query,
    order: () => query,
    gt: () => query,
    limit: () => Promise.resolve({ data: state.rootLive ? PAGES : [], error: null }),
    maybeSingle: () => Promise.resolve({
      data: state.rootLive && filters.project_id === PROJECT
        ? PAGES.find((page) => page.id === filters.id) ?? null : null,
      error: null,
    }),
  };
  return query;
}
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({ from: () => pagesQuery() }),
}));

const { pageForActor, resolvePageActor, requireMember } = await import("@/lib/server/page-actor");
const { currentPageGuest } = await import("@/lib/server/page-guest");

function request(
  { share = true, method = "GET", origin, referer }: {
    share?: boolean; method?: string; origin?: string; referer?: string;
  } = {}
) {
  const headers = new Headers();
  if (share) headers.set("x-minddy-share", TOKEN);
  if (origin) headers.set("origin", origin);
  if (referer) headers.set("referer", referer);
  return new NextRequest("https://app.test/api/projects/x/pages", { method, headers });
}

function passwordShare(access: "read" | "comment" | "edit", includeChildren = true) {
  return {
    id: "share-1", token: TOKEN, level: "password", access, generation: 3,
    page_id: ROOT, include_children: includeChildren, password_hash: "h",
  };
}

beforeEach(() => {
  state.user = null;
  state.member = false;
  state.share = passwordShare("edit");
  state.unlocked = true;
  state.session = { id: GUEST, name: "Ada" };
  state.rootLive = true;
});

describe("resolvePageActor", () => {
  it("is the plain session check without a share header", async () => {
    const refused = await resolvePageActor(request({ share: false }), PROJECT, ROOT);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.response.status).toBe(401);

    state.user = { id: USER };
    const member = await resolvePageActor(request({ share: false }), PROJECT, ROOT);
    expect(member.ok && member.actor).toMatchObject({ kind: "member", id: USER, rateKey: USER });
  });

  it("keeps a project member a member when they open their own share link", async () => {
    state.user = { id: USER };
    state.member = true;
    const result = await resolvePageActor(request(), PROJECT, OUTSIDE);
    expect(result.ok && result.actor.kind).toBe("member");
  });

  it("serves a named guest what an edit link grants", async () => {
    const result = await resolvePageActor(request(), PROJECT, CHILD);
    expect(result.ok && result.actor).toMatchObject({
      kind: "guest", id: `guest:${GUEST}`, guestId: GUEST, name: "Ada",
      canComment: true, canWrite: true, rateKey: `guest:${GUEST}`,
    });
    // The page modules find the same guest behind that id, for this request.
    expect(currentPageGuest(`guest:${GUEST}`)?.shareId).toBe("share-1");
    expect(currentPageGuest(`guest:${USER}`)).toBeNull();
  });

  it("lets a comment link comment and not write", async () => {
    state.share = passwordShare("comment");
    const result = await resolvePageActor(request(), PROJECT, ROOT);
    expect(result.ok && result.actor).toMatchObject({ canComment: true, canWrite: false });
  });

  it("reads only, counted per address, until the guest gives a name", async () => {
    state.session = null;
    const result = await resolvePageActor(request(), PROJECT, ROOT);
    expect(result.ok && result.actor).toMatchObject({
      kind: "guest", id: "share:share-1", guestId: null, canComment: false, canWrite: false,
      rateKey: "share:share-1:203.0.113.9",
    });
  });

  it("never grants more than reading through a public link", async () => {
    state.share = { ...passwordShare("read"), level: "public", password_hash: null };
    const result = await resolvePageActor(request(), PROJECT, ROOT);
    expect(result.ok && result.actor).toMatchObject({ canComment: false, canWrite: false, guestId: null });
  });

  it("asks for the password again when the unlock cookie no longer matches", async () => {
    state.unlocked = false;
    const result = await resolvePageActor(request(), PROJECT, ROOT);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(401);
      expect(await result.response.json()).toMatchObject({ code: "share_locked" });
    }
  });

  it("answers not found for an unknown, disabled or foreign-project share", async () => {
    state.share = null;
    const unknown = await resolvePageActor(request(), PROJECT, ROOT);
    expect(!unknown.ok && unknown.response.status).toBe(404);

    state.share = passwordShare("edit");
    const foreign = await resolvePageActor(request(), "99999999-9999-4999-8999-999999999999", ROOT);
    expect(!foreign.ok && foreign.response.status).toBe(404);

    state.rootLive = false;
    const trashed = await resolvePageActor(request(), PROJECT, ROOT);
    expect(!trashed.ok && trashed.response.status).toBe(404);
  });

  it("keeps a guest inside the shared branch", async () => {
    const outside = await resolvePageActor(request(), PROJECT, OUTSIDE);
    expect(!outside.ok && outside.response.status).toBe(404);

    state.share = passwordShare("edit", false);
    const child = await resolvePageActor(request(), PROJECT, CHILD);
    expect(!child.ok && child.response.status).toBe(404);
    const root = await resolvePageActor(request(), PROJECT, ROOT);
    expect(root.ok).toBe(true);
  });

  it("refuses a guest write sent from another origin", async () => {
    const result = await resolvePageActor(
      request({ method: "POST", origin: "https://evil.test" }), PROJECT, ROOT);
    expect(!result.ok && result.response.status).toBe(403);
  });

  it("reads the share of a file request from the embedding page's address only", async () => {
    const referer = `https://app.test/p/${TOKEN}/${CHILD}`;
    const page = await resolvePageActor(request({ share: false, referer }), PROJECT, ROOT);
    expect(!page.ok && page.response.status).toBe(401);
    const file = await resolvePageActor(request({ share: false, referer }), PROJECT, null,
      { fileRequest: true });
    expect(file.ok && file.actor.kind).toBe("guest");
    const foreign = await resolvePageActor(
      request({ share: false, referer: `https://evil.test/p/${TOKEN}` }), PROJECT, null,
      { fileRequest: true });
    expect(!foreign.ok && foreign.response.status).toBe(401);
  });
});

describe("requireMember", () => {
  it("refuses a share guest outright and serves a signed-in member", async () => {
    const guest = await requireMember(request());
    expect(!guest.ok && guest.response.status).toBe(403);
    state.user = { id: USER };
    expect((await requireMember(request())).ok).toBe(true);
  });
});

// MIN-1106: the single-page read served a guest the root's real parent.
describe("pageForActor", () => {
  const guest = { kind: "guest", rootPageId: "root", rateKey: "g" } as unknown as Parameters<typeof pageForActor>[0];
  const row = { id: "root", parent_id: "outside", favorite: true, deleted_root_id: null, parent_block_removed: false, title: "Plan" };

  it("hides where the shared root hangs and the project's bookkeeping", () => {
    expect(pageForActor(guest, row)).toEqual({ id: "root", parent_id: null, favorite: false, title: "Plan" });
  });

  it("keeps a descendant's parent, which the guest can see", () => {
    expect(pageForActor(guest, { ...row, id: "child", parent_id: "root" }).parent_id).toBe("root");
  });

  it("leaves a member's row as it is", () => {
    const member = { kind: "member" } as unknown as Parameters<typeof pageForActor>[0];
    expect(pageForActor(member, row)).toBe(row);
  });
});
