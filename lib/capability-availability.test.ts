import { describe, expect, it } from "vitest";
import { resolveCapabilities } from "@/lib/capabilities";
import { anyCapabilityAvailable, capabilityAvailability } from "@/lib/capability-availability";

describe("capabilityAvailability", () => {
  it("offers a configured or externally managed capability", () => {
    expect(capabilityAvailability({ state: "ready", configured: true })).toBe("available");
    expect(capabilityAvailability({ state: "external", configured: true })).toBe("available");
  });

  it("tells a capability that is off from one switched on without its values", () => {
    expect(capabilityAvailability({ state: "disabled", configured: false })).toBe("missing");
    expect(capabilityAvailability({ state: "incomplete", configured: false })).toBe("misconfigured");
  });

  it("keeps a capability the instance does not describe", () => {
    expect(capabilityAvailability(undefined)).toBe("available");
  });

  it("reads the catalog of a bare self-hosted instance", () => {
    const capabilities = resolveCapabilities({
      MINDDY_EDITION: "self-hosted",
      MINDDY_FORGE_RELAY: "0",
      EMAIL_PROVIDER: "resend",
    });
    expect(capabilityAvailability(capabilities.transactionalEmail)).toBe("misconfigured");
    expect(capabilityAvailability(capabilities.webPush)).toBe("missing");
    expect(anyCapabilityAvailable(capabilities, ["github", "gitlab"])).toBe(false);
  });
});
