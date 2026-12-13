import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
  getLocale: async () => "en",
}));

import { CapabilityUnavailableError } from "@/lib/server/capabilities";
import { resolveCapabilities } from "@/lib/capabilities";
import { ForgeApiError } from "./forge-error";
import { forgeErrorResponse } from "./pr-access";

describe("forgeErrorResponse (MIN-863)", () => {
  it("answers capability_unavailable when the instance no longer offers the repository's forge", async () => {
    const github = resolveCapabilities({ MINDDY_EDITION: "self-hosted", MINDDY_FORGE_RELAY: "0" }).github;
    const response = await forgeErrorResponse(new CapabilityUnavailableError(github));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toEqual({ error: "capabilityUnavailable", code: "capability_unavailable", capability: "github" });
    // The diagnostic names variables: it never reaches a person.
    expect(JSON.stringify(body)).not.toContain("GITHUB_APP");
  });

  it("keeps the forge's own refusal", async () => {
    const response = await forgeErrorResponse(new ForgeApiError("Not Found", 404));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "forgeResourceNotFound" });
  });
});
