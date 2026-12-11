import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * MIN-857 — an administrator gives or takes back the admin role from the
 * account sheet. The role lives in `app_metadata`, which only the service key
 * writes, and the last administrator cannot lose it.
 */

const mocks = vi.hoisted(() => ({ authed: vi.fn(), getUserById: vi.fn(), updateUserById: vi.fn(), rpc: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/admin", async () => {
  const { NextResponse } = await import("next/server");
  return {
    getAuthedAdmin: async () =>
      (await mocks.authed())
        ? { ok: true, user: { id: "actor" } }
        : { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) },
    hasAdminRole: (user: { app_metadata?: { role?: string } }) => user?.app_metadata?.role === "admin",
    isAdminEmail: (email: string | undefined) =>
      (process.env.ADMIN_EMAILS ?? "").split(",").map((value) => value.trim()).includes(email ?? ""),
  };
});
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById: mocks.getUserById, updateUserById: mocks.updateUserById } },
    rpc: mocks.rpc,
  }),
}));
vi.mock("@/lib/server/usage", () => ({ getUserUsage: vi.fn() }));
vi.mock("@/lib/server/billing-accounts", () => ({}));
vi.mock("@/lib/managed-services", () => ({ isManagedAiEnabled: () => false }));

const { POST } = await import("@/app/api/admin/users/role/route");
const TARGET = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const post = (body: unknown) =>
  POST(new NextRequest("https://minddy.app/api/admin/users/role", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  }));

function target(role?: string, email = "member@example.test") {
  return { data: { user: { id: TARGET, email, app_metadata: role ? { role } : {} } }, error: null };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.ADMIN_EMAILS = "";
  mocks.authed.mockResolvedValue(true);
  mocks.getUserById.mockResolvedValue(target());
  mocks.updateUserById.mockResolvedValue({ error: null });
  mocks.rpc.mockResolvedValue({ data: [{ user_id: TARGET }, { user_id: OTHER }], error: null });
});

describe("POST /api/admin/users/role", () => {
  it("gives the role through app_metadata", async () => {
    const response = await post({ userId: TARGET, admin: true });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ administrator: { role: true, allowlisted: false } });
    expect(mocks.updateUserById).toHaveBeenCalledWith(TARGET, { app_metadata: { role: "admin" } });
  });

  it("takes the role back while another administrator remains", async () => {
    mocks.getUserById.mockResolvedValue(target("admin"));
    const response = await post({ userId: TARGET, admin: false });
    expect(response.status).toBe(200);
    expect(mocks.updateUserById).toHaveBeenCalledWith(TARGET, { app_metadata: { role: null } });
  });

  it("counts an address of ADMIN_EMAILS as another administrator", async () => {
    process.env.ADMIN_EMAILS = "owner@example.test";
    mocks.rpc.mockResolvedValue({ data: [{ user_id: TARGET }], error: null });
    mocks.getUserById.mockResolvedValue(target("admin"));
    expect((await post({ userId: TARGET, admin: false })).status).toBe(200);
  });

  it("refuses to remove the last administrator", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ user_id: TARGET }], error: null });
    mocks.getUserById.mockResolvedValue(target("admin"));
    const response = await post({ userId: TARGET, admin: false });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({ error: "last_admin" });
    expect(mocks.updateUserById).not.toHaveBeenCalled();

    // Its own address in ADMIN_EMAILS does not count as somebody else.
    process.env.ADMIN_EMAILS = "member@example.test";
    expect((await post({ userId: TARGET, admin: false })).status).toBe(409);
  });

  it("writes nothing when the role is already as asked", async () => {
    mocks.getUserById.mockResolvedValue(target("admin"));
    expect((await post({ userId: TARGET, admin: true })).status).toBe(200);
    expect(mocks.updateUserById).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("validates its input and the account", async () => {
    expect((await post({ userId: "nope", admin: true })).status).toBe(400);
    expect((await post({ userId: TARGET, admin: "yes" })).status).toBe(400);
    mocks.getUserById.mockResolvedValue({ data: { user: null }, error: { message: "not found" } });
    expect((await post({ userId: TARGET, admin: true })).status).toBe(404);
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("is for administrators only", async () => {
    mocks.authed.mockResolvedValue(false);
    expect((await post({ userId: TARGET, admin: true })).status).toBe(403);
    expect(mocks.getUserById).not.toHaveBeenCalled();
  });
});
