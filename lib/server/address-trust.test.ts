import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ authEmail: false, transactionalEmail: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/capabilities", () => ({
  capability: (id: string) => ({ configured: id === "authEmail" ? mocks.authEmail : mocks.transactionalEmail }),
}));
vi.mock("@/lib/server/env-secrets", () => ({ requireSecret: () => "test-secret" }));

const {
  addressTokenMatches,
  addressVerificationToken,
  hasTrustedAddress,
  parseAddressVerificationToken,
} = await import("@/lib/server/address-trust");

const confirmed = { email_confirmed_at: "2026-12-01T00:00:00Z", app_metadata: {} };
const created = { ...confirmed, app_metadata: { address_unverified: true } };

beforeEach(() => {
  mocks.authEmail = false;
  mocks.transactionalEmail = false;
  vi.unstubAllEnvs();
});

describe("hasTrustedAddress (MIN-855)", () => {
  it("trusts a typed address only while the instance has no mail at all", () => {
    expect(hasTrustedAddress(created)).toBe(true);
    mocks.transactionalEmail = true;
    expect(hasTrustedAddress(created)).toBe(false);
    mocks.transactionalEmail = false;
    mocks.authEmail = true;
    expect(hasTrustedAddress(created)).toBe(false);
  });

  it("keeps trusting confirmed addresses and never an unconfirmed one", () => {
    mocks.authEmail = true;
    expect(hasTrustedAddress(confirmed)).toBe(true);
    expect(hasTrustedAddress({ ...created, app_metadata: { address_unverified: false } })).toBe(true);
    mocks.authEmail = false;
    expect(hasTrustedAddress({ email_confirmed_at: null, app_metadata: {} } as never)).toBe(false);
  });
});

describe("address verification token", () => {
  const now = Date.parse("2026-12-11T10:00:00Z");
  const token = addressVerificationToken("u1", "Person@Example.test", now + 60_000);

  it("proves the address it was issued for", () => {
    const parsed = parseAddressVerificationToken(token, now);
    expect(parsed?.userId).toBe("u1");
    expect(addressTokenMatches(parsed!, "person@example.test")).toBe(true);
  });

  it("stops working once the address changes, the link expires or is altered", () => {
    const parsed = parseAddressVerificationToken(token, now)!;
    expect(addressTokenMatches(parsed, "other@example.test")).toBe(false);
    expect(addressTokenMatches({ ...parsed, userId: "u2" }, "person@example.test")).toBe(false);
    expect(parseAddressVerificationToken(token, now + 120_000)).toBeNull();
    expect(parseAddressVerificationToken(`${token}.x`, now)).toBeNull();
  });
});
