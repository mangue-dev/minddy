import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The admin boundary revalidates the signed session against live Auth state.
 * This closes the access-token lifetime after role, allowlist, MFA, password,
 * or session revocation and never trusts user-writable metadata.
 */

const ADMIN = "11111111-1111-4111-8111-111111111111";
const OTHER_USER = "22222222-2222-4222-8222-222222222222";
const SESSION = "33333333-3333-4333-8333-333333333333";
const getUserById = vi.fn();
const rpc = vi.fn();

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: { admin: { getUserById } },
    rpc,
  }),
}));

const { getAdminAccess, hasFreshAdminFactor, isAdminAccountLive, isAdminUser } = await import("./admin");

function account(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      user: {
        id: ADMIN,
        email: "boss@minddy.app",
        email_confirmed_at: "2026-08-01T00:00:00.000Z",
        app_metadata: { mfa_enabled: true },
        factors: [{ id: "factor-1", status: "verified" }],
        ...overrides,
      },
    },
    error: null,
  };
}

function claims(overrides: Record<string, unknown> = {}) {
  return {
    sub: ADMIN,
    aal: "aal2",
    session_id: SESSION,
    amr: [{ method: "totp", timestamp: 1_788_739_200 }],
    ...overrides,
  };
}

const LOCAL_KEYS = ["MINDDY_LOCAL_OWNER_ADMIN", "MINDDY_EDITION", "MINDDY_PUBLIC_APP_URL"] as const;

beforeEach(() => {
  process.env.ADMIN_EMAILS = "boss@minddy.app, second@minddy.app";
  for (const key of LOCAL_KEYS) delete process.env[key];
  getUserById.mockReset();
  rpc.mockReset();
  getUserById.mockResolvedValue(account());
  rpc.mockResolvedValue({
    data: { sessionActive: true, mfaAllowed: true },
    error: null,
  });
});

describe("isAdminUser", () => {
  it("accepts a confirmed live allowlisted account with MFA and an active AAL2 session", async () => {
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(true);
    expect(getUserById).toHaveBeenCalledWith(ADMIN);
    expect(rpc).toHaveBeenCalledWith("auth_authorization_state", {
      p_user: ADMIN,
      p_session: SESSION,
      p_aal: "aal2",
      p_amr: [{ method: "totp", timestamp: 1_788_739_200 }],
    });
  });

  it("accepts the live admin role only with MFA and an active AAL2 session", async () => {
    getUserById.mockResolvedValue(
      account({
        email: undefined,
        email_confirmed_at: null,
        app_metadata: { role: "admin", mfa_enabled: true },
      }),
    );

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(true);
  });

  it("rejects an allowlisted address whose live account is unconfirmed", async () => {
    getUserById.mockResolvedValue(account({ email_confirmed_at: null }));

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("compares the allowlist with the live account address", async () => {
    getUserById.mockResolvedValue(account({ email: "someone@example.test" }));

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects both admin sources when the live MFA flag is absent", async () => {
    getUserById.mockResolvedValue(
      account({ app_metadata: { role: "admin" } }),
    );
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);

    getUserById.mockResolvedValue(account({ app_metadata: {} }));
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects an admin whose live verified factor was removed", async () => {
    getUserById.mockResolvedValue(account({ factors: [] }));

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects a currently banned admin account", async () => {
    getUserById.mockResolvedValue(
      account({ banned_until: "2999-01-01T00:00:00.000Z" }),
    );

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects an old AAL1 token after MFA enrollment without privileged IO", async () => {
    await expect(
      isAdminUser({ id: ADMIN }, claims({ aal: "aal1" })),
    ).resolves.toBe(false);
    expect(getUserById).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a revoked session while its old AAL2 token is still signed", async () => {
    rpc.mockResolvedValue({
      data: { sessionActive: false, mfaAllowed: true },
      error: null,
    });

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects an old AAL2 AMR epoch after replacement-factor verification", async () => {
    rpc.mockResolvedValue({
      data: { sessionActive: true, mfaAllowed: false },
      error: null,
    });

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects mismatched subjects and missing or malformed session identifiers", async () => {
    await expect(
      isAdminUser({ id: ADMIN }, claims({ sub: OTHER_USER })),
    ).resolves.toBe(false);
    await expect(
      isAdminUser({ id: ADMIN }, claims({ session_id: undefined })),
    ).resolves.toBe(false);
    await expect(
      isAdminUser({ id: ADMIN }, claims({ session_id: "not-a-uuid" })),
    ).resolves.toBe(false);
    expect(getUserById).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a live account identifier that differs from the signed subject", async () => {
    getUserById.mockResolvedValue(account({ id: OTHER_USER }));

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rechecks live role and MFA state on every request", async () => {
    getUserById
      .mockResolvedValueOnce(
        account({
          email: "not-allowlisted@example.test",
          app_metadata: { role: "admin", mfa_enabled: true },
        }),
      )
      .mockResolvedValueOnce(
        account({
          email: "not-allowlisted@example.test",
          app_metadata: { role: "member", mfa_enabled: false },
        }),
      );

    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(true);
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
    expect(getUserById).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("fails closed when either live lookup fails", async () => {
    getUserById.mockRejectedValueOnce(new Error("Auth unavailable"));
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);

    getUserById.mockResolvedValue(account());
    rpc.mockResolvedValue({ data: null, error: { message: "database unavailable" } });
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(false);
  });

  it("rejects a missing user", async () => {
    await expect(isAdminUser(null, claims())).resolves.toBe(false);
  });
});

describe("isAdminAccountLive (MIN-944)", () => {
  it("accepts an admin account with two-factor authentication, without any session lookup", async () => {
    await expect(isAdminAccountLive(ADMIN)).resolves.toBe(true);
    expect(getUserById).toHaveBeenCalledWith(ADMIN);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects an account that lost its role, its factor or its MFA, or is banned", async () => {
    for (const overrides of [
      { email: "someone@example.test" },
      { factors: [] },
      { app_metadata: {} },
      { banned_until: "2999-01-01T00:00:00.000Z" },
    ]) {
      getUserById.mockResolvedValue(account(overrides));
      await expect(isAdminAccountLive(ADMIN)).resolves.toBe(false);
    }
  });

  it("denies when the account cannot be read or the id is not one", async () => {
    getUserById.mockRejectedValue(new Error("auth down"));
    await expect(isAdminAccountLive(ADMIN)).resolves.toBe(false);
    getUserById.mockReset();
    await expect(isAdminAccountLive("not-an-id")).resolves.toBe(false);
    expect(getUserById).not.toHaveBeenCalled();
  });
});

/** An admin account that never enrolled a factor, on an AAL1 session. */
const unenrolled = () => account({ app_metadata: {}, factors: [] });
const aal1 = () => claims({ aal: "aal1", amr: [{ method: "password", timestamp: 1_788_739_200 }], email: "boss@minddy.app" });

function setLocal(env: Partial<Record<(typeof LOCAL_KEYS)[number], string>>) {
  for (const [key, value] of Object.entries(env)) process.env[key] = value;
}

describe("the desktop app's local owner (MIN-857)", () => {
  it("lets an administrator in without a second factor on a local instance with the marker", async () => {
    setLocal({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "self-hosted", MINDDY_PUBLIC_APP_URL: "http://localhost:6463" });
    getUserById.mockResolvedValue(unenrolled());

    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(true);
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("admin");
    await expect(isAdminAccountLive(ADMIN)).resolves.toBe(true);
  });

  it("still requires an admin address or role, an active session and an unbanned account", async () => {
    setLocal({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_PUBLIC_APP_URL: "http://127.0.0.1:6463" });
    getUserById.mockResolvedValue(account({ app_metadata: {}, factors: [], email: "someone@example.test" }));
    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);

    getUserById.mockResolvedValue(account({ app_metadata: {}, factors: [], banned_until: "2999-01-01T00:00:00.000Z" }));
    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);

    getUserById.mockResolvedValue(unenrolled());
    rpc.mockResolvedValue({ data: { sessionActive: false, mfaAllowed: true }, error: null });
    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);
  });

  it("keeps the usual rule on a local instance without the marker", async () => {
    setLocal({ MINDDY_EDITION: "self-hosted", MINDDY_PUBLIC_APP_URL: "http://localhost:6463" });
    getUserById.mockResolvedValue(unenrolled());

    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("needsTwoFactor");
    await expect(isAdminAccountLive(ADMIN)).resolves.toBe(false);
  });

  it("refuses the marker on a server address, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setLocal({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "self-hosted", MINDDY_PUBLIC_APP_URL: "https://minddy.example.com" });
    getUserById.mockResolvedValue(unenrolled());

    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("needsTwoFactor");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("MINDDY_LOCAL_OWNER_ADMIN is ignored"));
    warn.mockRestore();
  });

  it("leaves Cloud unchanged, even on a loopback address with the marker", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    setLocal({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "cloud", MINDDY_PUBLIC_APP_URL: "http://localhost:3000" });
    getUserById.mockResolvedValue(unenrolled());

    await expect(isAdminUser({ id: ADMIN }, aal1())).resolves.toBe(false);
    getUserById.mockResolvedValue(account());
    await expect(isAdminUser({ id: ADMIN }, claims())).resolves.toBe(true);
  });
});

describe("hasFreshAdminFactor (MIN-857)", () => {
  const now = Math.floor(Date.now() / 1000);
  const totp = (age: number) => ({ aal: "aal2", amr: [{ method: "totp", timestamp: now - age }] });
  const password = (age: number, appMetadata: Record<string, unknown> = {}) =>
    ({ aal: "aal1", amr: [{ method: "password", timestamp: now - age }], app_metadata: appMetadata });

  it("asks for a second factor presented in the last minutes", () => {
    expect(hasFreshAdminFactor(totp(60))).toBe(true);
    expect(hasFreshAdminFactor(totp(3_600))).toBe(false);
    expect(hasFreshAdminFactor(password(60))).toBe(false);
  });

  it("takes a recent sign-in on the local owner's instance, for an account without a second factor", () => {
    setLocal({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "self-hosted", MINDDY_PUBLIC_APP_URL: "http://localhost:6463" });
    expect(hasFreshAdminFactor(password(60))).toBe(true);
    expect(hasFreshAdminFactor(password(3_600))).toBe(false);
    expect(hasFreshAdminFactor(password(60, { mfa_enabled: true }))).toBe(false);
  });
});

describe("getAdminAccess (MIN-857)", () => {
  it("tells an administrator without a second factor to enable one", async () => {
    getUserById.mockResolvedValue(unenrolled());
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("needsTwoFactor");
  });

  it("reports an enrolled administrator on an AAL2 session as admin, and on AAL1 as nothing", async () => {
    await expect(getAdminAccess({ id: ADMIN }, claims())).resolves.toBe("admin");
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("none");
  });

  it("makes no lookup for an AAL1 session whose claims name no admin address or role", async () => {
    await expect(
      getAdminAccess({ id: ADMIN }, claims({ aal: "aal1", email: "someone@example.test" })),
    ).resolves.toBe("none");
    expect(getUserById).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reports nothing for an account that is not an administrator", async () => {
    getUserById.mockResolvedValue(account({ email: "someone@example.test", app_metadata: {}, factors: [] }));
    await expect(getAdminAccess({ id: ADMIN }, aal1())).resolves.toBe("none");
  });
});
