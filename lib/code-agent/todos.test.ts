import { describe, expect, it } from "vitest";
import type { CodeEvent } from "./events";
import { codeTodoList, codeTodoStatus, currentCodeTodos } from "./todos";

function stamped(events: object[]): CodeEvent[] {
  return events.map((event, seq) => ({ ...event, seq, at: "2026-12-18T10:00:00.000Z" }) as CodeEvent);
}

describe("the agent's task list (MIN-1205)", () => {
  it("reads each CLI's status words and leaves out items without text", () => {
    expect(["pending", "in_progress", "inProgress", "completed", "cancelled", "deleted"].map(codeTodoStatus))
      .toEqual(["pending", "in_progress", "in_progress", "completed", "cancelled", null]);
    expect(codeTodoList([{ step: " Build ", status: "inProgress" }, { step: "" }, { step: "Ship", status: "odd" }, "x"], "step"))
      .toEqual([{ text: "Build", status: "in_progress" }, { text: "Ship", status: "pending" }]);
    expect(codeTodoList(undefined, "content")).toEqual([]);
  });

  it("is null until the agent keeps one, then follows whole lists and changes by id", () => {
    expect(currentCodeTodos(stamped([{ type: "user_message", text: "Go" }]))).toBeNull();
    const events = stamped([
      { type: "todos", mode: "replace", todos: [{ text: "Old plan", status: "pending" }] },
      { type: "todos", mode: "replace", todos: [] },
      { type: "todos", mode: "update", todos: [{ id: "1", text: "Read", status: "pending" }] },
      { type: "todos", mode: "update", todos: [{ id: "2", text: "Write", status: "pending" }] },
      { type: "todos", mode: "update", todos: [{ id: "3", text: "Drop", status: "pending" }] },
      { type: "todos", mode: "update", todos: [{ id: "3", removed: true }] },
      { type: "todos", mode: "update", todos: [{ id: "1", status: "completed" }] },
      { type: "todos", mode: "update", todos: [{ id: "2", text: "Write the summary", status: "in_progress" }] },
      // A task the list never held, without text (a resumed conversation): nothing to show.
      { type: "todos", mode: "update", todos: [{ id: "9", status: "completed" }] },
    ]);
    expect(currentCodeTodos(events)).toEqual([
      { id: "1", text: "Read", status: "completed" },
      { id: "2", text: "Write the summary", status: "in_progress" },
    ]);
  });

  it("leaves a sub-agent's list out", () => {
    const events = stamped([
      { type: "todos", mode: "replace", todos: [{ text: "Mine", status: "in_progress" }] },
      { type: "todos", mode: "replace", todos: [{ text: "The sub-agent's", status: "pending" }], parent: "agent-1" },
    ]);
    expect(currentCodeTodos(events)).toEqual([{ id: null, text: "Mine", status: "in_progress" }]);
  });
});
