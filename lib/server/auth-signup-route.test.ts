import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  authEmail: false,
  preview: false,
  signupsClosed: false,
  settings: vi.fn(),
  createUser: vi.fn(),
  updateUserById: vi.fn(),
  findByEmail: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/capabilities", () => ({
  capability: () => ({ configured: mocks.authEmail }),
}));
vi.mock("@/lib/env", () => ({ isPreviewEnv: () => mocks.preview }));
vi.mock("@/lib/runtime-config", () => ({
  getRuntimeConfig: () => ({
    public: { supabaseUrl: "https://supabase.example.test", supabaseAnonKey: "anon", signupsClosed: mocks.signupsClosed },
  }),
}));
vi.mock("@/lib/server/supabase-fetch", () => ({ supabaseServerFetch: mocks.settings }));
vi.mock("@/lib/server/auth-users", () => ({ findAuthUserByEmail: mocks.findByEmail }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { createUser: mocks.createUser, updateUserById: mocks.updateUserById } },
  }),
}));

const { POST } = await import("@/app/api/auth/signup/route");

let client = 0;
const signup = (body: unknown) => new NextRequest("https://minddy.example.test/api/auth/signup", {
  method: "POST",
  body: JSON.stringify(body),
  // A distinct client per request keeps the per-client limit out of the way.
  headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.0.${++client}` },
});
const valid = { email: " New.Person@Example.test ", password: "Correct-Horse9", data: { locale: "fr", full_name: "New Person", role: "admin" } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authEmail = false;
  mocks.preview = false;
  mocks.signupsClosed = false;
  mocks.settings.mockResolvedValue(new Response(JSON.stringify({ disable_signup: false })));
  mocks.createUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  mocks.updateUserById.mockResolvedValue({ data: {}, error: null });
  mocks.findByEmail.mockResolvedValue(null);
});

describe("POST /api/auth/signup (MIN-855)", () => {
  it("creates a confirmed account, marked unverified, with only the sign-up metadata", async () => {
    const response = await POST(signup(valid));
    expect(response.status).toBe(200);
    expect(mocks.createUser).toHaveBeenCalledWith({
      email: "new.person@example.test",
      password: "Correct-Horse9",
      email_confirm: true,
      user_metadata: { locale: "fr", full_name: "New Person" },
      app_metadata: { address_unverified: true },
    });
  });

  it("leaves sign-up to Supabase Auth when it delivers mail", async () => {
    mocks.authEmail = true;
    const response = await POST(signup(valid));
    expect(response.status).toBe(409);
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("keeps sign-ups closed when Supabase Auth closes them, or cannot say", async () => {
    mocks.settings.mockResolvedValueOnce(new Response(JSON.stringify({ disable_signup: true })));
    expect((await POST(signup(valid))).status).toBe(403);
    mocks.settings.mockRejectedValueOnce(new Error("offline"));
    expect((await POST(signup({ ...valid, email: "other@example.test" }))).status).toBe(403);
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("refuses every sign-up on the desktop app's local instance (MIN-1163)", async () => {
    mocks.signupsClosed = true;
    const response = await POST(signup(valid));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "signups_closed" });
    mocks.authEmail = true;
    expect((await POST(signup({ ...valid, email: "other@example.test" }))).status).toBe(403);
    expect(mocks.settings).not.toHaveBeenCalled();
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("refuses a password outside the policy and an address that is not one mailbox", async () => {
    expect((await POST(signup({ ...valid, password: "short" }))).status).toBe(400);
    expect((await POST(signup({ ...valid, email: "a@example.test, c@example.test" }))).status).toBe(400);
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("never takes over a confirmed account", async () => {
    mocks.createUser.mockResolvedValue({ data: null, error: { code: "email_exists", status: 422 } });
    mocks.findByEmail.mockResolvedValue({ id: "u0", email_confirmed_at: "2026-01-01T00:00:00Z" });
    const response = await POST(signup(valid));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "exists" });
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("never takes over an account confirmed by phone whose address is not (GHSA-r7g6-jjgr-mh3q)", async () => {
    mocks.createUser.mockResolvedValue({ data: null, error: { code: "email_exists", status: 422 } });
    mocks.findByEmail.mockResolvedValue({
      id: "u0",
      email_confirmed_at: null,
      phone_confirmed_at: "2026-01-01T00:00:00Z",
    });
    const response = await POST(signup(valid));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "exists" });
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("completes an account an earlier sign-up left unconfirmed", async () => {
    mocks.createUser.mockResolvedValue({ data: null, error: { code: "email_exists", status: 422 } });
    mocks.findByEmail.mockResolvedValue({ id: "u0", email_confirmed_at: null, user_metadata: { avatar_seed: "seed" } });
    expect((await POST(signup(valid))).status).toBe(200);
    expect(mocks.updateUserById).toHaveBeenCalledWith("u0", {
      password: "Correct-Horse9",
      email_confirm: true,
      user_metadata: { avatar_seed: "seed", locale: "fr", full_name: "New Person" },
      app_metadata: { address_unverified: true },
    });
  });
});
