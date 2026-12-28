// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostHog } from "posthog-js";
import { COOKIE_CONSENT_KEY, type CookieConsent } from "./cookie-consent";

describe("PostHog consent with the installed SDK", () => {
  let client: PostHog;

  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    localStorage.clear();
    for (const cookie of document.cookie.split(";")) {
      document.cookie = `${cookie.split("=")[0]}=; max-age=0; path=/`;
    }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}")));
  });

  afterEach(() => {
    client?.set_config({ capture_pageview: false, cookieless_mode: undefined });
    client?.opt_out_capturing();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function start(consent: CookieConsent | null, cookieless = true) {
    if (consent) localStorage.setItem(COOKIE_CONSENT_KEY, consent);
    const { PostHog: Client } = await import("posthog-js");
    const { analyticsConsentConfig, applyAnalyticsConsent } = await import("./analytics-consent");
    const analytics = await import("./analytics");
    client = new Client();
    analytics.setAnalyticsClient(client);
    client.init("phc_consent_test", {
      api_host: "https://analytics.example.test",
      api_transport: "fetch",
      autocapture: false,
      disable_session_recording: true,
      disable_external_dependency_loading: true,
      advanced_disable_feature_flags: true,
      person_profiles: "identified_only",
      ...analyticsConsentConfig(consent, cookieless),
      loaded: () => {
        applyAnalyticsConsent(client, consent, cookieless, false);
        analytics.markAnalyticsReady();
      },
    });
    await vi.advanceTimersByTimeAsync(2);
    return { applyAnalyticsConsent, analytics };
  }

  it("sends server-hashed anonymous events without a persistent analytics identifier", async () => {
    await start(null);
    const result = client.capture("$pageview");
    expect(result?.properties.$cookieless_mode).toBe(true);
    expect(client.is_capturing()).toBe(true);
    expect(document.cookie).not.toContain("ph_phc_consent_test_posthog");
    expect(localStorage.getItem("ph_phc_consent_test_posthog")).toBeNull();
  });

  it("keeps memory-only fallback when server hashing is not configured", async () => {
    await start(null, false);
    expect(client.capture("$pageview")?.properties.$cookieless_mode).not.toBe(true);
    expect(document.cookie).not.toContain("ph_phc_consent_test_posthog");
    expect(localStorage.getItem("ph_phc_consent_test_posthog")).toBeNull();
  });

  it("blocks every capture from the first load when the device declined", async () => {
    await start("declined");
    expect(client.is_capturing()).toBe(false);
    expect(client.capture("$pageview")).toBeUndefined();
    expect(client.capture("$web_vitals", { LCP: 200 })).toBeUndefined();
    expect(client.capture("issue_created")).toBeUndefined();
    expect(document.cookie).not.toContain("ph_phc_consent_test_posthog");
    expect(localStorage.getItem("ph_phc_consent_test_posthog")).toBeNull();
  });

  it("switches hashes to accepted account tracking and back to a hard refusal", async () => {
    const { applyAnalyticsConsent } = await start(null);
    const { setAnalyticsContext } = await import("./analytics-context");
    setAnalyticsContext("identity", () => client.identify("account-a", { name: "Ada" }));
    setAnalyticsContext("group:project", () => client.group("project", "project-a"));
    expect(client.get_distinct_id()).not.toBe("account-a");

    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    applyAnalyticsConsent(client, "accepted", true);
    expect(client.is_capturing()).toBe(true);
    expect(client.get_distinct_id()).toBe("account-a");
    const accepted = client.capture("$pageview");
    expect(accepted?.properties.$cookieless_mode).not.toBe(true);
    expect(accepted?.properties.$groups).toEqual({ project: "project-a" });
    expect(document.cookie).toContain("ph_phc_consent_test_posthog");

    localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
    applyAnalyticsConsent(client, "declined", true);
    expect(client.is_capturing()).toBe(false);
    expect(client.capture("$pageview")).toBeUndefined();
    expect(client.capture("$web_vitals")).toBeUndefined();
    expect(document.cookie).not.toContain("ph_phc_consent_test_posthog");
    expect(localStorage.getItem("ph_phc_consent_test_posthog")).toBeNull();

    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    applyAnalyticsConsent(client, "accepted", true);
    expect(client.get_distinct_id()).toBe("account-a");
    expect(client.capture("issue_created")).toBeDefined();
  });

  it("forgets pending account identity when the user signs out before consenting", async () => {
    await start(null);
    const { setAnalyticsContext, resetAnalyticsContext } = await import("./analytics-context");
    setAnalyticsContext("identity", () => client.identify("previous-account"));
    setAnalyticsContext("group:project", () => client.group("project", "previous-project"));
    resetAnalyticsContext();
    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    const { applyAnalyticsConsent } = await import("./analytics-consent");
    applyAnalyticsConsent(client, "accepted", true);
    expect(client.get_distinct_id()).not.toBe("previous-account");
    expect(client.capture("$pageview")?.properties.$groups ?? {}).toEqual({});
  });

  it.each([false, true])("returns to anonymous measurement when acceptance is cleared (hashing %s)", async (cookieless) => {
    const { applyAnalyticsConsent } = await start("accepted", cookieless);
    client.identify("previous-account");
    client.group("project", "previous-project");
    client.register({ project_id: "previous-project" });
    localStorage.removeItem(COOKIE_CONSENT_KEY);
    applyAnalyticsConsent(client, null, cookieless);
    const event = client.capture("$pageview");
    expect(event).toBeDefined();
    expect(event?.properties.distinct_id).not.toBe("previous-account");
    expect(event?.properties.$groups ?? {}).toEqual({});
    expect(event?.properties.project_id).toBeUndefined();
    expect(document.cookie).not.toContain("ph_phc_consent_test_posthog");
    expect(localStorage.getItem("ph_phc_consent_test_posthog")).toBeNull();
  });

  it("honors a newly recorded refusal even before its listener runs", async () => {
    await start(null);
    localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
    expect(client.capture("$pageview")).toBeUndefined();
    expect(client.capture("$web_vitals")).toBeUndefined();
  });

  it("removes page titles and sensitive URL queries while retaining route and campaign metrics", async () => {
    await start(null);
    const result = client.capture("$pageview", {
      $title: "Private issue title",
      $current_url: "https://minddy.app/auth/callback?code=private-code#private-token",
      $referrer: "https://example.test/?email=private-address",
      utm_source: "newsletter",
    });
    expect(result?.properties.$title).toBeUndefined();
    expect(result?.properties.$current_url).toBe("https://minddy.app/auth/callback");
    expect(result?.properties.$referrer).toBe("https://example.test/");
    expect(result?.properties.utm_source).toBe("newsletter");
  });

  // An invite link, a share or an invitation token grants access by itself (MIN-1106).
  it("masks capability tokens in every URL and path property", async () => {
    await start(null);
    const result = client.capture("$pageview", {
      $current_url: "https://minddy.app/join/secret-invite-token",
      $pathname: "/share/secret-share-token",
      $referrer: "https://minddy.app/invitations/secret-invitation-token?x=1",
      $prev_pageview_pathname: "/w/secret-workflow-token/SKILL.md",
      $set_once: { $initial_pathname: "/join/secret-invite-token" },
    });
    expect(JSON.stringify(result?.properties)).not.toMatch(/secret-/);
    expect(result?.properties.$current_url).toBe("https://minddy.app/join/[token]");
    expect(result?.properties.$pathname).toBe("/share/[token]");
  });

  it("cleans the page URL the SDK nests in Web Vitals and keeps the measurements", async () => {
    await start(null);
    const metric = {
      name: "CLS", value: 0.071, delta: 0.071, rating: "good", id: "v5-1", navigationId: 1,
      navigationType: "navigate", $session_id: "session-1", timestamp: 1_798_000_000_000,
    };
    const result = client.capture("$web_vitals", {
      $web_vitals_CLS_value: 0.071,
      $web_vitals_CLS_event: {
        ...metric,
        $current_url: "https://minddy.app/settings?tab=mcp&mcp_oauth=secret-code",
        navigationURL: "https://minddy.app/settings?tab=mcp&mcp_oauth=secret-code",
      },
      $web_vitals_LCP_event: {
        name: "LCP",
        value: 900,
        $current_url: "https://minddy.app/share/secret-share-token",
        navigationURL: "https://minddy.app/join/secret-invite-token#secret-hash",
        attribution: { target: "main>h1", url: "https://minddy.app/files/a.png?token=secret-file" },
      },
    });
    expect(JSON.stringify(result?.properties)).not.toMatch(/secret-/);
    expect(result?.properties.$web_vitals_CLS_value).toBe(0.071);
    expect(result?.properties.$web_vitals_CLS_event).toEqual({
      ...metric,
      $current_url: "https://minddy.app/settings",
      navigationURL: "https://minddy.app/settings",
    });
    expect(result?.properties.$web_vitals_LCP_event).toEqual({
      name: "LCP",
      value: 900,
      $current_url: "https://minddy.app/share/[token]",
      navigationURL: "https://minddy.app/join/[token]",
      attribution: { target: "main>h1", url: "https://minddy.app/files/a.png" },
    });
  });

  it("cleans URLs used as heatmap keys and quoted in error reports", async () => {
    await start(null);
    const heatmap = client.capture("$$heatmap", {
      $heatmap_data: {
        "https://minddy.app/settings?mcp_oauth=secret-a": [{ x: 1, y: 2 }],
        "https://minddy.app/settings?mcp_oauth=secret-b": [{ x: 3, y: 4 }],
      },
    });
    expect(heatmap?.properties.$heatmap_data).toEqual({
      "https://minddy.app/settings": [{ x: 1, y: 2 }, { x: 3, y: 4 }],
    });

    const exception = client.capture("$exception", {
      $exception_list: [{
        type: "TypeError",
        value: "Failed to load https://minddy.app/join/secret-invite-token?x=1 twice",
        stacktrace: { frames: [
          { filename: "https://minddy.app/_next/static/chunks/a.js", lineno: 12, in_app: true },
          { filename: "https://minddy.app/settings?mcp_oauth=secret-code", lineno: 1, in_app: true },
        ] },
      }],
    });
    expect(exception?.properties.$exception_list).toEqual([{
      type: "TypeError",
      value: "Failed to load https://minddy.app/join/[token] twice",
      stacktrace: { frames: [
        { filename: "https://minddy.app/_next/static/chunks/a.js", lineno: 12, in_app: true },
        { filename: "https://minddy.app/settings", lineno: 1, in_app: true },
      ] },
    }]);
  });
});
