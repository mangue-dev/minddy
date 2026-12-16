// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import {
  ANALYTICS_DECLINED_COOKIE,
  mirrorAnalyticsRefusal,
  resolveAnalyticsConsent,
  writeConsent,
} from "./cookie-consent";

/**
 * The copy of the consent carried by the ACCOUNT (MIN-293).
 *
 * It decides only one thing, and that's the one that counts: should we ask the
 * question when launching the desktop app? An incorrectly returned `null` returns it to
 * someone who has already responded — the defect we were correcting.
 */
describe("resolveAnalyticsConsent", () => {
  it("returns the account's choice", () => {
    expect(resolveAnalyticsConsent({ analytics_consent: "accepted" })).toBe("accepted");
    expect(resolveAnalyticsConsent({ analytics_consent: "declined" })).toBe("declined");
  });

  it("returns null for an account that never answered", () => {
    expect(resolveAnalyticsConsent({})).toBeNull();
    expect(resolveAnalyticsConsent(undefined)).toBeNull();
    expect(resolveAnalyticsConsent(null)).toBeNull();
  });

  it("returns null for a value that is not an answer", () => {
    // Account metadata can be MODIFIED by the account itself: they
    // read like an input, not a trust state.
    expect(resolveAnalyticsConsent({ analytics_consent: true })).toBeNull();
    expect(resolveAnalyticsConsent({ analytics_consent: "oui" })).toBeNull();
  });
});

/**
 * The refusal the server reads (MIN-1189): it drops the `web` events of a
 * device whose cookie says so, and only a refusal sets it.
 */
describe("mirrorAnalyticsRefusal", () => {
  const hasCookie = () => document.cookie.split("; ").includes(`${ANALYTICS_DECLINED_COOKIE}=1`);

  afterEach(() => {
    mirrorAnalyticsRefusal(null);
    window.localStorage.clear();
  });

  it("sets the cookie for a refusal and removes it on acceptance", () => {
    mirrorAnalyticsRefusal("declined");
    expect(hasCookie()).toBe(true);

    mirrorAnalyticsRefusal("accepted");
    expect(hasCookie()).toBe(false);
  });

  it("sets nothing while the device has not chosen", () => {
    mirrorAnalyticsRefusal(null);
    expect(hasCookie()).toBe(false);
  });

  it("follows the choice saved by the banner or the settings", () => {
    writeConsent("declined");
    expect(hasCookie()).toBe(true);

    writeConsent("accepted");
    expect(hasCookie()).toBe(false);
  });
});
