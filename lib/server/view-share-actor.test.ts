import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * MIN-1060: who a board request acts for when it names a share. The header
 * opens nothing by itself.
 */

vi.mock("server-only", () => ({}));

const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "22222222-2222-4222-8222-222222222222";
const VIEW = "33333333-3333-4333-8333-333333333333";
const OWNER = "44444444-4444-4444-8444-444444444444";
const TOKEN = "share-token-abcdefghijklmnop";

const state = {
  target: null as Record<string, unknown> | null,
  unlocked: true,
};

function viewTarget(overrides: Record<string, unknown> = {}) {
  return {
    kind: "view",
    share: { id: "share-1", token: TOKEN, level: "password", password_hash: "h", created_by: OWNER, generation: 3 },
    view: { id: VIEW, project_id: PROJECT, user_id: null, filters: { priority: ["high"] }, sort: "manual", display: {} },
    project: { id: PROJECT, key: "MIN", name: "Minddy", owner_id: OWNER },
    ...overrides,
  };
}

vi.mock("@/lib/server/view-shares", () => ({
  getPublicShareTarget: async (token: string) => token === TOKEN ? state.target : null,
}));
vi.mock("@/lib/server/share-unlock", () => ({ shareUnlockedBy: () => state.unlocked }));
vi.mock("@/lib/server/request-ip", () => ({ getClientIp: () => "203.0.113.9" }));

const { viewShareGuestOfRequest } = await import("@/lib/server/view-share-actor");

function request({ share = true, method = "GET", origin }: {
  share?: boolean; method?: string; origin?: string;
} = {}) {
  const headers = new Headers();
  if (share) headers.set("x-minddy-share", TOKEN);
  if (origin) headers.set("origin", origin);
  return new NextRequest("https://app.test/api/projects/x/issues", { method, headers });
}

async function refusalOf(result: Awaited<ReturnType<typeof viewShareGuestOfRequest>>) {
  if (!result || !("response" in result)) throw new Error("expected a refusal");
  return { status: result.response.status, body: await result.response.json(), other: result.otherTarget };
}

describe("viewShareGuestOfRequest", () => {
  beforeEach(() => {
    state.target = viewTarget();
    state.unlocked = true;
  });

  it("leaves a request that names no share to the route's own session check", async () => {
    expect(await viewShareGuestOfRequest(request({ share: false }), PROJECT)).toBeNull();
  });

  it("resolves the guest of an unlocked view share with the view's own filters", async () => {
    const result = await viewShareGuestOfRequest(request(), PROJECT);
    expect(result).toMatchObject({
      guest: {
        kind: "view-guest", id: "share:share-1", projectId: PROJECT, viewId: VIEW,
        myUserId: OWNER, generation: 3, rateKey: "share:share-1:203.0.113.9",
        config: { filters: { priority: ["high"] }, sort: "manual" },
      },
    });
  });

  it("resolves an '@me' filter against the owner of a personal view", async () => {
    const target = viewTarget();
    (target.view as Record<string, unknown>).user_id = "view-owner";
    state.target = target;
    const result = await viewShareGuestOfRequest(request(), PROJECT);
    expect(result).toMatchObject({ guest: { myUserId: "view-owner" } });
  });

  it("serves a signed-in member of the project as a guest: the link shows what a visitor gets", async () => {
    expect(await viewShareGuestOfRequest(request(), PROJECT)).toMatchObject({ guest: { viewId: VIEW } });
  });

  it("answers 404 for an unknown or disabled share", async () => {
    state.target = null;
    expect(await refusalOf(await viewShareGuestOfRequest(request(), PROJECT))).toMatchObject({ status: 404 });
  });

  it("answers 404 for a share of another project than the route names", async () => {
    expect(await refusalOf(await viewShareGuestOfRequest(request(), OTHER_PROJECT)))
      .toMatchObject({ status: 404 });
  });

  it("flags a page share so a route that serves both can try the page resolver", async () => {
    state.target = { ...viewTarget(), kind: "page" };
    expect(await refusalOf(await viewShareGuestOfRequest(request(), PROJECT)))
      .toMatchObject({ status: 404, other: true });
  });

  it("asks for the password again when the share is not unlocked in this browser", async () => {
    state.unlocked = false;
    expect(await refusalOf(await viewShareGuestOfRequest(request(), PROJECT)))
      .toMatchObject({ status: 401, body: { code: "share_locked" } });
  });

  it("refuses a mutating request that names a share from another origin", async () => {
    const result = await viewShareGuestOfRequest(
      request({ method: "POST", origin: "https://evil.test" }), PROJECT);
    expect(await refusalOf(result)).toMatchObject({ status: 403 });
  });

  it("resolves the project from the share when the route names none", async () => {
    expect(await viewShareGuestOfRequest(request(), null)).toMatchObject({ guest: { projectId: PROJECT } });
  });
});
