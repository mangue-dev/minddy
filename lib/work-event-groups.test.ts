import { describe, expect, it } from "vitest";
import { groupWorkEvents, thinkingPlace, type WorkEvent } from "./work-event-groups";

const action = (key: string, count = 1): WorkEvent<string> => ({ key, kind: "action", count, content: key });
const text = (key: string): WorkEvent<string> => ({ key, kind: "text", content: key });

describe("work event groups", () => {
  it("combines reasoning, commands, and other events only between narration messages", () => {
    const groups = groupWorkEvents([
      action("reasoning"), action("commands", 3), action("subagent"),
      text("Starting exploration"),
      action("search"), action("more reasoning"), action("read", 2),
      text("Found the cause"), action("edit"),
    ]);
    expect(groups.map((group) => group.events.map((event) => event.key))).toEqual([
      ["reasoning", "commands", "subagent"], ["Starting exploration"],
      ["search", "more reasoning", "read"], ["Found the cause"], ["edit"],
    ]);
    expect(groups.map((group) => group.count)).toEqual([5, 0, 4, 0, 1]);
  });

  it("keeps a group key stable as streaming actions arrive and finish", () => {
    const first = action("read");
    const running = { ...action("command"), active: true };
    expect(groupWorkEvents([first])[0]).toMatchObject({ key: "read", count: 1 });
    expect(groupWorkEvents([first, running])[0]).toMatchObject({ key: "read", count: 2, active: true });
    expect(groupWorkEvents([first, { ...running, active: false }])[0]).toMatchObject({ key: "read", count: 2, active: false });
  });

  it("keeps a block out of the actions around it (MIN-1324)", () => {
    const block = (active: boolean): WorkEvent<string> => ({ key: "agent", kind: "block", active, content: "agent" });
    expect(groupWorkEvents([action("a"), action("b"), block(false), action("c")])
      .map((group) => group.events.map((event) => event.key))).toEqual([["a", "b"], ["agent"], ["c"]]);
    const place = (...events: WorkEvent<string>[]) => thinkingPlace(events, { working: true, answering: false });
    // At work, the block is what moves; done, the agent thinks again.
    expect(place(action("a"), block(true))).toBeNull();
    expect(place(block(true), block(false))).toBeNull();
    expect(place(action("a"), block(false))).toBe("line");
    expect(place(block(true), action("c"))).toBe("step");
  });

  it("leaves consecutive text messages and isolated actions ungrouped", () => {
    expect(groupWorkEvents([text("one"), text("two"), action("only action")]).map((group) => group.count)).toEqual([0, 0, 1]);
    expect(groupWorkEvents([])).toEqual([]);
  });
});

describe("where a turn says the agent is thinking", () => {
  const running = (key: string) => ({ ...action(key), active: true });
  const place = (events: WorkEvent<string>[], over: { working?: boolean; answering?: boolean } = {}) =>
    thinkingPlace(events, { working: true, answering: false, ...over });

  it("takes the heading of the last step once its actions are done", () => {
    expect(place([action("read")])).toBe("step");
    expect(place([text("Reading"), action("read"), action("search")])).toBe("step");
  });

  it("is a line of its own at the start of the turn and after text", () => {
    expect(place([])).toBe("line");
    expect(place([action("read"), text("Found it")])).toBe("line");
    // An action of an earlier step that still runs does not cover the text after it.
    expect(place([running("server"), text("The server starts")])).toBe("line");
  });

  it("leaves the place to a running action, even when a later one of the step is done", () => {
    expect(place([text("Reading"), running("read")])).toBeNull();
    expect(place([running("tests"), action("read")])).toBeNull();
  });

  it("goes under text that may be the answer, and away once the agent stops", () => {
    expect(place([action("read")], { answering: true })).toBe("line");
    expect(place([action("read"), text("Done")], { working: false })).toBeNull();
    expect(place([], { working: false, answering: true })).toBeNull();
  });
});
