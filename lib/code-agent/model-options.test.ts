import { describe, expect, it } from "vitest";
import type { CodeAgentModel } from "./capabilities";
import { defaultCodeCli } from "./cli-preference";
import { codeDefaultEffort, codeEffortFor, codeModelOf, groupCodeModels, restoreCodeChoice } from "./model-options";

const openrouter = { id: "openrouter", label: "OpenRouter" };
const ollama = { id: "ollama", label: "Ollama" };
const models: CodeAgentModel[] = [
  { id: "openrouter/z-ai/glm-5", label: "GLM 5", efforts: ["high", "max"], provider: openrouter },
  { id: "ollama/qwen3", label: "Qwen 3", efforts: [], provider: ollama },
  { id: "openrouter/qwen/qwen3-coder", label: "Qwen3 Coder", efforts: [], provider: openrouter },
];

describe("groupCodeModels", () => {
  it("groups models by provider in the CLI's order", () => {
    expect(groupCodeModels(models).map((group) => [group.provider?.id, group.models.map((model) => model.label)]))
      .toEqual([["openrouter", ["GLM 5", "Qwen3 Coder"]], ["ollama", ["Qwen 3"]]]);
  });

  it("searches the provider and the model, every word", () => {
    expect(groupCodeModels(models, "qwen").flatMap((group) => group.models.map((model) => model.id)))
      .toEqual(["ollama/qwen3", "openrouter/qwen/qwen3-coder"]);
    expect(groupCodeModels(models, "ollama qwen").flatMap((group) => group.models.map((model) => model.id)))
      .toEqual(["ollama/qwen3"]);
    expect(groupCodeModels(models, "gpt")).toEqual([]);
  });

  it("keeps models without a provider in one group", () => {
    const plain: CodeAgentModel[] = [{ id: "opus", label: "Opus", efforts: ["low", "high"] }];
    expect(groupCodeModels(plain)).toEqual([{ provider: null, models: plain }]);
  });
});

describe("codeModelOf and codeEffortFor", () => {
  const claude: CodeAgentModel[] = [
    { id: "opus", label: "Opus", resolvedId: "claude-opus-5-5", efforts: ["low", "high", "max"], defaultEffort: "high" },
    { id: "haiku", label: "Haiku", efforts: [] },
  ];

  it("finds the session's model, its full id, or the CLI's default", () => {
    expect(codeModelOf({ models: claude, defaultModel: "opus" }, null)?.label).toBe("Opus");
    expect(codeModelOf({ models: claude, defaultModel: null }, "claude-opus-5-5")?.label).toBe("Opus");
    expect(codeModelOf({ models: claude, defaultModel: null }, null)).toBeNull();
  });

  it("keeps a thinking level the model accepts, else its default, else none", () => {
    expect(codeEffortFor(claude[0], "max")).toBe("max");
    expect(codeEffortFor(claude[0], "minimal")).toBe("high");
    expect(codeEffortFor(claude[1], "max")).toBeNull();
  });

  it("starts at the standard level, never a light one", () => {
    expect(codeDefaultEffort({ id: "gpt", label: "GPT", efforts: ["minimal", "low", "medium", "high"], defaultEffort: "low" }))
      .toBe("medium");
    expect(codeDefaultEffort({ id: "x", label: "X", efforts: ["off", "low", "high"], defaultEffort: "off" })).toBe("high");
    expect(codeDefaultEffort({ id: "y", label: "Y", efforts: ["low"], defaultEffort: "low" })).toBe("low");
    expect(codeDefaultEffort(claude[1])).toBeNull();
  });

  it("restores the model last used with the CLI while it still offers it", () => {
    const capabilities = { models: claude, defaultModel: "opus" };
    expect(restoreCodeChoice(capabilities, { model: "opus", effort: "max" })).toEqual({ model: "opus", effort: "max" });
    // Gone from the CLI: its default model, at the standard level it accepts.
    expect(restoreCodeChoice(capabilities, { model: "sonnet-3", effort: "max" })).toEqual({ model: null, effort: "high" });
    expect(restoreCodeChoice(capabilities, null)).toEqual({ model: null, effort: "high" });
    expect(restoreCodeChoice(null, { model: "opus", effort: "max" })).toEqual({ model: null, effort: null });
  });
});

describe("defaultCodeCli", () => {
  const statuses = [
    { cli: "claude" as const, installed: true, version: "2", signedIn: false },
    { cli: "codex" as const, installed: true, version: "0.1", signedIn: true },
    { cli: "opencode" as const, installed: false, version: null, signedIn: null },
  ];

  it("prefers the CLI last picked here, else the first signed-in one", () => {
    expect(defaultCodeCli(statuses, "claude")).toBe("claude");
    expect(defaultCodeCli(statuses, "opencode")).toBe("codex");
    expect(defaultCodeCli(statuses, null)).toBe("codex");
    expect(defaultCodeCli([], null)).toBeNull();
  });
});
