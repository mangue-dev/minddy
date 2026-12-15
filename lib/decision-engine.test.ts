import { describe, expect, it } from "vitest";
import { decisionModelServed, effectiveDecisionEngine } from "./decision-engine";

describe("effectiveDecisionEngine (MIN-1183)", () => {
  it("runs the decision model only where OpenRouter serves it", () => {
    expect(effectiveDecisionEngine("model", ["openrouter"])).toBe("model");
    expect(effectiveDecisionEngine("model", ["anthropic", "openrouter"])).toBe("model");
    expect(effectiveDecisionEngine("model", ["anthropic"])).toBe("llm");
    expect(effectiveDecisionEngine(null, ["openai"])).toBe("llm");
  });

  it("keeps the saved engine on an instance without providers", () => {
    expect(decisionModelServed([])).toBe(true);
    expect(effectiveDecisionEngine("model", [])).toBe("model");
  });

  it("never turns the language model into the decision model", () => {
    expect(effectiveDecisionEngine("llm", ["openrouter"])).toBe("llm");
  });
});
