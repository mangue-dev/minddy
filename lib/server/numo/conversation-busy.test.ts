import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { ConversationBusyError, isConversationBusyError } = await import("./turn-admission");

describe("isConversationBusyError", () => {
  it.each([
    ["the typed SQLSTATE", { code: "NM001", message: "anything" }],
    ["the message of the previous function", { code: "55000", message: "conversation_busy" }],
    ["a bare message", new Error("conversation_busy")],
    ["the typed error", new ConversationBusyError()],
  ])("recognizes %s", (_label, error) => {
    expect(isConversationBusyError(error)).toBe(true);
  });

  it.each([
    ["another database error", { code: "P0002", message: "conversation_not_found" }],
    ["an unrelated error", new Error("boom")],
    ["a non-error", null],
  ])("ignores %s", (_label, error) => {
    expect(isConversationBusyError(error)).toBe(false);
  });
});
