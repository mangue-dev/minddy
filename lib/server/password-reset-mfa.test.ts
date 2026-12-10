import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const updateUser = vi.fn();
const signOut = vi.fn();
const liveMfaAbortSignal = vi.fn();
let claims: Record<string, unknown> = {};

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getClaims: async () => ({ data: { claims }, error: null }),
      updateUser: (...args: unknown[]) => updateUser(...args),
      signOut: (...args: unknown[]) => signOut(...args),
    },
  }),
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: (name: string) => ({
      abortSignal: (signal: AbortSignal) =>
        liveMfaAbortSignal(name, signal),
    }),
  }),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const { POST } = await import("@/app/api/account/password/reset/route");

const VALID_PASSWORD = "Stronger9Password";

function call(body: unknown): Promise<Response> {
  return POST(
    new NextRequest("https://www.minddy.app/api/account/password/reset", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  ) as unknown as Promise<Response>;
}

beforeEach(() => {
  claims = {
    sub: "user-1",
    session_id: "22222222-2222-4222-8222-222222222222",
    email: "jane@example.com",
    aal: "aal1",
    amr: [{ method: "recovery", timestamp: Math.floor(Date.now() / 1000) - 60 }],
    app_metadata: { mfa_enabled: true },
  };
  signOut.mockReset();
  signOut.mockResolvedValue({ error: null });
  updateUser.mockReset();
  updateUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  liveMfaAbortSignal.mockReset();
  liveMfaAbortSignal.mockImplementation(async () => ({
    data: {
      sessionActive: true,
      mfaAllowed:
        claims.aal === "aal2" ||
        (claims.aal === "aal1" &&
          (claims.app_metadata as { mfa_enabled?: boolean }).mfa_enabled !== true),
    },
    error: null,
  }));
});

describe("POST /api/account/password/reset", () => {
  it("rejects a direct reset request before MFA completion", async () => {
    const response = await call({ password: VALID_PASSWORD });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "mfa_required" });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("ignores client-supplied MFA claims and trusts the signed session only", async () => {
    const response = await call({
      password: VALID_PASSWORD,
      mfaVerified: true,
      aal: "aal2",
    });

    expect(response.status).toBe(403);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("completes the reset with a verified AAL2 session", async () => {
    claims.aal = "aal2";
    claims.amr = [
      { method: "recovery", timestamp: Math.floor(Date.now() / 1000) - 60 },
      { method: "totp", timestamp: Math.floor(Date.now() / 1000) - 30 },
    ];

    const response = await call({ password: VALID_PASSWORD });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(updateUser).toHaveBeenCalledWith({ password: VALID_PASSWORD });
  });

  it("rejects a stale AAL2 session before changing the password", async () => {
    claims.aal = "aal2";
    claims.amr = [
      { method: "recovery", timestamp: Math.floor(Date.now() / 1000) - 60 },
      { method: "totp", timestamp: Math.floor(Date.now() / 1000) - 7200 },
    ];

    const response = await call({ password: VALID_PASSWORD });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "reauth_required" });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("keeps password reset available to accounts without MFA", async () => {
    claims.app_metadata = {};

    const response = await call({ password: VALID_PASSWORD });

    expect(response.status).toBe(200);
    expect(updateUser).toHaveBeenCalledOnce();
    expect(signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  it("refuses a session that is neither a recent recovery nor a recent sign-in (MIN-1106)", async () => {
    claims.app_metadata = {};
    const now = Math.floor(Date.now() / 1000);
    for (const amr of [
      [],
      [{ method: "password", timestamp: now - 7200 }],
      [{ method: "recovery", timestamp: now - 7200 }],
    ]) {
      claims.amr = amr;
      const response = await call({ password: VALID_PASSWORD });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({ code: "reauth_required" });
    }
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("accepts a password change right after signing in", async () => {
    claims.app_metadata = {};
    claims.amr = [{ method: "password", timestamp: Math.floor(Date.now() / 1000) - 60 }];
    expect((await call({ password: VALID_PASSWORD })).status).toBe(200);
  });
});
