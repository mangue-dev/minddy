import { describe, expect, it } from "vitest";
import { sharedAiFromCapabilities } from "./shared-ai";

describe("sharedAiFromCapabilities (MIN-860)", () => {
  it("reads Minddy Cloud's included AI first, then the instance AI", () => {
    expect(sharedAiFromCapabilities({ managedAi: { configured: true } })).toBe("cloud_plan");
    expect(sharedAiFromCapabilities({ managedAi: { configured: false }, instanceAi: { configured: true } }))
      .toBe("instance");
  });

  it("reports no shared AI on an instance without either, or before the config loads", () => {
    expect(sharedAiFromCapabilities({ managedAi: { configured: false }, instanceAi: { configured: false } }))
      .toBeNull();
    // An instance older than the instanceAi capability announces none.
    expect(sharedAiFromCapabilities({ managedAi: { configured: false } })).toBeNull();
    expect(sharedAiFromCapabilities(null)).toBeNull();
  });
});
