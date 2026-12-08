import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const getAppConfigValues = vi.fn();
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: (...args: unknown[]) => getAppConfigValues(...args),
}));

const { getAssistantReasoningLevel } = await import("./reasoning");

describe("Numo assistant reasoning configuration", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses the level set for the request's tier (MIN-1097)", async () => {
    getAppConfigValues.mockResolvedValue({ llm_reasoning_level_complex: "high", llm_reasoning_level_standard: "low" });
    await expect(getAssistantReasoningLevel("complex")).resolves.toBe("high");
    await expect(getAssistantReasoningLevel()).resolves.toBe("low");
  });

  it("reads the former single level until the tier has its own", async () => {
    getAppConfigValues.mockResolvedValue({ assistant_reasoning_level: "xhigh" });
    await expect(getAssistantReasoningLevel("light")).resolves.toBe("xhigh");
  });

  it("falls back to the registry default", async () => {
    getAppConfigValues.mockResolvedValue({});
    await expect(getAssistantReasoningLevel()).resolves.toBe("medium");
  });
});
