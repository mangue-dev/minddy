import { describe, expect, it } from "vitest";

import {
  CODE_TOOL_OUTPUT_MAX_CHARS, codeEventBatchSchema, codeEventSchema, isPersistedCodeEvent, truncateToolOutput,
} from "./events";

const at = "2026-12-17T10:00:00.000Z";

describe("code events", () => {
  it("accepts each kind of tool an adapter reports", () => {
    for (const tool of [
      { kind: "command", command: "npm test" },
      { kind: "mcp", server: "minddy", tool: "minddy_get_issue", arguments: { issue: "MIN-42" } },
      { kind: "edit", path: "math.js" },
      { kind: "other", input: { anything: true } },
    ]) {
      expect(codeEventSchema.safeParse({ seq: 3, at, type: "tool_started", toolId: "t1", name: "Bash", tool }).success)
        .toBe(true);
    }
    expect(codeEventSchema.safeParse({ seq: 3, at, type: "tool_started", toolId: "t1", name: "Bash",
      tool: { kind: "shell", command: "ls" } }).success).toBe(false);
  });

  it("keeps the sub-agent that produced an event", () => {
    const parsed = codeEventSchema.parse({ seq: 4, at, parent: "agent-1", type: "text", messageId: "m", text: "Hi" });
    expect(parsed.parent).toBe("agent-1");
  });

  it("keeps the context reading an event carries (MIN-1327)", () => {
    const contextUsage = { usedTokens: 42_000, windowTokens: 400_000 };
    expect(codeEventSchema.parse({ seq: 4, at, contextUsage, type: "text", messageId: "m", text: "Hi" }).contextUsage)
      .toEqual(contextUsage);
  });

  it("refuses an event without a time or with an unknown type", () => {
    expect(codeEventSchema.safeParse({ seq: 0, type: "user_message", text: "Hi" }).success).toBe(false);
    expect(codeEventSchema.safeParse({ seq: 0, at, type: "thinking", text: "Hi" }).success).toBe(false);
  });

  it("persists everything but live deltas, in increasing seq", () => {
    expect(isPersistedCodeEvent({ type: "text_delta" })).toBe(false);
    expect(isPersistedCodeEvent({ type: "text" })).toBe(true);
    expect(codeEventBatchSchema.safeParse([
      { seq: 0, at, type: "user_message", text: "Hi" },
      { seq: 2, at, type: "branch", branch: "min-42-login" },
    ]).success).toBe(true);
    expect(codeEventBatchSchema.safeParse([
      { seq: 2, at, type: "user_message", text: "Hi" },
      { seq: 1, at, type: "branch", branch: "min-42-login" },
    ]).success).toBe(false);
    expect(codeEventBatchSchema.safeParse([]).success).toBe(false);
  });

  it("cuts a long tool result and says so", () => {
    const long = "x".repeat(CODE_TOOL_OUTPUT_MAX_CHARS + 10);
    expect(truncateToolOutput(long)).toEqual({ output: long.slice(0, CODE_TOOL_OUTPUT_MAX_CHARS), truncated: true });
    expect(truncateToolOutput("ok")).toEqual({ output: "ok", truncated: false });
  });
});
