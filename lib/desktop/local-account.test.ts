import { describe, expect, it } from "vitest";

import {
  LOCAL_ACCOUNT_EMAIL,
  LOCAL_INSTANCE_ORIGIN,
  factorIdsFromList,
  localDisplayName,
  localSupabaseKeys,
  mayReceiveLocalSession,
  ownerIdFromUserList,
  parseEnvFile,
  secondFactorAccountId,
  sessionFromTokenResponse,
  waivesSecondFactor,
  withSecondFactorOff,
} from "./local-account";

describe("desktop local account", () => {
  it("reads the local Supabase keys the launcher wrote", () => {
    const env = parseEnvFile(
      '# comment\nMINDDY_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321/"\nexport MINDDY_PUBLIC_SUPABASE_ANON_KEY=anon\nSUPABASE_SERVICE_ROLE_KEY=\'service\'\n',
    );
    expect(localSupabaseKeys(env)).toEqual({ url: "http://127.0.0.1:54321", anonKey: "anon", serviceRoleKey: "service" });
    expect(localSupabaseKeys({ ...env, SUPABASE_SERVICE_ROLE_KEY: "" })).toBeNull();
  });

  it("never sends the managed password to a Supabase outside this computer", () => {
    expect(
      localSupabaseKeys({
        MINDDY_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
        MINDDY_PUBLIC_SUPABASE_ANON_KEY: "anon",
        SUPABASE_SERVICE_ROLE_KEY: "service",
      }),
    ).toBeNull();
  });

  it("gives the session only to the managed instance while it is the selected server", () => {
    expect(mayReceiveLocalSession("http://localhost:6463/login", LOCAL_INSTANCE_ORIGIN, LOCAL_INSTANCE_ORIGIN)).toBe(true);
    expect(mayReceiveLocalSession("https://www.minddy.app/login", LOCAL_INSTANCE_ORIGIN, LOCAL_INSTANCE_ORIGIN)).toBe(false);
    expect(mayReceiveLocalSession("http://localhost:6463/login", LOCAL_INSTANCE_ORIGIN, "https://tickets.example.com")).toBe(false);
    expect(mayReceiveLocalSession("http://localhost:6463/login", LOCAL_INSTANCE_ORIGIN, null)).toBe(false);
    expect(mayReceiveLocalSession("not a url", LOCAL_INSTANCE_ORIGIN, LOCAL_INSTANCE_ORIGIN)).toBe(false);
  });

  it("keeps only the tokens of a sign-in", () => {
    expect(sessionFromTokenResponse({ access_token: "a", refresh_token: "r", user: { id: "u" } })).toEqual({
      access_token: "a",
      refresh_token: "r",
    });
    expect(sessionFromTokenResponse({ error: "invalid_grant" })).toBeNull();
  });

  it("finds the owner again after a reinstall over kept data", () => {
    expect(ownerIdFromUserList({ users: [{ id: "x", email: "someone@example.com" }, { id: "o", email: LOCAL_ACCOUNT_EMAIL }] })).toBe("o");
    expect(ownerIdFromUserList({ users: [] })).toBeNull();
    expect(ownerIdFromUserList(null)).toBeNull();
  });

  it("names the account after the person on this computer", () => {
    expect(localDisplayName("Camille Roy\n", "camille")).toBe("Camille Roy");
    expect(localDisplayName(undefined, "camille")).toBe("camille");
    expect(localDisplayName("", "")).toBe("minddy");
  });

  describe("a second factor the local instance no longer offers (MIN-1164)", () => {
    it("reads the waiver from the instance's own environment", () => {
      expect(waivesSecondFactor({ MINDDY_LOCAL_OWNER_ADMIN: "1" })).toBe(true);
      expect(waivesSecondFactor({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "self-hosted" })).toBe(true);
      expect(waivesSecondFactor({})).toBe(false);
      expect(waivesSecondFactor({ MINDDY_LOCAL_OWNER_ADMIN: "0" })).toBe(false);
      expect(waivesSecondFactor({ MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "cloud" })).toBe(false);
    });

    it("names the account only when the grant shows two-factor authentication on", () => {
      expect(secondFactorAccountId({ user: { id: "u1", app_metadata: { mfa_enabled: true } } })).toBe("u1");
      expect(secondFactorAccountId({ user: { id: "u1", app_metadata: { mfa_enabled: false } } })).toBeNull();
      expect(secondFactorAccountId({ user: { id: "u1" } })).toBeNull();
      expect(secondFactorAccountId(null)).toBeNull();
    });

    it("turns the flag off and keeps the rest of the metadata", () => {
      expect(withSecondFactorOff({ provider: "email", mfa_enabled: true })).toEqual({ provider: "email", mfa_enabled: false });
      expect(withSecondFactorOff(undefined)).toEqual({ mfa_enabled: false });
    });

    it("lists factor ids from either GoTrue shape", () => {
      expect(factorIdsFromList([{ id: "a" }, { id: "" }, {}, { id: "b" }])).toEqual(["a", "b"]);
      expect(factorIdsFromList({ factors: [{ id: "c" }] })).toEqual(["c"]);
      expect(factorIdsFromList("nope")).toEqual([]);
    });
  });
});
