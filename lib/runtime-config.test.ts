import { describe, expect, it } from "vitest";

import { resolveRuntimeConfig } from "@/lib/runtime-config";

const baseEnvironment = {
  MINDDY_PUBLIC_APP_URL: "https://tickets.example.test",
  MINDDY_PUBLIC_SUPABASE_URL: "https://database.example.test",
  MINDDY_PUBLIC_SUPABASE_ANON_KEY: "anon-key-a",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key-that-must-not-reach-the-browser",
  OPENROUTER_API_KEY: "provider-secret-that-must-not-reach-the-browser",
  MINDDY_PUBLIC_SITE_NAME: "Acme Tickets",
  MINDDY_PUBLIC_CONTACT_EMAIL: "support@example.test",
  MINDDY_FEEDBACK_KEY: "mdy_server-only-feedback-key",
  MINDDY_DOCUMENTATION_FEEDBACK_KEY: "mdy_server-only-documentation-key",
  MINDDY_PUBLIC_PRODUCT_FEEDBACK_URL: "https://feedback.example.test/board",
  MINDDY_PUBLIC_POSTHOG_KEY: "posthog-public-key",
  MINDDY_PUBLIC_POSTHOG_HOST: "https://analytics.example.test",
  MINDDY_PUBLIC_VAPID_PUBLIC_KEY: "vapid-public-key",
} as const;

describe("resolveRuntimeConfig", () => {
  it("tells the browser the environment the server resolved at runtime", () => {
    expect(resolveRuntimeConfig({ ...baseEnvironment, NODE_ENV: "production" }).public.appEnv).toBe("production");
    expect(resolveRuntimeConfig({
      ...baseEnvironment,
      NODE_ENV: "production",
      MINDDY_APP_ENV: "preview",
    }).public.appEnv).toBe("preview");
    expect(() => resolveRuntimeConfig({ ...baseEnvironment, MINDDY_APP_ENV: "staging" }))
      .toThrow("Invalid MINDDY_APP_ENV");
  });

  it("exposes a declared Supabase project ref and rejects a malformed one", () => {
    expect(resolveRuntimeConfig(baseEnvironment).public.supabaseProjectRef).toBeNull();
    expect(resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_SUPABASE_URL: "https://auth.example.test",
      MINDDY_PUBLIC_SUPABASE_PROJECT_REF: " abcdefghijklmnop ",
    }).public.supabaseProjectRef).toBe("abcdefghijklmnop");
    expect(() => resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_SUPABASE_PROJECT_REF: "https://abcdefghijklmnop.supabase.co",
    })).toThrow("Invalid MINDDY_PUBLIC_SUPABASE_PROJECT_REF");
  });

  it("keeps server-hashed anonymous analytics explicitly opt-in", () => {
    expect(resolveRuntimeConfig(baseEnvironment).public.posthog.cookieless).toBe(false);
    expect(resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_POSTHOG_COOKIELESS: "1",
    }).public.posthog.cookieless).toBe(true);
    expect(resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_POSTHOG_COOKIELESS: "true",
    }).public.posthog.cookieless).toBe(false);
  });
  it("resolves distinct runtime fixtures from one build-time-independent contract", () => {
    const first = resolveRuntimeConfig(baseEnvironment).public;
    const second = resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_APP_URL: "https://other.example.test",
      MINDDY_PUBLIC_SUPABASE_URL: "https://other-database.example.test",
      MINDDY_PUBLIC_SUPABASE_ANON_KEY: "anon-key-b",
      MINDDY_PUBLIC_SITE_NAME: "Other Tickets",
    }).public;

    expect(first).toMatchObject({
      appUrl: "https://tickets.example.test",
      supabaseUrl: "https://database.example.test",
      supabaseAnonKey: "anon-key-a",
      siteName: "Acme Tickets",
      contactEmail: "support@example.test",
      productFeedbackIntegrationEnabled: true,
      documentationFeedbackIntegrationEnabled: true,
      productFeedbackUrl: "https://feedback.example.test/board",
    });
    expect(second).toMatchObject({
      appUrl: "https://other.example.test",
      supabaseUrl: "https://other-database.example.test",
      supabaseAnonKey: "anon-key-b",
      siteName: "Other Tickets",
    });
  });

  it("rejects required runtime settings before handling a request", () => {
    expect(() => resolveRuntimeConfig({
      MINDDY_PUBLIC_APP_URL: baseEnvironment.MINDDY_PUBLIC_APP_URL,
      MINDDY_PUBLIC_SUPABASE_URL: baseEnvironment.MINDDY_PUBLIC_SUPABASE_URL,
    })).toThrow("Missing required runtime configuration: MINDDY_PUBLIC_SUPABASE_ANON_KEY");
  });

  it("serializes only public values for the browser bootstrap", () => {
    const serialized = JSON.stringify(resolveRuntimeConfig(baseEnvironment).public);

    expect(serialized).toContain("anon-key-a");
    expect(serialized).toContain('"productFeedbackIntegrationEnabled":true');
    expect(serialized).not.toContain(baseEnvironment.MINDDY_FEEDBACK_KEY);
    expect(serialized).not.toContain(baseEnvironment.MINDDY_DOCUMENTATION_FEEDBACK_KEY);
    expect(serialized).not.toContain(baseEnvironment.SUPABASE_SERVICE_ROLE_KEY);
    expect(serialized).not.toContain(baseEnvironment.OPENROUTER_API_KEY);
  });

  it("tells the browser how far the instance's address reaches (MIN-867)", () => {
    expect(resolveRuntimeConfig(baseEnvironment).public.publicReachability).toBe("public");
    expect(resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_PUBLIC_APP_URL: "http://localhost:6463",
    }).public.publicReachability).toBe("local");
  });

  it("tells the browser where the local owner needs no second factor (MIN-1164)", () => {
    const local = {
      ...baseEnvironment,
      MINDDY_EDITION: "self-hosted",
      MINDDY_PUBLIC_APP_URL: "http://localhost:6463",
      MINDDY_LOCAL_OWNER_ADMIN: "1",
    };
    expect(resolveRuntimeConfig(local).public.secondFactorWaived).toBe(true);
    expect(resolveRuntimeConfig({ ...local, MINDDY_LOCAL_OWNER_ADMIN: undefined }).public.secondFactorWaived).toBe(false);
    // A marker copied to a server keeps two-factor authentication on offer.
    expect(resolveRuntimeConfig({ ...local, MINDDY_PUBLIC_APP_URL: "https://tickets.example.test" })
      .public.secondFactorWaived).toBe(false);
  });

  it("closes sign-ups on the desktop app's local instance only (MIN-1163)", () => {
    const local = {
      ...baseEnvironment,
      MINDDY_EDITION: "self-hosted",
      MINDDY_PUBLIC_APP_URL: "http://localhost:6463",
      MINDDY_LOCAL_OWNER_ADMIN: "1",
    };
    expect(resolveRuntimeConfig(local).public.signupsClosed).toBe(true);
    expect(resolveRuntimeConfig({ ...local, MINDDY_LOCAL_OWNER_ADMIN: undefined }).public.signupsClosed).toBe(false);
    expect(resolveRuntimeConfig({ ...local, MINDDY_PUBLIC_APP_URL: "https://tickets.example.test" })
      .public.signupsClosed).toBe(false);
  });

  it("tells the browser which edition the instance runs (MIN-849)", () => {
    expect(resolveRuntimeConfig({ ...baseEnvironment, MINDDY_EDITION: "cloud" }).public.edition).toBe("cloud");
    expect(resolveRuntimeConfig({ ...baseEnvironment, MINDDY_EDITION: "self-hosted" }).public.edition).toBe("self-hosted");
  });

  it("keeps the public link fallback when the feedback integration is disabled", () => {
    const config = resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_FEEDBACK_KEY: "   ",
    }).public;

    expect(config.productFeedbackIntegrationEnabled).toBe(false);
    expect(config.productFeedbackUrl).toBe("https://feedback.example.test/board");
  });

  it("disables documentation reports independently of general feedback", () => {
    const config = resolveRuntimeConfig({
      ...baseEnvironment,
      MINDDY_DOCUMENTATION_FEEDBACK_KEY: "   ",
    }).public;
    expect(config.documentationFeedbackIntegrationEnabled).toBe(false);
    expect(config.productFeedbackIntegrationEnabled).toBe(true);
  });

  it("keeps error tracking opt-in and off by default", () => {
    expect(resolveRuntimeConfig(baseEnvironment).public.posthog.errorTracking).toBe(false);
    expect(
      resolveRuntimeConfig({
        ...baseEnvironment,
        MINDDY_PUBLIC_ERROR_TRACKING: "0",
      }).public.posthog.errorTracking,
    ).toBe(false);
    expect(
      resolveRuntimeConfig({
        ...baseEnvironment,
        MINDDY_PUBLIC_ERROR_TRACKING: "1",
      }).public.posthog.errorTracking,
    ).toBe(true);
  });

  // The public key reaches every visitor (MIN-1106).
  it("refuses a service key in place of the public anon key", () => {
    const jwt = (role: string) =>
      `h.${btoa(JSON.stringify({ role })).replace(/=+$/, "")}.s`;
    for (const key of ["sb_secret_abc", jwt("service_role")]) {
      expect(() => resolveRuntimeConfig({ ...baseEnvironment, MINDDY_PUBLIC_SUPABASE_ANON_KEY: key }))
        .toThrow(/not the service key/);
    }
    expect(() => resolveRuntimeConfig({
      ...baseEnvironment, MINDDY_PUBLIC_SUPABASE_ANON_KEY: "same", SUPABASE_SERVICE_ROLE_KEY: "same",
    })).toThrow(/not the service key/);
    expect(resolveRuntimeConfig({ ...baseEnvironment, MINDDY_PUBLIC_SUPABASE_ANON_KEY: jwt("anon") })
      .public.supabaseAnonKey).toBe(jwt("anon"));
  });
});
