import { describe, expect, it } from "vitest";
import { aiAvailabilitySource, isAiRoleAvailable, isAiSurfaceAvailable } from "@/lib/ai-surface-availability";

describe("isAiSurfaceAvailable", () => {
  it("allows every surface when managed AI is configured", () => {
    expect(isAiSurfaceAvailable(true, [], "assistant")).toBe(true);
  });

  it("requires a validated key enabled for the requested surface otherwise", () => {
    expect(isAiSurfaceAvailable(false, [], "assistant")).toBe(false);
    expect(
      isAiSurfaceAvailable(false, [
        { validated_at: null, enabled_surfaces: ["assistant"] },
        { validated_at: "2026-08-20T12:00:00.000Z", enabled_surfaces: ["voice"] },
      ], "assistant"),
    ).toBe(false);
    expect(
      isAiSurfaceAvailable(false, [
        { validated_at: "2026-08-20T12:00:00.000Z", enabled_surfaces: ["assistant"] },
      ], "assistant"),
    ).toBe(true);
  });
});

describe("aiAvailabilitySource", () => {
  const validated = "2026-08-20T12:00:00.000Z";

  it("reads the plan first, then a validated routed key", () => {
    expect(aiAvailabilitySource("cloud_plan", [])).toBe("plan");
    expect(aiAvailabilitySource("instance", [])).toBe("instance");
    expect(aiAvailabilitySource(null, [{ validated_at: validated, enabled_surfaces: ["voice"] }])).toBe("own_key");
  });

  it("has no AI without a key, or with keys that serve nothing", () => {
    expect(aiAvailabilitySource(null, [])).toBe("none");
    expect(aiAvailabilitySource(null, [
      { validated_at: null, enabled_surfaces: ["assistant"] },
      { validated_at: validated, enabled_surfaces: [] },
    ])).toBe("none");
  });
});

describe("isAiRoleAvailable", () => {
  const validated = "2026-08-20T12:00:00.000Z";

  it("reads a role from the surface its routes are stored under", () => {
    const llmOnly = [{ validated_at: validated, enabled_surfaces: ["assistant" as const] }];
    expect(isAiRoleAvailable(false, llmOnly, "llm")).toBe(true);
    expect(isAiRoleAvailable(false, llmOnly, "transcription")).toBe(false);
    expect(isAiRoleAvailable(false, [{ validated_at: validated, enabled_surfaces: ["voice"] }], "transcription")).toBe(true);
    expect(isAiRoleAvailable(true, [], "embedding")).toBe(true);
  });
});
