import { describe, expect, it } from "vitest";
import { accountSharedAi, aiAvailabilitySource, isAiRoleAvailable, isAiSurfaceAvailable } from "@/lib/ai-surface-availability";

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

  it("gives the shared AI only the roles its providers run (MIN-1182)", () => {
    // An instance AI on Anthropic alone: Numo, but no dictation nor search by meaning.
    expect(isAiRoleAvailable(true, [], "llm", ["llm"])).toBe(true);
    expect(isAiRoleAvailable(true, [], "transcription", ["llm"])).toBe(false);
    expect(isAiRoleAvailable(true, [], "embedding", ["llm"])).toBe(false);
    // Anthropic + OpenAI runs every role.
    expect(isAiRoleAvailable(true, [], "embedding", ["llm", "embedding", "transcription"])).toBe(true);
    // An account's own key still serves a role the shared AI does not.
    const voiceKey = [{ validated_at: validated, enabled_surfaces: ["voice" as const] }];
    expect(isAiRoleAvailable(true, voiceKey, "transcription", ["llm"])).toBe(true);
  });
});

describe("accountSharedAi", () => {
  const validated = "2026-08-20T12:00:00.000Z";

  it("removes the instance AI from an account whose usage plan gives no access (MIN-864)", () => {
    const shared = accountSharedAi("instance", false);
    expect(shared).toBeNull();
    expect(aiAvailabilitySource(shared, [])).toBe("none");
    expect(aiAvailabilitySource(shared, [{ validated_at: validated, enabled_surfaces: ["assistant"] }])).toBe("own_key");
    expect(isAiRoleAvailable(shared !== null, [], "llm")).toBe(false);
  });

  it("keeps the instance AI when the plan allows it or is not known yet", () => {
    expect(accountSharedAi("instance", true)).toBe("instance");
    expect(accountSharedAi("instance", undefined)).toBe("instance");
  });

  it("leaves minddy Cloud and instances without shared AI unchanged", () => {
    expect(accountSharedAi("cloud_plan", false)).toBe("cloud_plan");
    expect(accountSharedAi(null, true)).toBeNull();
  });
});
