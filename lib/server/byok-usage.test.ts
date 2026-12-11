import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const getUserByok = vi.fn();
vi.mock("@/lib/server/agent/model", () => ({ getUserByok }));

const { usesByokForSurface } = await import("@/lib/server/byok-usage");

beforeEach(() => getUserByok.mockReset());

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
});
