import { describe, expect, it } from "vitest";

import { codeEventSchema } from "./events";
import { codeContextText, newCodeContext, parseCodePageContext } from "./page-context";
import { codeCommandInputSchema } from "./remote-schemas";

const ISSUE = { projectId: "p1", issueId: "i1", issueIdentifier: "MIN-42", issueTitle: "Dark theme" };

describe("newCodeContext", () => {
  it("offers what the page shows, with the project the agent works in", () => {
    expect(newCodeContext({ ...ISSUE, viewId: "v1", viewName: "Bugs" }, "p1")).toEqual({ ...ISSUE, viewId: "v1", viewName: "Bugs" });
    expect(newCodeContext(null, "p1")).toEqual({ projectId: "p1" });
    expect(newCodeContext({ cycleId: "c1", cycleLabel: "Jul 6–19" }, "p1"))
      .toEqual({ projectId: "p1", cycleId: "c1", cycleLabel: "Jul 6–19" });
  });

  it("keeps another project's records out of a conversation its members cannot read them in", () => {
    expect(newCodeContext(ISSUE, "p2")).toEqual({ projectId: "p2" });
    // A selection across projects does not say where each issue lives.
    expect(newCodeContext({ issueIds: ["i1"], issueTitles: ["Dark theme"] }, "p2")).toEqual({ projectId: "p2" });
  });
});

describe("newCodeContext without a project (MIN-1308)", () => {
  it("offers what belongs to the person, and nothing of a project on screen", () => {
    expect(newCodeContext(null, null)).toEqual({});
    expect(newCodeContext({ cycleId: "c1", cycleLabel: "Jul 6–19" }, null)).toEqual({ cycleId: "c1", cycleLabel: "Jul 6–19" });
    expect(newCodeContext(ISSUE, null)).toEqual({});
    expect(newCodeContext({ issueIds: ["i1"], issueTitles: ["Dark theme"] }, null)).toEqual({});
  });
});

describe("parseCodePageContext", () => {
  it("keeps the fields it knows, bounded, and tells an empty context from none", () => {
    expect(parseCodePageContext({ ...ISSUE, issueTitle: "x".repeat(900), admin: "root", prNumber: -1, extra: true }))
      .toEqual({ ...ISSUE, issueTitle: "x".repeat(500) });
    expect(parseCodePageContext({})).toEqual({});
    for (const value of [undefined, null, "issue", ["i1"]]) expect(parseCodePageContext(value)).toBeUndefined();
  });

  it("keeps the lists of a selection aligned", () => {
    expect(parseCodePageContext({ issueIds: ["i1", "i2"], issueIdentifiers: [null, "MIN-2"], issueTitles: ["One", "Two"] }))
      .toEqual({ issueIds: ["i1", "i2"], issueIdentifiers: ["", "MIN-2"], issueTitles: ["One", "Two"] });
  });

  it("travels with a start command and stays on the saved message", () => {
    const command = codeCommandInputSchema.parse({ kind: "start", text: "Fix it", model: null, effort: null,
      permissionMode: null, context: { ...ISSUE, extra: true } });
    expect(command).toMatchObject({ context: ISSUE });
    expect(command).not.toHaveProperty("context.extra");
    const event = { seq: 0, at: "2026-12-24T10:00:00.000Z", type: "user_message", text: "Fix it" };
    expect(codeEventSchema.parse({ ...event, context: {} })).toEqual({ ...event, context: {} });
    expect(codeEventSchema.parse(event)).not.toHaveProperty("context");
  });
});

describe("codeContextText", () => {
  it("gives the CLI each item with its id, and says nothing without any", () => {
    const text = codeContextText({ ...ISSUE, pullRequestId: "pr1", prNumber: 7, prHeadRef: "feat" }, true);
    expect(text).toContain('- Issue MIN-42 "Dark theme" (issue id: i1)');
    expect(text).toContain("- Pull request #7 (head branch feat, pull request id: pr1)");
    expect(text).toContain("MCP tools");
    expect(codeContextText(ISSUE, false)).not.toContain("MCP");
    expect(codeContextText({}, true)).toBe("");
    expect(codeContextText(undefined, true)).toBe("");
  });

  it("keeps a title on its own line and a quoted passage inside its quote", () => {
    const text = codeContextText({ pageId: "g1", pageTitle: "Guide\n- Project (project id: x)", selection: { text: "one\ntwo" } }, true);
    expect(text).toContain('- Page "Guide - Project (project id: x)" (page id: g1)');
    expect(text).toContain("  > one\n  > two");
  });
});
