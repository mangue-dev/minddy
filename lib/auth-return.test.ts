import { describe, expect, it } from "vitest";
import { authReturnPath, parseAuthReturn } from "./auth-return";

describe("sign-in return from an invitation (MIN-1105)", () => {
  it("answers an email invitation before an invite link", () => {
    expect(authReturnPath(new URLSearchParams("invite=abc_1&join=xyz"))).toBe("/invitations/abc_1");
    expect(authReturnPath(new URLSearchParams("join=xyz-2"))).toBe("/join/xyz-2");
    expect(authReturnPath(new URLSearchParams("redirect=%2Fhome"))).toBeNull();
  });

  it("refuses tokens that could leave the two pages", () => {
    expect(authReturnPath(new URLSearchParams("join=..%2Fadmin"))).toBeNull();
    expect(authReturnPath(new URLSearchParams(`invite=${"a".repeat(129)}`))).toBeNull();
    expect(parseAuthReturn("/join/ok")).toBe("/join/ok");
    expect(parseAuthReturn("//evil.test/join/ok")).toBeNull();
    expect(parseAuthReturn("/settings")).toBeNull();
    expect(parseAuthReturn(undefined)).toBeNull();
  });
});
