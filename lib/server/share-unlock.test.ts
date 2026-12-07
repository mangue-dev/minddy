import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

import { hashSharePassword, shareUnlockCookieName, unlockCookieValue } from "@/lib/server/view-shares";

/**
 * MIN-283 — the door to a password-protected share, written once
 * for both public surfaces (shared view, published page).
 *
 * What is checked here is what really protects: a bad password
 * does not set a cookie, a good one does. one linked to THIS sharing, and the cookie
 * ceases to be valid as soon as the password changes — without any session
 * being held anywhere.
 *
 * MIN-347 adds the two brakes that were missing: the cookie compares itself in
 * constant time (it was a `===`), and failures are counted in BASIC — the
 * counter in memory restarts from zero each time it is deployed, on the sole
 * door of the product whose secret lies in a hand-chosen password.
 */

const target = { current: null as unknown };
const cookieJar = new Map<string, string>();
const setCookie = vi.fn((name: string, value: string) => cookieJar.set(name, value));
let rateAllowed = true;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined,
    set: (name: string, value: string) => setCookie(name, value),
  }),
  headers: async () => new Map([["x-forwarded-for", "203.0.113.7"]]),
}));

vi.mock("@/lib/server/session-rate-limit", () => ({
  checkSessionRateLimit: () => ({ allowed: rateAllowed }),
}));

let attemptAllowed = true;
const consumeAttempt = vi.fn(async (_shareId: string, _ip: string) => attemptAllowed);
const clearFailures = vi.fn((_shareId: string, _ip: string) => undefined);

vi.mock("@/lib/server/share-unlock-attempts", () => ({
  consumeShareUnlockAttempt: (shareId: string, ip: string) =>
    consumeAttempt(shareId, ip),
  clearShareUnlockFailures: (shareId: string, ip: string) =>
    clearFailures(shareId, ip),
}));


vi.mock("@/lib/server/view-shares", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/view-shares")>()),
  findShareByToken: async () => target.current,
}));

const { isShareUnlocked, unlockShareWithPassword } = await import(
  "@/lib/server/share-unlock"
);

const { salt, hash } = hashSharePassword("ouvre-toi");

function passwordShare() {
  return {
    id: "share-1",
    token: "tok",
    level: "password" as const,
    password_salt: salt,
    password_hash: hash,
    generation: 1,
  };
}

/** The cookie a share's unlock sets: named after the share (MIN-1065). */
const COOKIE = shareUnlockCookieName("tok");
/** The path-scoped cookie of links unlocked before, still accepted. */
const LEGACY_COOKIE = "mdy_share_unlock";

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-secret-with-at-least-forty-characters");
  cookieJar.clear();
  setCookie.mockClear();
  rateAllowed = true;
  attemptAllowed = true;
  consumeAttempt.mockClear();
  clearFailures.mockClear();
  target.current = passwordShare();
});

afterEach(() => vi.unstubAllEnvs());

describe("unlockShareWithPassword", () => {
  it("rejects a wrong password without setting a cookie", async () => {
    const result = await unlockShareWithPassword({
      token: "tok",
      password: "au-hasard",
    });
    expect(result).toEqual({ ok: false, error: "wrongPassword" });
    expect(setCookie).not.toHaveBeenCalled();
    // The shared reservation is already durable before password verification.
    expect(consumeAttempt).toHaveBeenCalledWith("share-1", "203.0.113.7");
  });

  it("stops on the persistent counter before deriving the password", async () => {
    attemptAllowed = false;
    const result = await unlockShareWithPassword({
      token: "tok",
      password: "ouvre-toi",
    });
    expect(result).toEqual({ ok: false, error: "tooManyAttempts" });
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("rejects an unknown token like a wrong password", async () => {
    target.current = null;
    const result = await unlockShareWithPassword({
      token: "inconnu",
      password: "ouvre-toi",
    });
    // The same refusal: the response does not say if the sharing exists.
    expect(result).toEqual({ ok: false, error: "wrongPassword" });
  });

  it("stops on the in-memory brake before deriving the password", async () => {
    rateAllowed = false;
    const result = await unlockShareWithPassword({
      token: "tok",
      password: "ouvre-toi",
    });
    expect(result).toEqual({ ok: false, error: "tooManyAttempts" });
  });

  it("sets the share cookie for the correct password", async () => {
    const result = await unlockShareWithPassword({
      token: "tok",
      password: "ouvre-toi",
    });
    expect(result).toEqual({ ok: true, kind: "view" });
    expect(setCookie).toHaveBeenCalledWith(COOKIE, unlockCookieValue("tok", hash));
    expect(await isShareUnlocked(passwordShare())).toBe(true);
    // Making mistakes before finding leaves no debt.
    expect(clearFailures).toHaveBeenCalledWith("share-1", "203.0.113.7");
  });

  it("allows a share that became public because nothing remains to unlock", async () => {
    target.current = {
      id: "share-1",
      token: "tok",
      level: "public",
      password_salt: null,
      password_hash: null,
      generation: 2,
    };
    expect(
      await unlockShareWithPassword({ token: "tok", password: "" })
    ).toEqual({ ok: true, kind: "view" });
    expect(setCookie).not.toHaveBeenCalled();
  });
});

describe("isShareUnlocked", () => {
  it("opens a public share without a cookie", async () => {
    expect(
      await isShareUnlocked({ level: "public", token: "tok", password_hash: null })
    ).toBe(true);
  });

  it("keeps a password share closed until the cookie matches", async () => {
    expect(await isShareUnlocked(passwordShare())).toBe(false);
    cookieJar.set(COOKIE, "n'importe quoi");
    expect(await isShareUnlocked(passwordShare())).toBe(false);
  });

  it("still opens with the path-scoped cookie of an earlier unlock", async () => {
    cookieJar.set(LEGACY_COOKIE, unlockCookieValue("tok", hash));
    expect(await isShareUnlocked(passwordShare())).toBe(true);
  });

  it("closes again when the share's generation moves", async () => {
    cookieJar.set(COOKIE, unlockCookieValue("tok", hash));
    expect(await isShareUnlocked(passwordShare())).toBe(true);
    // The same password, but the access the link grants changed since.
    expect(await isShareUnlocked({ ...passwordShare(), generation: 2 })).toBe(false);
    cookieJar.set(COOKIE, unlockCookieValue("tok", hash, 2));
    expect(await isShareUnlocked({ ...passwordShare(), generation: 2 })).toBe(true);
  });

  it("invalidates existing cookies when the password changes", async () => {
    cookieJar.set(COOKIE, unlockCookieValue("tok", hash));
    expect(await isShareUnlocked(passwordShare())).toBe(true);
    const next = hashSharePassword("un-autre");
    expect(
      await isShareUnlocked({
        level: "password",
        token: "tok",
        password_hash: next.hash,
      })
    ).toBe(false);
  });
});

describe("cookie comparison", () => {
  it("rejects a cookie forged entirely from database values", async () => {
    const share = passwordShare();
    cookieJar.set(COOKIE, createHash("sha256").update(`${share.token}:${share.password_hash}`).digest("hex"));
    expect(await isShareUnlocked(share)).toBe(false);
    cookieJar.set(COOKIE, unlockCookieValue(share.token, share.password_hash));
    expect(await isShareUnlocked(share)).toBe(true);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "rotated-service-role-secret-with-at-least-forty-characters");
    expect(await isShareUnlocked(share)).toBe(false);
  });
  it("does not compare the secret with `===`", () => {
    // Structural test: the constant time comparison is not visible
    // execution, only the code says if it is there. What is kept is
    // that no `===` ever changes the value of the cookie.
    const source = readFileSync("lib/server/share-unlock.ts", "utf8");
    expect(source).not.toMatch(/cookie\s*===/);
    expect(source).toContain("unlockCookieMatches");
  });

  it("rejects both a same-length wrong value and a short value", async () => {
    const share = passwordShare();
    const good = unlockCookieValue("tok", hash);
    cookieJar.set(COOKIE, `${good.slice(0, -1)}${good.at(-1) === "0" ? "1" : "0"}`);
    expect(await isShareUnlocked(share)).toBe(false);
    cookieJar.set(COOKIE, good.slice(0, 10));
    expect(await isShareUnlocked(share)).toBe(false);
    cookieJar.set(COOKIE, "");
    expect(await isShareUnlocked(share)).toBe(false);
  });
});
