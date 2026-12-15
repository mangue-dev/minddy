import { describe, expect, it } from "vitest";

import {
  byokModelsForProvider,
  byokProviderFromConfigKey,
  isByokCatalogProvider,
} from "./byok-model-catalog";

const INDEX = [
  { id: "anthropic/claude-sonnet-5", name: "Claude Sonnet 5", router: false, textOutput: true, outputModalities: ["text"] },
  // Dated snapshot of the bare id above → deduplicated away.
  { id: "anthropic/claude-sonnet-5-20260114", name: "Claude Sonnet 5 (snapshot)", router: false, textOutput: true },
  // Deferred-rate variant → deduplicated away.
  { id: "anthropic/claude-haiku-4.5:batch", name: "Claude Haiku 4.5 (batch)", router: false, textOutput: true },
  { id: "anthropic/claude-haiku-4.5", name: "Claude Haiku 4.5", router: false, textOutput: true },
  // Embedding → excluded from a chat picker.
  { id: "openai/text-embedding-3-small", name: "OpenAI Embedding", router: false, textOutput: false, outputModalities: ["embeddings"] },
  { id: "openai/whisper-1", name: "Whisper", router: false, textOutput: false, outputModalities: ["transcription"] },
  { id: "openai/gpt-5.6-sol", name: "GPT-5.6 Sol", router: false, textOutput: true },
  { id: "google/gemini-3.5-flash", name: "Gemini 3.5 Flash", router: false, textOutput: true },
  // Image output → excluded even though it declares itself textual.
  { id: "google/gemini-3-pro-image", name: "Gemini 3 Pro Image", router: false, textOutput: true },
  // Other vendors → ignored entirely.
  { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash", router: false, textOutput: true },
];

describe("byokModelsForProvider", () => {
  it("strips the vendor prefix and keeps only that vendor's models", () => {
    const models = byokModelsForProvider(INDEX, "anthropic");
    // Anthropic's API wants its own dashes: `claude-haiku-4.5` answers 404.
    expect(models.map((m) => m.id)).toEqual(["claude-haiku-4-5", "claude-sonnet-5"]);
    expect(models[1].name).toBe("Claude Sonnet 5");
  });

  it("drops routers, non-text output and non-chat ids", () => {
    const withNoise = [
      ...INDEX,
      { id: "openrouter/auto", name: "Auto Router", router: true, textOutput: true },
      { id: "~openai/latest", name: "Latest alias", router: true, textOutput: true },
      { id: "openai/whisper-large-v3", name: "Whisper", router: false, textOutput: true },
    ];
    expect(byokModelsForProvider(withNoise, "openai").map((m) => m.id)).toEqual([
      "gpt-5.6-sol",
    ]);
  });

  it("returns an empty list when the vendor has no entry", () => {
    expect(byokModelsForProvider(INDEX.filter((m) => !m.id.startsWith("google/")), "google")).toEqual(
      [],
    );
  });

  it("returns only models matching a non-text capability", () => {
    expect(byokModelsForProvider(INDEX, "openai", "transcription").map((m) => m.id)).toEqual([
      "whisper-1",
    ]);
    expect(byokModelsForProvider(INDEX, "openai", "embedding").map((m) => m.id)).toEqual([
      "text-embedding-3-small",
    ]);
  });
});

describe("models the provider's own API does not serve", () => {
  const openWeights = [
    ...INDEX,
    { id: "openai/gpt-oss-120b", name: "gpt-oss-120b", router: false, textOutput: true, openWeight: true },
    { id: "openai/whisper-large-v3-turbo", name: "Whisper Turbo", router: false, textOutput: false,
      outputModalities: ["transcription"], openWeight: true },
    { id: "google/gemma-4-31b-it", name: "Gemma 4 31B", router: false, textOutput: true, openWeight: true },
    { id: "google/gemma-4-31b-it:free", name: "Gemma 4 31B (free)", router: false, textOutput: true, openWeight: true },
    { id: "google/gemma-4-31b-it:tee", name: "Gemma 4 31B (TEE)", router: false, textOutput: true, openWeight: true },
    { id: "google/chirp-3", name: "Chirp 3", router: false, textOutput: false, outputModalities: ["transcription"] },
    { id: "google/gemini-3.5-transcribe", name: "Gemini Transcribe", router: false, textOutput: false,
      outputModalities: ["transcription"] },
  ];

  it("leaves out OpenAI's open-weight models, which only other hosts serve", () => {
    expect(byokModelsForProvider(openWeights, "openai").map((m) => m.id)).toEqual(["gpt-5.6-sol"]);
    expect(byokModelsForProvider(openWeights, "openai", "transcription").map((m) => m.id)).toEqual(["whisper-1"]);
  });

  it("keeps Gemma on Google without OpenRouter's routing variants, and leaves out Chirp", () => {
    expect(byokModelsForProvider(openWeights, "google").map((m) => m.id))
      .toEqual(["gemini-3.5-flash", "gemma-4-31b-it"]);
    expect(byokModelsForProvider(openWeights, "google", "transcription").map((m) => m.id))
      .toEqual(["gemini-3.5-transcribe"]);
  });
});

describe("byokProviderFromConfigKey", () => {
  it("reads the per-feature key shape", () => {
    expect(byokProviderFromConfigKey("byok_default_google_transcription_model")).toBe("google");
  });

  it("splits on the longest model key, not a suffix of another", () => {
    expect(byokProviderFromConfigKey("byok_default_google_automation_agent_model")).toBeNull();
  });

  it("returns null for non-BYOK or non-catalog keys", () => {
    expect(byokProviderFromConfigKey("agent_model")).toBeNull();
    expect(byokProviderFromConfigKey("byok_default_model_generic")).toBeNull();
    expect(byokProviderFromConfigKey("byok_default_generic_agent_model")).toBeNull();
  });
});

describe("isByokCatalogProvider", () => {
  it("accepts the three catalog providers only", () => {
    expect(isByokCatalogProvider("openai")).toBe(true);
    expect(isByokCatalogProvider("anthropic")).toBe(true);
    expect(isByokCatalogProvider("google")).toBe(true);
    expect(isByokCatalogProvider("openrouter")).toBe(false);
    expect(isByokCatalogProvider(null)).toBe(false);
  });
});
