import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  account: null as Record<string, unknown> | null,
  updateUserById: vi.fn(),
  attach: vi.fn(),
  send: vi.fn(),
  transactionalEmail: true,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/env-secrets", () => ({ requireSecret: () => "test-secret" }));
vi.mock("@/lib/server/capabilities", () => ({
  capability: (id: string) => ({ configured: id === "transactionalEmail" && mocks.transactionalEmail }),
}));
vi.mock("@/lib/runtime-config", () => ({ getRuntimeConfig: () => ({ public: { appUrl: "https://minddy.example.test" } }) }));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "u1" } }),
}));
vi.mock("@/lib/server/members", () => ({ attachPendingInvitations: mocks.attach }));
vi.mock("@/lib/server/address-verification-email", () => ({ sendAddressVerificationEmail: mocks.send }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: {
      admin: {
        getUserById: async () => ({ data: { user: mocks.account }, error: null }),
        updateUserById: mocks.updateUserById,
      },
    },
  }),
}));

const { GET, POST } = await import("@/app/api/account/verify-address/route");
const { addressVerificationToken } = await import("@/lib/server/address-trust");

const open = (token: string) =>
  new NextRequest(`https://minddy.example.test/api/account/verify-address?token=${encodeURIComponent(token)}`);
const outcome = (response: Response) => new URL(response.headers.get("location")!).searchParams.get("address");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.transactionalEmail = true;
  mocks.account = {
    id: "u1",
    email: "person@example.test",
    email_confirmed_at: "2026-12-01T00:00:00Z",
    app_metadata: { address_unverified: true },
    user_metadata: { locale: "fr" },
  };
  mocks.updateUserById.mockResolvedValue({ data: {}, error: null });
  mocks.attach.mockResolvedValue(undefined);
  mocks.send.mockResolvedValue(true);
});

describe("/api/account/verify-address (MIN-855)", () => {
  it("emails a link to the account's own address", async () => {
    const response = await POST(new NextRequest("https://minddy.example.test/api/account/verify-address", { method: "POST" }));
    expect(response.status).toBe(200);
    const [{ to, link, locale }] = mocks.send.mock.calls[0];
    expect({ to, locale }).toEqual({ to: "person@example.test", locale: "fr" });
    expect(new URL(link).searchParams.get("token")).toMatch(/^u1\.\d+\.[0-9a-f]{64}$/);
  });

  it("refuses to send without application email", async () => {
    mocks.transactionalEmail = false;
    const response = await POST(new NextRequest("https://minddy.example.test/api/account/verify-address", { method: "POST" }));
    expect(response.status).toBe(409);
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("verifies the address and attaches the invitations waiting on it", async () => {
    const response = await GET(open(addressVerificationToken("u1", "person@example.test", Date.now() + 60_000)));
    expect(outcome(response)).toBe("verified");
    expect(mocks.updateUserById).toHaveBeenCalledWith("u1", { app_metadata: { address_unverified: false } });
    expect(mocks.attach).toHaveBeenCalledWith(expect.objectContaining({
      id: "u1",
      app_metadata: { address_unverified: false },
    }));
  });

  it("rejects a link issued for another address or an altered one", async () => {
    const former = addressVerificationToken("u1", "former@example.test", Date.now() + 60_000);
    expect(outcome(await GET(open(former)))).toBe("invalid");
    expect(outcome(await GET(open("u1.9999999999999.deadbeef")))).toBe("invalid");
    expect(mocks.updateUserById).not.toHaveBeenCalled();
    expect(mocks.attach).not.toHaveBeenCalled();
  });
});
