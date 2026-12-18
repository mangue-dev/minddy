import { describe, expect, it } from "vitest";
import type { CodeEvent } from "./events";
import {
  endsCodeTurn, queueCodeMessage, queuedCodeMessages, takeQueuedCodeMessage, unqueueCodeMessage,
} from "./message-queue";

const at = "2026-12-17T10:00:00.000Z";
const started = (parent?: string): CodeEvent =>
  ({ seq: 1, at, type: "turn_started", turnId: "t1", model: null, effort: null, ...(parent ? { parent } : {}) }) as CodeEvent;
const finished = (reason: "done" | "interrupted" | "error", parent?: string): CodeEvent =>
  ({ seq: 2, at, type: "turn_finished", turnId: "t1", reason, ...(parent ? { parent } : {}) }) as CodeEvent;

describe("queued code messages", () => {
  it("leave oldest first, with a replacing message ahead of the others", () => {
    queueCodeMessage("s1", "Then the docs");
    queueCodeMessage("s1", "Then the tests");
    queueCodeMessage("s1", "Instead, fix the build", { first: true });
    expect(queuedCodeMessages("s1").map((message) => message.text))
      .toEqual(["Instead, fix the build", "Then the docs", "Then the tests"]);

    unqueueCodeMessage("s1", queuedCodeMessages("s1")[1].id);
    expect(takeQueuedCodeMessage("s1")?.text).toBe("Instead, fix the build");
    expect(takeQueuedCodeMessage("s1")?.text).toBe("Then the tests");
    expect(takeQueuedCodeMessage("s1")).toBeNull();
    expect(queuedCodeMessages("s2")).toHaveLength(0);
  });

  it("go when the conversation's own turn ends, and wait after an error", () => {
    expect(endsCodeTurn([finished("done")])).toBe("sent");
    expect(endsCodeTurn([finished("interrupted")])).toBe("sent");
    expect(endsCodeTurn([finished("error")])).toBe("held");
    expect(endsCodeTurn([finished("done", "agent-1")])).toBeNull();
    expect(endsCodeTurn([finished("done"), started()])).toBeNull();
    expect(endsCodeTurn([started("agent-1")])).toBeNull();
  });
});
