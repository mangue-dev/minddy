import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * MIN-857 — an administrator gives or takes back the admin role from the
 * account sheet. The role lives in `app_metadata`, which only the service key
 * writes, and the last administrator cannot lose it.
 */

const mocks = vi.hoisted(() => ({
  authed: vi.fn(),
  fresh: vi.fn(),
  getUserById: vi.fn(),
  updateUserById: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/admin", async () => {
  const { NextResponse } = await import("next/server");
  return {
    getAuthedAdmin: async () =>
      (await mocks.authed())
        ? { ok: true, user: { id: "actor" }, claims: { aal: "aal2" } }
        : { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) },
    // The rule itself is covered by admin.test.ts.
    hasFreshAdminFactor: () => mocks.fresh(),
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
  mocks.fresh.mockReturnValue(true);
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

  it("counts a confirmed account of ADMIN_EMAILS as another administrator", async () => {
    process.env.ADMIN_EMAILS = "owner@example.test";
    mocks.rpc.mockImplementation(async (name: string) => name === "get_admin_account"
      ? { data: [{ user_id: OTHER, email: "owner@example.test", email_confirmed: true }], error: null }
      : { data: [{ user_id: TARGET }], error: null });
    mocks.getUserById.mockResolvedValue(target("admin"));
    expect((await post({ userId: TARGET, admin: false })).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("get_admin_account", { p_email: "owner@example.test", p_user_id: null });
  });

  it("does not count an address of ADMIN_EMAILS that no confirmed account holds", async () => {
    process.env.ADMIN_EMAILS = "nobody@example.test, pending@example.test";
    mocks.rpc.mockImplementation(async (name: string, args?: { p_email?: string }) => {
      if (name !== "get_admin_account") return { data: [{ user_id: TARGET }], error: null };
      return args?.p_email === "pending@example.test"
        ? { data: [{ user_id: OTHER, email: "pending@example.test", email_confirmed: false }], error: null }
        : { data: [], error: null };
    });
    mocks.getUserById.mockResolvedValue(target("admin"));
    expect((await post({ userId: TARGET, admin: false })).status).toBe(409);
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("refuses to remove the last administrator", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ user_id: TARGET }], error: null });
    mocks.getUserById.mockResolvedValue(target("admin"));
    const response = await post({ userId: TARGET, admin: false });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({ error: "last_admin", code: "last_admin" });
    expect(mocks.updateUserById).not.toHaveBeenCalled();

    // Its own address in ADMIN_EMAILS does not count as somebody else.
    process.env.ADMIN_EMAILS = "member@example.test";
    expect((await post({ userId: TARGET, admin: false })).status).toBe(409);
  });

  it("never leaves the instance without an administrator when two remove each other at once", async () => {
    // One account store for both requests: every call yields, so the two
    // removals interleave as concurrent requests would.
    const roles = new Map([[TARGET, "admin"], [OTHER, "admin"]]);
    mocks.getUserById.mockImplementation(async (id: string) =>
      ({ data: { user: { id, email: `${id}@example.test`, app_metadata: { role: roles.get(id) ?? null } } }, error: null }));
    mocks.rpc.mockImplementation(async (name: string) => name === "get_role_admin_accounts"
      ? { data: [...roles].filter(([, role]) => role === "admin").map(([user_id]) => ({ user_id })), error: null }
      : { data: [], error: null });
    mocks.updateUserById.mockImplementation(async (id: string, { app_metadata }: { app_metadata: { role: string | null } }) => {
      roles.set(id, app_metadata.role ?? "");
      return { error: null };
    });

    const responses = await Promise.all([post({ userId: TARGET, admin: false }), post({ userId: OTHER, admin: false })]);

    expect([...roles.values()].filter((role) => role === "admin").length).toBeGreaterThan(0);
    expect(responses.some((response) => response.status === 409)).toBe(true);
  });

  it("gives the role back when another administrator left while it was being removed", async () => {
    mocks.getUserById.mockResolvedValue(target("admin"));
    mocks.rpc
      .mockResolvedValueOnce({ data: [{ user_id: TARGET }, { user_id: OTHER }], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const response = await post({ userId: TARGET, admin: false });
    expect(response.status).toBe(409);
    expect(mocks.updateUserById).toHaveBeenNthCalledWith(1, TARGET, { app_metadata: { role: null } });
    expect(mocks.updateUserById).toHaveBeenNthCalledWith(2, TARGET, { app_metadata: { role: "admin" } });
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

  it("asks for a recent second factor, as ADMIN_EMAILS does", async () => {
    mocks.fresh.mockReturnValue(false);
    for (const admin of [true, false]) {
      const response = await post({ userId: TARGET, admin });
      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toMatchObject({ code: "reauth_required" });
    }
    expect(mocks.getUserById).not.toHaveBeenCalled();
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("is for administrators only", async () => {
    mocks.authed.mockResolvedValue(false);
    expect((await post({ userId: TARGET, admin: true })).status).toBe(403);
    expect(mocks.getUserById).not.toHaveBeenCalled();
  });
});
