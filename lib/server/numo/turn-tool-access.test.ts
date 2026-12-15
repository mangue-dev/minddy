import { describe, expect, it } from "vitest";
import { CONVERSATION_ASSISTANT_TOOLS } from "@/lib/server/assistant/tools";
import { offeredTools, readerToolSet, turnToolMode, turnToolRefusal } from "./turn-tool-access";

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

describe("a routine occurrence and the owner's MCP connections (MIN-1172)", () => {
  const offered = (routineOrigin?: "scheduled" | "manual" | "event" | "database") =>
    offeredTools(turnToolMode({ routineId: "routine", projectId: PROJECT, routineOrigin }),
      { adminGrant: null, readerAccess: null }).map((tool) => tool.function.name);

  it("lets an occurrence the owner started list and call the connections", () => {
    for (const origin of ["scheduled", "manual"] as const) {
      const mode = turnToolMode({ routineId: "routine", projectId: PROJECT, routineOrigin: origin });
      expect(mode.routineStartedByOwner).toBe(true);
      expect(offered(origin)).toEqual(expect.arrayContaining(["list_mcp_tools", "call_mcp_tool"]));
      expect(turnToolRefusal(mode, "call_mcp_tool")).toBeNull();
      expect(turnToolRefusal(mode, "list_mcp_tools")).toBeNull();
    }
  });

  it("keeps them from an occurrence someone else's action triggered, or of unknown origin", () => {
    for (const origin of ["event", "database", undefined] as const) {
      const mode = turnToolMode({ routineId: "routine", projectId: PROJECT, routineOrigin: origin });
      expect(mode.routineStartedByOwner).toBe(false);
      expect(offered(origin)).not.toContain("call_mcp_tool");
      expect(offered(origin)).not.toContain("list_mcp_tools");
      expect(turnToolRefusal(mode, "call_mcp_tool")).toMatch(/triggered by an event/);
      expect(turnToolRefusal(mode, "list_mcp_tools")).toMatch(/triggered by an event/);
    }
  });

  it("never lets a routine set up a connection, whoever started it", () => {
    for (const origin of ["scheduled", "manual", "event", "database"] as const) {
      const mode = turnToolMode({ routineId: "routine", projectId: PROJECT, routineOrigin: origin });
      expect(offered(origin)).not.toContain("configure_mcp_connection");
      expect(turnToolRefusal(mode, "configure_mcp_connection")).toMatch(/set up outside connections/);
    }
  });

  it("leaves conversations their connections", () => {
    expect(turnToolMode({ routineOrigin: "event" }).routineStartedByOwner).toBe(false);
    expect(turnToolRefusal(turnToolMode({}), "call_mcp_tool")).toBeNull();
  });
});
