import { describe, expect, it } from "vitest";
import { codeContextUsage } from "./context-usage";
import type { CodeEvent } from "./events";

function stamped(events: object[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-18T10:00:00.000Z" }) as CodeEvent);
}

type TurnContext = { usedTokens: number; windowTokens?: number };

const turn = (id: string, model: string | null, context?: TurnContext) => [
  { type: "turn_started", turnId: id, model, effort: null },
  { type: "turn_finished", turnId: id, reason: "done", ...(context ? { context } : {}) },
];

describe("codeContextUsage (MIN-1205)", () => {
  it("reads the last turn, with the window its CLI gave", () => {
    const events = stamped([...turn("t1", "opus", { usedTokens: 10_000, windowTokens: 200_000 }),
      ...turn("t2", "opus", { usedTokens: 42_000, windowTokens: 200_000 })]);
    expect(codeContextUsage(events, [], null)).toEqual({ usedTokens: 42_000, windowTokens: 200_000 });
  });

  it("takes the window from the model list when the CLI gives none, by the turn's model", () => {
    const models = [{ id: "openrouter/a", label: "A", efforts: [], contextWindow: 128_000 },
      { id: "openrouter/b", label: "B", efforts: [], contextWindow: 1_000_000 }];
    const events = stamped(turn("t1", "openrouter/b", { usedTokens: 50_000 }));
    expect(codeContextUsage(events, models, "openrouter/a")).toEqual({ usedTokens: 50_000, windowTokens: 1_000_000 });
    expect(codeContextUsage(stamped(turn("t1", null, { usedTokens: 50_000 })), models, "openrouter/a"))
      .toEqual({ usedTokens: 50_000, windowTokens: 128_000 });
    expect(codeContextUsage(events, undefined, null)).toBeNull();
  });

  it("follows a compaction that says its size, and leaves a sub-agent's turns out", () => {
    const events = stamped([
      ...turn("t1", "opus", { usedTokens: 180_000, windowTokens: 200_000 }),
      { type: "compaction", compactionId: "c1", state: "finished", tokensAfter: 12_000 },
      { type: "turn_finished", turnId: "s1", reason: "done", context: { usedTokens: 90_000, windowTokens: 200_000 }, parent: "agent-1" },
    ]);
    expect(codeContextUsage(events, [], null)).toEqual({ usedTokens: 12_000, windowTokens: 200_000 });
  });
});
