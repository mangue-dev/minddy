import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ authEmail: false, status: vi.fn(), findByEmail: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/capabilities", () => ({ capability: () => ({ configured: mocks.authEmail }) }));
vi.mock("@/lib/server/auth-users", () => ({ findAuthUserByEmail: mocks.findByEmail }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ rpc: mocks.status }) }));

const { POST } = await import("@/app/api/auth/lookup/route");

let client = 0;
async function lookup() {
  const response = await POST(new NextRequest("https://minddy.example.test/api/auth/lookup", {
    method: "POST",
    body: JSON.stringify({ email: `person-${++client}@example.test` }),
    // A distinct client per request keeps the per-client limit out of the way.
    headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.1.${client}` },
  }));
  return ((await response.json()) as { status: string }).status;
}

beforeEach(() => {
  mocks.authEmail = false;
  mocks.status.mockResolvedValue({ data: "password", error: null });
});

describe("POST /api/auth/lookup on an instance without Auth mail", () => {
  it("offers to create an account an earlier sign-up left unconfirmed", async () => {
    mocks.findByEmail.mockResolvedValue({ email_confirmed_at: null });
    expect(await lookup()).toBe("new");
  });

  it("asks for the password of an account confirmed by address or by phone (GHSA-r7g6-jjgr-mh3q)", async () => {
    mocks.findByEmail.mockResolvedValue({ email_confirmed_at: "2026-01-01T00:00:00Z" });
    expect(await lookup()).toBe("password");
    mocks.findByEmail.mockResolvedValue({ email_confirmed_at: null, phone_confirmed_at: "2026-01-01T00:00:00Z" });
    expect(await lookup()).toBe("password");
  });
});
