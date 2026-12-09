import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * MIN-1105: the desktop and mobile apps open their session in the window,
 * then ask the server for the arrival the web's /auth/callback runs.
 */

const mocks = vi.hoisted(() => ({
  completeAuthArrival: vi.fn(async () => {}),
  authed: true,
}));

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => mocks.authed
    ? { ok: true, user: { id: "u1" } }
    : { ok: false, response: new Response(null, { status: 401 }) },
}));
vi.mock("@/lib/server/session-rate-limit", () => ({
  checkSessionRateLimit: () => ({ allowed: true }),
}));
vi.mock("@/lib/server/auth-arrival", () => ({ completeAuthArrival: mocks.completeAuthArrival }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: async (id: string) => ({
      data: { user: { id, created_at: "2026-12-09T10:00:00Z", last_sign_in_at: "2026-12-09T10:00:01Z" } },
      error: null,
    }) } },
  }),
}));

const { POST } = await import("@/app/api/auth/arrival/route");

const post = (body: unknown) => POST(new NextRequest("https://minddy.test/api/auth/arrival", {
  method: "POST",
  body: JSON.stringify(body),
}));

beforeEach(() => {
  mocks.completeAuthArrival.mockClear();
  mocks.authed = true;
});

describe("POST /api/auth/arrival", () => {
  it("runs the arrival on the full account, with the channel the window names", async () => {
    expect((await post({ channel: "email_confirmation" })).status).toBe(200);
    expect(mocks.completeAuthArrival).toHaveBeenCalledWith(
      expect.objectContaining({ id: "u1", created_at: "2026-12-09T10:00:00Z" }),
      "email_confirmation",
    );
    await post({ channel: "anything" });
    expect(mocks.completeAuthArrival).toHaveBeenLastCalledWith(expect.anything(), "oauth");
  });

  it("does nothing without a session", async () => {
    mocks.authed = false;
    expect((await post({})).status).toBe(401);
    expect(mocks.completeAuthArrival).not.toHaveBeenCalled();
  });
});
