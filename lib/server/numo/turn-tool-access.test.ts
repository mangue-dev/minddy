import { describe, expect, it } from "vitest";
import { CONVERSATION_ASSISTANT_TOOLS } from "@/lib/server/assistant/tools";
import { readerToolSet, turnToolMode } from "./turn-tool-access";

const PROJECT = "11111111-1111-4111-8111-111111111111";

describe("readerToolSet", () => {
  it("offers a reader read tools only, plus comments when allowed", () => {
    const names = (canComment: boolean) =>
      readerToolSet(CONVERSATION_ASSISTANT_TOOLS, canComment).map((tool) => tool.function.name);
    expect(names(false)).toContain("get_issue");
    expect(names(false)).not.toContain("create_issue");
    expect(names(false)).not.toContain("add_comment");
    expect(names(false)).not.toContain("set_scratchpad");
    expect(names(true)).toContain("add_comment");
    expect(names(true)).not.toContain("respond_to_feedback");
  });
});

describe("turnToolMode", () => {
  it("refuses an intent that claims two turn kinds rather than pick the looser one", () => {
    expect(() => turnToolMode({ wake: { batchId: "batch" }, triggerSource: "mention" })).toThrow();
    expect(() => turnToolMode({ wake: { batchId: "batch" }, routineId: "routine" })).toThrow();
    expect(() => turnToolMode({ routineId: "routine", triggerSource: "mention" })).toThrow();
  });

  it("lets the public help win over every other trigger, with no memory or journal", () => {
    const mode = turnToolMode({ documentation: { articleId: null }, routineId: "routine", projectId: PROJECT });
    expect(mode).toMatchObject({ kind: "documentation", memory: "off", journal: null });
  });

  it("writes memories only in a conversation with the user", () => {
    expect(turnToolMode({}).memory).toBe("write");
    expect(turnToolMode({ memoryEnabled: false }).memory).toBe("off");
    expect(turnToolMode({ triggerSource: "mention", projectId: PROJECT }).memory).toBe("read");
    expect(turnToolMode({ routineId: "routine", projectId: PROJECT }).memory).toBe("read");
  });

  it("scopes the journal of a routine and a mention to their project", () => {
    expect(turnToolMode({ routineId: "routine", projectId: PROJECT }).journal)
      .toEqual({ source: "routine", scoped: true });
    expect(turnToolMode({ triggerSource: "mention", projectId: PROJECT }).journal)
      .toEqual({ source: "mention", scoped: true });
    expect(turnToolMode({}).journal).toEqual({ source: "conversation", scoped: false });
  });

  it("offers web search to every turn except one that switched it off", () => {
    // An intent stored before the field existed has web search, like every turn since.
    expect(turnToolMode({}).webSearch).toBe(true);
    expect(turnToolMode({ webSearchEnabled: true }).webSearch).toBe(true);
    expect(turnToolMode({ webSearchEnabled: false }).webSearch).toBe(false);
  });

  it("carries the routine and the reminder only on the turn kind that runs them", () => {
    const reminder = { watchId: "watch", projectId: null, targetType: "date" as const, targetId: null };
    expect(turnToolMode({ routineId: "routine" })).toMatchObject({ kind: "routine", routineId: "routine", reminder: null });
    expect(turnToolMode({ reminder })).toMatchObject({ kind: "reminder", routineId: null, reminder });
    expect(turnToolMode({ documentation: { articleId: null }, routineId: "routine" }).routineId).toBeNull();
    expect(turnToolMode({})).toMatchObject({ routineId: null, reminder: null });
  });
});
