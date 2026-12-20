import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The consent POST's CSRF guard (MIN-654). Behind a self-hosted relay, Next.js
 * gives route handlers the listening address as their URL, so the guard must
 * read the public host from `Host`, or every consent is refused and no MCP
 * client can connect.
 */

const validate = vi.fn();
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user-1" } }),
}));
vi.mock("@/lib/server/session-rate-limit", () => ({
  checkSessionRateLimit: () => ({ allowed: true }),
}));
vi.mock("@/lib/server/oauth/authorize-validation", () => ({
  validateAuthorizeRequest: (...args: unknown[]) => validate(...args),
  buildCallbackUrl: vi.fn(),
}));
vi.mock("@/lib/server/oauth/issuer", () => ({ oauthIssuer: () => "https://preview.minddy.app" }));
vi.mock("@/lib/server/oauth/grants", () => ({ ensureGrantWithActorKey: vi.fn() }));
vi.mock("@/lib/server/oauth/codes", () => ({ createAuthorizationCode: vi.fn() }));
vi.mock("@/lib/server/app-origin", () => ({ oauthAppOrigin: () => "https://preview.minddy.app" }));

const { POST } = await import("@/app/api/oauth/authorize/route");

function consent(headers: Record<string, string>): Promise<Response> {
  return POST(new NextRequest("https://0.0.0.0:3000/api/oauth/authorize", {
    method: "POST",
    headers: { host: "preview.minddy.app", "content-type": "application/x-www-form-urlencoded", ...headers },
    body: "decision=approve",
  })) as Promise<Response>;
}

beforeEach(() => {
  validate.mockReset();
  validate.mockResolvedValue({ kind: "invalid", reason: "reached validation" });
});

describe("POST /api/oauth/authorize, behind a relay", () => {
  it("accepts the consent form posted from the public host", async () => {
    const response = await consent({ origin: "https://preview.minddy.app", "sec-fetch-site": "same-origin" });
    expect(await response.json()).toMatchObject({ error_description: "reached validation" });
    expect(validate).toHaveBeenCalledOnce();
  });

  it.each([
    ["a foreign origin", { origin: "https://evil.example" }],
    ["no origin", {}],
    ["a cross-site fetch", { origin: "https://preview.minddy.app", "sec-fetch-site": "cross-site" }],
  ])("refuses %s", async (_case, headers) => {
    const response = await consent(headers);
    expect(response.status).toBe(403);
    expect(validate).not.toHaveBeenCalled();
  });
});
