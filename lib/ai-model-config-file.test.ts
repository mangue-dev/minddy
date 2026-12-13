import { describe, expect, it } from "vitest";

import {
  buildModelConfigFile,
  diffModelConfig,
  MODEL_CONFIG_FILE_FORMAT,
  MODEL_CONFIG_FILE_VERSION,
  parseModelConfigFile,
} from "@/lib/ai-model-config-file";

/**
 * The model configuration file (MIN-829): what one instance exports must
 * import into another as the same configuration, a newer file is refused,
 * and an import replaces rather than merges.
 */

const STORED = {
  llm_model_light: "openai/gpt-5-mini",
  llm_model_complex: "anthropic/claude-opus-5.5",
  issue_embedding_model: "google/gemini-embedding-001",
  jev_model: "liquid/d1",
  llm_reasoning_level_complex: "high",
  byok_default_openai_llm_model_complex: "gpt-5",
  byok_default_openai_llm_reasoning_level_complex: "high",
  smart_fill_model: null,
};

describe("model configuration file", () => {
  it("writes only what is set, under its version", () => {
    const file = buildModelConfigFile(STORED, new Date("2026-10-29T00:00:00Z"));
    expect(file).toEqual({
      format: MODEL_CONFIG_FILE_FORMAT,
      // Without providers, the file keeps the version an older release reads.
      version: 3,
      exportedAt: "2026-10-29T00:00:00.000Z",
      tasks: {
        llm_model_light: { model: "openai/gpt-5-mini" },
        llm_model_complex: { model: "anthropic/claude-opus-5.5" },
        issue_embedding_model: { model: "google/gemini-embedding-001" },
        jev_model: { model: "liquid/d1" },
      },
      reasoningLevels: { complex: "high" },
      decisionEngine: null,
      providerDefaults: {
        byok_default_openai_llm_model_complex: "gpt-5",
        byok_default_openai_llm_reasoning_level_complex: "high",
      },
    });
  });

  it("carries each role's shared provider (MIN-852)", () => {
    const stored = {
      ...STORED,
      llm_model_light: "gpt-5.2-mini",
      llm_provider: "openai",
      issue_embedding_model_provider: "openai",
    };
    const file = buildModelConfigFile(stored);
    expect(file.version).toBe(MODEL_CONFIG_FILE_VERSION);
    expect(file.tasks.llm_model_light).toEqual({ model: "gpt-5.2-mini", provider: "openai" });
    // A provider without a model: that provider's default model.
    expect(file.tasks.issue_embedding_model).toEqual({ model: "google/gemini-embedding-001", provider: "openai" });
    const parsed = parseModelConfigFile(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.error);
    expect(diffModelConfig(stored, parsed.values)).toEqual([]);
    expect(parsed.values.llm_provider).toBe("openai");
    expect(parseModelConfigFile({ ...file, tasks: { llm_model_light: { provider: "lmstudio" } } }))
      .toMatchObject({ ok: false, error: "invalid_value" });
    // The three language-model tiers run on one provider.
    expect(parseModelConfigFile({
      ...file,
      tasks: { llm_model_light: { provider: "openai" }, llm_model_complex: { provider: "anthropic" } },
    })).toMatchObject({ ok: false, error: "invalid_value" });
  });

  it("reads a version 3 file's roles as running on OpenRouter (MIN-852)", () => {
    const parsed = parseModelConfigFile({
      format: MODEL_CONFIG_FILE_FORMAT,
      version: 3,
      tasks: { llm_model_light: { model: "openai/gpt-5-mini" } },
    });
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.upgraded).toBe(false);
    expect(parsed.values).toMatchObject({ llm_model_light: "openai/gpt-5-mini", llm_provider: "" });
  });

  it("refuses a personal-key reasoning level that is not one (MIN-1097)", () => {
    const file = buildModelConfigFile(STORED);
    expect(parseModelConfigFile({
      ...file,
      providerDefaults: { ...file.providerDefaults, byok_default_openai_llm_reasoning_level_light: "turbo" },
    })).toMatchObject({ ok: false, error: "invalid_value" });
  });

  it("carries the decision engine both ways, and refuses an unknown one (MIN-980)", () => {
    const file = buildModelConfigFile({ ...STORED, decision_engine: "llm" });
    expect(file.decisionEngine).toBe("llm");
    const parsed = parseModelConfigFile(JSON.stringify(file));
    expect(parsed.ok && parsed.values.decision_engine).toBe("llm");
    const { decisionEngine: _omitted, ...older } = file;
    const fromOlder = parseModelConfigFile(older);
    // A version 2 file written before the setting returns it to its default.
    expect(fromOlder.ok && fromOlder.values.decision_engine).toBe("");
    expect(parseModelConfigFile({ ...file, decisionEngine: "oracle" })).toMatchObject({
      ok: false,
      error: "invalid_value",
    });
  });

  it("imports an export as the same configuration", () => {
    const parsed = parseModelConfigFile(JSON.stringify(buildModelConfigFile(STORED)));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(diffModelConfig(STORED, parsed.values)).toEqual([]);
    expect(parsed.upgraded).toBe(false);
  });

  it("returns every setting the file leaves out to its default", () => {
    const parsed = parseModelConfigFile({
      format: MODEL_CONFIG_FILE_FORMAT,
      version: MODEL_CONFIG_FILE_VERSION,
      tasks: { llm_model_light: { model: "openai/gpt-5" } },
    });
    if (!parsed.ok) throw new Error(parsed.error);
    const changes = diffModelConfig(STORED, parsed.values);
    expect(changes).toContainEqual({ key: "llm_model_light", from: "openai/gpt-5-mini", to: "openai/gpt-5" });
    expect(changes).toContainEqual({ key: "llm_model_complex", from: "anthropic/claude-opus-5.5", to: null });
    expect(changes).toContainEqual({ key: "jev_model", from: "liquid/d1", to: null });
    expect(changes).toContainEqual({ key: "issue_embedding_model", from: "google/gemini-embedding-001", to: null });
  });

  it("upgrades a version 1 file: categories fill their role, the rest is named (MIN-954)", () => {
    const parsed = parseModelConfigFile({
      format: MODEL_CONFIG_FILE_FORMAT,
      version: 1,
      categories: {
        assistant: { model: "anthropic/claude-haiku-5.5", suffix: "nitro" },
        automations: { model: "openai/gpt-5-mini" },
      },
      tasks: { brief_model: { model: "openai/gpt-5" }, transcription_model: { model: "openai/whisper-large-v3" } },
      recommendedModels: ["openai/gpt-5-mini"],
    });
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.upgraded).toBe(true);
    expect(parsed.values).toMatchObject({
      llm_model_light: "anthropic/claude-haiku-5.5",
      transcription_model: "openai/whisper-large-v3",
    });
    expect(parsed.values).not.toHaveProperty("assistant_model");
    expect(parsed.values).not.toHaveProperty("llm_model_light_suffix");
    expect(parsed.ignored).toEqual([
      "categories.automations",
      "tasks.brief_model",
      "tasks.llm_model_light.suffix",
      "recommendedModels",
    ]);
  });

  it("upgrades a version 2 file: the single model runs the light tier, single settings every tier (MIN-1097)", () => {
    const parsed = parseModelConfigFile({
      format: MODEL_CONFIG_FILE_FORMAT,
      version: 2,
      tasks: { assistant_model: { model: "anthropic/claude-haiku-5.5" } },
      reasoningLevel: "high",
      providerDefaults: { byok_default_openai_assistant_model: "gpt-5" },
    });
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.upgraded).toBe(true);
    expect(parsed.values.llm_model_light).toBe("anthropic/claude-haiku-5.5");
    expect(parsed.values.llm_model_standard).toBe("");
    for (const tier of ["light", "standard", "complex"]) {
      expect(parsed.values[`llm_reasoning_level_${tier}`]).toBe("high");
      expect(parsed.values[`byok_default_openai_llm_model_${tier}`]).toBe("gpt-5");
    }
    expect(parsed.ignored).toEqual([]);
  });

  it("refuses a file written by a newer release", () => {
    expect(
      parseModelConfigFile({ format: MODEL_CONFIG_FILE_FORMAT, version: MODEL_CONFIG_FILE_VERSION + 1 }),
    ).toEqual({ ok: false, error: "newer_version" });
  });

  it.each([
    ["not JSON", "{", "invalid_json"],
    ["another file", { format: "something-else", version: 1 }, "not_a_model_config"],
    ["no version", { format: MODEL_CONFIG_FILE_FORMAT }, "not_a_model_config"],
    [
      "an invalid model id",
      { format: MODEL_CONFIG_FILE_FORMAT, version: 2, tasks: { assistant_model: { model: 42 } } },
      "invalid_value",
    ],
    [
      "an unknown reasoning level",
      { format: MODEL_CONFIG_FILE_FORMAT, version: 2, reasoningLevel: "extreme" },
      "invalid_value",
    ],
    [
      "an unknown tier reasoning level",
      { format: MODEL_CONFIG_FILE_FORMAT, version: MODEL_CONFIG_FILE_VERSION, reasoningLevels: { light: "extreme" } },
      "invalid_value",
    ],
  ])("refuses %s", (_label, input, error) => {
    const parsed = parseModelConfigFile(input);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toBe(error);
  });

  it("leaves out, and names, the entries this release does not know", () => {
    const parsed = parseModelConfigFile({
      format: MODEL_CONFIG_FILE_FORMAT,
      version: MODEL_CONFIG_FILE_VERSION,
      categories: { video: { model: "x/y" } },
      tasks: { fallback_model: { model: "x/y" } },
    });
    expect(parsed.ok && parsed.ignored).toEqual(["categories.video", "tasks.fallback_model"]);
  });
});
