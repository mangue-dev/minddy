import { describe, expect, it } from "vitest";
import { resolveManagedServices } from "./managed-services";

const stripe = {
  STRIPE_SECRET_KEY: "sk_test",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  STRIPE_PRICE_ID_CLOUD: "price_cloud",
  STRIPE_PRICE_ID_CLOUD_YEARLY: "price_cloud_year",
};

describe("resolveManagedServices", () => {
  it("keeps an instance self-hosted by default, even when secrets are present", () => {
    // The key becomes the instance AI (MIN-860), never Cloud's plan AI or billing.
    expect(resolveManagedServices({ ...stripe, OPENROUTER_API_KEY: "or-key" })).toEqual({
      billing: false,
      ai: false,
      sharedAi: "instance",
      aiProviders: ["openrouter"],
      forge: false,
      aiKeyMode: "shared",
    });
  });

  it("runs the instance AI on every provider the AI tab added (MIN-852)", () => {
    expect(resolveManagedServices({ MINDDY_INSTANCE_AI_PROVIDERS: "anthropic" }))
      .toMatchObject({ sharedAi: "instance", aiProviders: ["anthropic"] });
    // The environment file's OpenRouter key counts with them, in registry order.
    expect(resolveManagedServices({ MINDDY_INSTANCE_AI_PROVIDERS: "google,openai", OPENROUTER_API_KEY: "or-key" }))
      .toMatchObject({ sharedAi: "instance", aiProviders: ["openrouter", "openai", "google"] });
    // An id outside the registry is no provider.
    expect(resolveManagedServices({ MINDDY_INSTANCE_AI_PROVIDERS: "lmstudio" }).sharedAi).toBeNull();
    // Minddy Cloud's plan AI stays on OpenRouter; added providers change nothing there.
    expect(resolveManagedServices({ MINDDY_EDITION: "cloud", MINDDY_INSTANCE_AI_PROVIDERS: "openai" }))
      .toMatchObject({ sharedAi: null, aiProviders: [] });
  });

  it("shares AI on a self-hosted instance only when an administrator set a key (MIN-860)", () => {
    expect(resolveManagedServices({}).sharedAi).toBeNull();
    expect(resolveManagedServices({ OPENROUTER_API_KEY: "  " }).sharedAi).toBeNull();
    expect(resolveManagedServices({ MINDDY_EDITION: "self-hosted", OPENROUTER_API_KEY: "or-key" }))
      .toMatchObject({ ai: false, sharedAi: "instance", billing: false });
  });

  it("never turns a Cloud key without the managed flag into an instance AI", () => {
    expect(resolveManagedServices({ MINDDY_EDITION: "cloud", OPENROUTER_API_KEY: "or-key" }))
      .toMatchObject({ ai: false, sharedAi: null });
  });

  it("requires an explicit opt-in and a complete provider configuration", () => {
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "cloud",
        MINDDY_MANAGED_BILLING: "1",
        MINDDY_MANAGED_AI: "1",
        ...stripe,
        OPENROUTER_API_KEY: "or-key",
      }),
    ).toEqual({ billing: true, ai: true, sharedAi: "cloud_plan", aiProviders: ["openrouter"], forge: false, aiKeyMode: "per_user" });
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "cloud",
        MINDDY_MANAGED_BILLING: "1",
        MINDDY_MANAGED_AI: "1",
      }),
    ).toEqual({ billing: false, ai: false, sharedAi: null, aiProviders: [], forge: false, aiKeyMode: "shared" });
  });

  it("does not activate managed services outside the explicit Cloud edition", () => {
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "self-hosted",
        VERCEL: "1",
        MINDDY_PUBLIC_APP_URL: "https://www.minddy.app",
        MINDDY_MANAGED_BILLING: "1",
        MINDDY_MANAGED_AI: "1",
        ...stripe,
        OPENROUTER_API_KEY: "or-key",
      }),
    ).toEqual({ billing: false, ai: false, sharedAi: "instance", aiProviders: ["openrouter"], forge: false, aiKeyMode: "shared" });
  });

  it("activates the managed forge relay only with the Cloud flag and a relay URL", () => {
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "cloud",
        MINDDY_MANAGED_FORGE: "1",
      }),
    ).toEqual({ billing: false, ai: false, sharedAi: null, aiProviders: [], forge: false, aiKeyMode: "shared" });
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "self-hosted",
        MINDDY_MANAGED_FORGE: "1",
        MINDDY_FORGE_RELAY_URL: "https://forge-relay.minddy.app",
      }),
    ).toEqual({ billing: false, ai: false, sharedAi: null, aiProviders: [], forge: false, aiKeyMode: "shared" });
    expect(
      resolveManagedServices({
        MINDDY_EDITION: "cloud",
        MINDDY_MANAGED_FORGE: "1",
        MINDDY_FORGE_RELAY_URL: "https://forge-relay.minddy.app",
      }),
    ).toEqual({ billing: false, ai: false, sharedAi: null, aiProviders: [], forge: true, aiKeyMode: "shared" });
  });

  it("pays with per-account keys on Cloud when billing or a management key is set", () => {
    const cloudAi = { MINDDY_EDITION: "cloud", MINDDY_MANAGED_AI: "1", OPENROUTER_API_KEY: "or-key" };
    expect(resolveManagedServices(cloudAi).aiKeyMode).toBe("shared");
    expect(resolveManagedServices({ ...cloudAi, OPENROUTER_MANAGEMENT_KEY: "mgmt" }).aiKeyMode)
      .toBe("per_user");
    expect(resolveManagedServices({ ...cloudAi, OPENROUTER_PROVISIONING_KEY: "legacy" }).aiKeyMode)
      .toBe("per_user");
    // Billing alone selects per-account keys: billed calls then fail closed
    // without a management key instead of using the shared key.
    expect(resolveManagedServices({ ...cloudAi, MINDDY_MANAGED_BILLING: "1", ...stripe }).aiKeyMode)
      .toBe("per_user");
    expect(
      resolveManagedServices({ ...cloudAi, MINDDY_EDITION: "self-hosted", OPENROUTER_MANAGEMENT_KEY: "mgmt" })
        .aiKeyMode,
    ).toBe("shared");
  });
});
