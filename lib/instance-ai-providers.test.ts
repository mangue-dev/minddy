import { describe, expect, it } from "vitest";

import {
  defaultInstanceAiProvider,
  instanceAiProvidersIn,
  openRouterModelId,
  savedModelReadsAsOpenRouter,
} from "@/lib/instance-ai-providers";

describe("the instance AI's providers (MIN-852)", () => {
  it("lists the providers the AI tab added and the file's OpenRouter key, in registry order", () => {
    expect(instanceAiProvidersIn({})).toEqual([]);
    expect(instanceAiProvidersIn({ MINDDY_INSTANCE_AI_PROVIDERS: "generic, anthropic" })).toEqual(["anthropic", "generic"]);
    expect(instanceAiProvidersIn({ OPENROUTER_API_KEY: "sk-or", MINDDY_INSTANCE_AI_PROVIDERS: "openai" }))
      .toEqual(["openrouter", "openai"]);
  });

  it("prefers OpenRouter, then the first provider that serves the role", () => {
    expect(defaultInstanceAiProvider(["openai", "openrouter"])).toBe("openrouter");
    expect(defaultInstanceAiProvider(["anthropic", "openai"])).toBe("anthropic");
    // Anthropic serves no embeddings.
    expect(defaultInstanceAiProvider(["anthropic", "openai"], "issue_embedding_model")).toBe("openai");
  });

  it("names no provider when none configured serves the role (MIN-1180)", () => {
    expect(defaultInstanceAiProvider(["anthropic"], "issue_embedding_model")).toBeNull();
    expect(defaultInstanceAiProvider([])).toBeNull();
    expect(savedModelReadsAsOpenRouter(["anthropic"])).toBe(false);
    expect(savedModelReadsAsOpenRouter(["anthropic", "openrouter"])).toBe(true);
    expect(savedModelReadsAsOpenRouter([])).toBe(true);
  });

  it("names a native model the way OpenRouter's catalog does, for its price", () => {
    expect(openRouterModelId("openrouter", "openai/gpt-5.2")).toBe("openai/gpt-5.2");
    expect(openRouterModelId("openai", "gpt-5.2-mini")).toBe("openai/gpt-5.2-mini");
    expect(openRouterModelId("anthropic", "claude-sonnet-5-5")).toBe("anthropic/claude-sonnet-5.5");
    expect(openRouterModelId("anthropic", "claude-haiku-4-5-20251001")).toBe("anthropic/claude-haiku-4.5");
    expect(openRouterModelId("anthropic", "claude-opus-4-1")).toBe("anthropic/claude-opus-4.1");
    expect(openRouterModelId("anthropic", "claude-fable-5-2")).toBe("anthropic/claude-fable-5.2");
  });
});
