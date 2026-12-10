import { describe, expect, it } from "vitest";
import {
  NUMO_STREAM_EVENT_TRAITS,
  numoStreamEventTraits,
  parseNumoStreamEvent,
} from "./numo-stream-events";

describe("Numo stream event traits", () => {
  it("journals the replay-safe events, records tool results only through journal(), and keeps ticks live", () => {
    const byMode = (mode: string) => Object.entries(NUMO_STREAM_EVENT_TRAITS)
      .filter(([, traits]) => traits.journal === mode).map(([type]) => type);
    expect(byMode("persisted")).toEqual([
      "conversation_id", "content_delta", "reasoning_start", "reasoning_delta", "reasoning_end",
      "tool_call_start", "tool_call_args_delta", "tool_call_complete", "message_complete", "done", "error",
    ]);
    expect(byMode("journal_only")).toEqual(["tool_result"]);
    expect(byMode("live_only")).toEqual(["reasoning_tick"]);
    const terminal = Object.entries(NUMO_STREAM_EVENT_TRAITS).filter(([, t]) => t.terminal).map(([type]) => type);
    expect(terminal).toEqual(["done", "error"]);
    expect(numoStreamEventTraits("unknown")).toBeNull();
    expect(numoStreamEventTraits("toString")).toBeNull();
  });
});

describe("parseNumoStreamEvent", () => {
  it("reads every event a live stream or a journal carries", () => {
    const samples: Array<[string, Record<string, unknown>]> = [
      ["conversation_id", { conversationId: "c1", turnId: "t1" }],
      ["conversation_id", { conversationId: "c1" }],
      ["content_delta", { delta: "Hi" }],
      ["reasoning_start", { started_at: "2026-01-01T00:00:00.000Z" }],
      ["reasoning_tick", { duration_ms: 1200 }],
      ["reasoning_delta", { text: "thinking" }],
      ["reasoning_end", { duration_ms: 900, text: "thought" }],
      ["tool_call_start", { id: "a", name: "get_issue" }],
      ["tool_call_args_delta", { id: "a", delta: "{\"x\"" }],
      ["tool_call_complete", { id: "a", name: "get_issue", arguments: "{}" }],
      ["tool_result", { id: "a", name: "get_issue", result: { id: "MIN-1" }, success: true }],
      ["message_complete", { message_id: "m1" }],
      ["done", { status: "completed" }],
      ["done", { status: "running", after: 12 }],
      ["error", { message: "Boom", status: "failed" }],
      ["error", { message: "Review", code: "tool_reconciliation_required", tool: "create_issue", status: "reconciling" }],
    ];
    for (const [type, payload] of samples) {
      expect(parseNumoStreamEvent(type, payload)).toEqual({ type, payload });
    }
  });

  it("reads a journaled tool result whose cut-down payload has no result", () => {
    expect(parseNumoStreamEvent("tool_result", { id: "a", name: "list_issues", success: false }))
      .toEqual({ type: "tool_result", payload: { id: "a", name: "list_issues", success: false } });
  });

  it("treats a missing success flag as a success, as the card always did", () => {
    expect(parseNumoStreamEvent("tool_result", { id: "a", name: "x", result: "text" }))
      .toEqual({ type: "tool_result", payload: { id: "a", name: "x", result: "text", success: true } });
  });

  it("ignores unknown types and payloads missing a required field", () => {
    expect(parseNumoStreamEvent("future_event", { a: 1 })).toBeNull();
    expect(parseNumoStreamEvent("content_delta", { delta: 3 })).toBeNull();
    expect(parseNumoStreamEvent("tool_call_start", { id: "a" })).toBeNull();
    expect(parseNumoStreamEvent("conversation_id", {})).toBeNull();
    expect(parseNumoStreamEvent("content_delta", null)).toBeNull();
    expect(parseNumoStreamEvent("content_delta", ["x"])).toBeNull();
  });

  it("keeps reading a done or error event that lost its status or message", () => {
    expect(parseNumoStreamEvent("done", {})).toEqual({ type: "done", payload: { status: "" } });
    expect(parseNumoStreamEvent("error", {})).toEqual({ type: "error", payload: { message: "" } });
  });
});
