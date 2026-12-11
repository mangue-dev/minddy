// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  getAuthenticatorAssuranceLevel: vi.fn(),
  setSession: vi.fn(),
}));
const bridge = vi.hoisted(() => ({ localSession: vi.fn() }));

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    auth: {
      getSession: auth.getSession,
      setSession: auth.setSession,
      mfa: { getAuthenticatorAssuranceLevel: auth.getAuthenticatorAssuranceLevel },
    },
  }),
}));
vi.mock("@/lib/desktop/bridge", () => ({ getDesktopBridge: () => bridge }));
vi.mock("@/lib/desktop/local-account", () => ({
  LOCAL_ACCOUNT_EMAIL: "owner@local.minddy.app",
  LOCAL_INSTANCE_ORIGIN: window.location.origin,
}));

import { replayLocalSignIn } from "./local-reauth";

const OWNER = "owner@local.minddy.app";
const fresh = { access_token: "fresh", refresh_token: "refresh" };

describe("silent sign-in of the managed local account (MIN-857)", () => {
  beforeEach(() => {
    auth.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: {} } } } });
    auth.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal1" } });
    auth.setSession.mockResolvedValue({ error: null });
    bridge.localSession.mockResolvedValue(fresh);
  });
  afterEach(() => vi.clearAllMocks());

  it("signs the owner in again while they have no second factor", async () => {
    await expect(replayLocalSignIn(OWNER)).resolves.toBe(true);
    expect(auth.setSession).toHaveBeenCalledWith(fresh);
  });

  it("keeps a two-factor session instead of replacing it with a password one", async () => {
    auth.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: { mfa_enabled: true } } } } });
    await expect(replayLocalSignIn(OWNER)).resolves.toBe(false);

    auth.getSession.mockResolvedValue({ data: { session: { user: { app_metadata: {} } } } });
    auth.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal2", nextLevel: "aal2" } });
    await expect(replayLocalSignIn(OWNER)).resolves.toBe(false);

    expect(bridge.localSession).not.toHaveBeenCalled();
    expect(auth.setSession).not.toHaveBeenCalled();
  });

  it("does nothing for any other account", async () => {
    await expect(replayLocalSignIn("someone@example.com")).resolves.toBe(false);
    expect(auth.setSession).not.toHaveBeenCalled();
  });
});
