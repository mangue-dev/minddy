import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * GET /api/link-preview: a signed-in user only, a valid http(s) address only,
 * rate limited per user before the server requests anything.
 */

const mocks = vi.hoisted(() => ({
  authed: vi.fn(),
  allowed: vi.fn(),
  resolve: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/api-auth", async () => {
  const { NextResponse } = await import("next/server");
  return {
    getAuthedUser: async () =>
      mocks.authed()
        ? { ok: true, user: { id: "user-1" } }
        : { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) },
  };
});
vi.mock("@/lib/server/session-rate-limit", () => ({
  checkSessionRateLimit: () => (mocks.allowed() ? { allowed: true } : { allowed: false, retryAfter: 30 }),
}));
vi.mock("@/lib/server/link-card", () => {
  class LinkCardUrlError extends Error {}
  return { LinkCardUrlError, resolveLinkCard: mocks.resolve };
});

const { GET } = await import("@/app/api/link-preview/route");
const { LinkCardUrlError } = await import("@/lib/server/link-card");

const get = (url: string | null) =>
  GET(new NextRequest(
    `https://minddy.app/api/link-preview${url === null ? "" : `?url=${encodeURIComponent(url)}`}`,
  ));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authed.mockReturnValue(true);
  mocks.allowed.mockReturnValue(true);
  mocks.resolve.mockImplementation(async (link: URL) => ({
    url: link.toString(),
    title: "Title",
    description: null,
    image: null,
    site_name: null,
    favicon: null,
  }));
});

describe("GET /api/link-preview", () => {
  it("answers 401 to a signed-out request without reading the link", async () => {
    mocks.authed.mockReturnValue(false);
    const response = await get("https://example.com/");
    expect(response.status).toBe(401);
    expect(mocks.resolve).not.toHaveBeenCalled();
  });

  it.each([
    ["no address", null],
    ["a relative address", "/projects/min-3f2a9c81"],
    ["a javascript address", "javascript:alert(1)"],
    ["a file address", "file:///etc/passwd"],
    ["an address with credentials", "https://user:pass@example.com/"],
    ["an address that is too long", `https://example.com/${"a".repeat(2100)}`],
  ])("answers 400 to %s", async (_label, url) => {
    const response = await get(url);
    expect(response.status).toBe(400);
    expect(mocks.resolve).not.toHaveBeenCalled();
  });

  it("returns the card with a private browser cache, without the fragment", async () => {
    const response = await get("https://example.com/post#section");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, max-age=3600");
    expect(await response.json()).toMatchObject({ url: "https://example.com/post", title: "Title" });
    expect(mocks.resolve.mock.calls[0][0].toString()).toBe("https://example.com/post");
  });

  it("answers 429 once the user's budget is spent", async () => {
    mocks.allowed.mockReturnValue(false);
    const response = await get("https://example.com/");
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
    expect(mocks.resolve).not.toHaveBeenCalled();
  });

  it("answers 400 to an address the guards refuse", async () => {
    mocks.resolve.mockRejectedValue(new LinkCardUrlError());
    const response = await get("http://192.168.1.50/");
    expect(response.status).toBe(400);
  });
});
