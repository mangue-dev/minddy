import { describe, expect, it } from "vitest";

import { readWorkflowResult, type WorkflowResult } from "./result";
import { resultMarkdown } from "./result-markdown";

const card: WorkflowResult = {
  type: "Opinion",
  conclusion: "Worth doing, smaller",
  workflow: "challenge-idea",
  blocks: [
    { type: "arguments", items: [{ sign: "against", title: "Already\nexists", detail: "In the board." }] },
    { type: "findings", items: [{ severity: "High", level: "high", title: "Open link", location: "lib/a.ts:3", status: { label: "To fix", state: "todo" } }] },
    { type: "options", items: [{ title: "A", recommended: true, pros: ["Fast"] }, { title: "B", cons: ["Slow"] }] },
    { type: "measures", items: [{ label: "Load", before: "4 s", after: "2 s", change: "-50%", trend: "better" }] },
    { type: "text", title: "Notes", markdown: "One **thing**." },
  ],
};

describe("readWorkflowResult", () => {
  it("reads a call's arguments, whatever the CLI adds to them", () => {
    expect(readWorkflowResult({ ...card, project_id: "p", records: null })).toEqual(card);
    expect(readWorkflowResult({ ...card, workflow: null })?.workflow).toBeUndefined();
  });

  it("is no card when the arguments were cut or say something else", () => {
    for (const input of [null, "cut…", [card], {}, { ...card, blocks: "cut…" }, { ...card, blocks: [{ type: "chart" }] },
      { ...card, blocks: [{ type: "options", items: [{ title: "Only one" }] }] }, { ...card, workflow: "unknown" }]) {
      expect(readWorkflowResult(input)).toBeNull();
    }
  });
});

describe("resultMarkdown", () => {
  it("keeps every block in the issue or the page made from the card", () => {
    expect(resultMarkdown(card, { sign: (sign) => sign, recommended: "best" })).toBe([
      "- **against** Already exists\n  In the board.",
      "- **High** Open link (`lib/a.ts:3`): To fix",
      "### A (best)\n\n- **for** Fast\n\n### B\n\n- **against** Slow",
      "- Load: 4 s → 2 s (-50%)",
      "## Notes\n\nOne **thing**.",
    ].join("\n\n"));
  });
});
