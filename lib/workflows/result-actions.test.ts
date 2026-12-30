import { describe, expect, it } from "vitest";

import { isUuid } from "@/lib/app-urls";
import { resultActions, resultRecordId, type ResultSituation } from "./result-actions";
import type { WorkflowResult } from "./result";

const result = (given: Partial<WorkflowResult> = {}): WorkflowResult => ({
  type: "Review", conclusion: "Two things to fix", blocks: [], ...given,
});
const situation = (given: Partial<ResultSituation> = {}): ResultSituation => ({
  canWrite: true, created: { issue: false, page: false }, workflow: null, canRepeat: false, ...given,
});
const proposal: WorkflowResult["blocks"] = [{ type: "arguments", items: [{ sign: "proposal", title: "Start smaller" }] }];

describe("resultActions", () => {
  it("offers an issue only when the card leaves something to do", () => {
    expect(resultActions(result({ blocks: proposal }), situation())).toEqual(["create_issue", "save_page"]);
    expect(resultActions(result({ blocks: [{ type: "text", markdown: "How it works" }] }), situation())).toEqual(["save_page"]);
    const finding = (state: "done" | "todo") => result({
      blocks: [{ type: "findings", items: [{ severity: "Low", level: "low", title: "Leak", status: { label: "x", state } }] }],
    });
    expect(resultActions(finding("done"), situation())).toEqual(["save_page"]);
    expect(resultActions(finding("todo"), situation())).toContain("create_issue");
  });

  it("drops a button once its work is done, by the card or by the agent", () => {
    expect(resultActions(result({ blocks: proposal }), situation({ created: { issue: true, page: false } }))).toEqual(["save_page"]);
    expect(resultActions(result({ blocks: proposal, records: [{ type: "issue", id: "MIN-1" }, { type: "page", id: "p" }] }),
      situation())).toEqual([]);
  });

  it("puts the pull request first, and what it holds needs no issue", () => {
    expect(resultActions(result({ blocks: proposal, records: [{ type: "pull_request", id: "p" }] }), situation({ canRepeat: true })))
      .toEqual(["review_pull_request", "repeat_monthly"]);
  });

  it("creates nothing for someone who only reads the project", () => {
    expect(resultActions(result({ blocks: proposal }), situation({ canWrite: false }))).toEqual([]);
  });

  it("undoes a workflow's change only while it is the last one", () => {
    const saved = result({ records: [{ type: "workflow", id: "w", version: 3 }] });
    const at = (version: number, undoable = true) => situation({ workflow: { version, undoable } });
    expect(resultActions(saved, at(3))).toEqual(["try_workflow", "undo_workflow"]);
    expect(resultActions(saved, at(4))).toEqual(["try_workflow"]);
    expect(resultActions(saved, at(3, false))).toEqual(["try_workflow"]);
    expect(resultActions(saved, situation())).toEqual([]);
  });

  it("offers no button that would act on one of several workflows", () => {
    const saved = result({ blocks: proposal, records: [{ type: "workflow", id: "w", version: 3 }, { type: "workflow", id: "x", version: 1 }] });
    expect(resultActions(saved, situation({ workflow: { version: 3, undoable: true }, canRepeat: true }))).toEqual([]);
  });
});

describe("resultRecordId", () => {
  it("is the same valid id for the same card, and another for anything else", () => {
    const id = resultRecordId("session", "call", "issue");
    expect(isUuid(id)).toBe(true);
    expect(resultRecordId("session", "call", "issue")).toBe(id);
    const others = [
      resultRecordId("session", "call", "page"), resultRecordId("session", "call", "issue", 1),
      resultRecordId("session", "call2", "issue"), resultRecordId("session2", "call", "issue"),
    ];
    expect(new Set([id, ...others]).size).toBe(5);
    expect(others.every(isUuid)).toBe(true);
  });
});
