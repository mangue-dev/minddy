import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * What a connect route answers when no forge channel serves it (MIN-854):
 * the reason, and the next step for whoever asks.
 */

const admin = vi.hoisted(() => ({ value: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/admin", () => ({ isAdminUser: async () => admin.value }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

const { gitProviderUnavailable, GIT_PROVIDER_OFF, GIT_RELAY_UNAVAILABLE } = await import("./provider-unavailable");

const auth = { user: { id: "user-1" }, claims: {} };

beforeEach(() => {
  admin.value = false;
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  vi.stubEnv("MINDDY_FORGE_RELAY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("gitProviderUnavailable", () => {
  it("blames the relay registration and sends a member to the administrator", async () => {
    const response = await gitProviderUnavailable(auth);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "gitRelayUnavailable", code: GIT_RELAY_UNAVAILABLE });
  });

  it("sends an administrator to the Git section", async () => {
    admin.value = true;
    expect(await (await gitProviderUnavailable(auth)).json()).toMatchObject({ error: "gitRelayUnavailableAdmin" });
  });

  it("says Git is turned off when the relay is", async () => {
    vi.stubEnv("MINDDY_FORGE_RELAY", "0");
    expect(await (await gitProviderUnavailable(auth)).json()).toEqual({ error: "gitProviderOff", code: GIT_PROVIDER_OFF });
  });

  it("keeps the generic message on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    admin.value = true;
    expect(await (await gitProviderUnavailable(auth)).json()).toEqual({ error: "gitProviderNotConfigured" });
  });
});
