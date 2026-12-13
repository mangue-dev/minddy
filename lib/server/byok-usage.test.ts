import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const getUserByok = vi.fn();
vi.mock("@/lib/server/agent/model", () => ({ getUserByok }));
const resolveByokModel = vi.fn();
vi.mock("@/lib/server/model-defaults", () => ({ resolveByokModel }));

const { usesByokForSurface } = await import("@/lib/server/byok-usage");

beforeEach(() => {
  getUserByok.mockReset();
  resolveByokModel.mockReset().mockResolvedValue("provider-default");
});

describe("usesByokForSurface", () => {
  it("requires the provider to cover every requested model family", async () => {
    getUserByok.mockResolvedValue({
      provider: "anthropic",
      apiKey: "anthropic-key",
      baseUrl: "https://api.anthropic.com/v1",
      featureModels: {},
    });

    await expect(
      usesByokForSurface("u1", "voice", "dictate_model"),
    ).resolves.toBe(true);
    await expect(
      usesByokForSurface("u1", "voice", "transcription_model"),
    ).resolves.toBe(false);
    await expect(
      usesByokForSurface("u1", "feedback", [
        "feedback_analysis_model",
        "feedback_embedding_model",
      ]),
    ).resolves.toBe(false);
  });

  it("does not count a key that names no model for the call, which then runs on the shared AI", async () => {
    getUserByok.mockResolvedValue({
      provider: "generic",
      apiKey: "generic-key",
      baseUrl: "https://llm.example.com/v1",
      featureModels: {},
    });
    resolveByokModel.mockResolvedValue(null);
    await expect(usesByokForSurface("u1", "automations", "smart_fill_model")).resolves.toBe(false);
    expect(resolveByokModel).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "u1", modelKey: "smart_fill_model", modelOverride: null }),
    );

    resolveByokModel.mockResolvedValue("llama-4");
    await expect(usesByokForSurface("u1", "automations", "smart_fill_model")).resolves.toBe(true);
  });

  it("counts an OpenRouter key, which runs the platform model of the call type", async () => {
    getUserByok.mockResolvedValue({
      provider: "openrouter",
      apiKey: "openrouter-key",
      baseUrl: "https://openrouter.ai/api/v1",
      featureModels: {},
    });
    resolveByokModel.mockResolvedValue(null);
    await expect(usesByokForSurface("u1", "assistant", "assistant_model")).resolves.toBe(true);
    expect(resolveByokModel).not.toHaveBeenCalled();
  });
});
