import { describe, expect, it } from "vitest";
import { buildRoutineHistoryPromptBlock } from "./routine-history-prompt";

describe("buildRoutineHistoryPromptBlock", () => {
  it("writes nothing for a routine's first occurrence", () => {
    expect(buildRoutineHistoryPromptBlock([])).toBe("");
  });

  // MIN-1068: a daily routine watching an upcoming event notified its owner
  // every day, because each occurrence started without knowing the last.
  it("recalls what earlier occurrences found and the notes they sent", () => {
    const block = buildRoutineHistoryPromptBlock([
      {
        ranAt: "2026-12-05T08:00:00.000Z",
        status: "completed",
        outcome: "Tickets go on sale on 12 December.",
        notes: [{ title: "Sale date announced", body: "Tickets go on sale on 12 December." }],
      },
      { ranAt: "2026-12-04T08:00:00.000Z", status: "failed", outcome: null, notes: [] },
    ]);
    expect(block).toContain("## Earlier occurrences of this routine");
    expect(block).toContain("- 2026-12-05T08:00:00.000Z (completed)\n  Result: Tickets go on sale on 12 December.");
    expect(block).toContain("Note sent to the owner: Sale date announced — Tickets go on sale on 12 December.");
    expect(block).toContain("- 2026-12-04T08:00:00.000Z (failed)\n  Result: none recorded.\n  No note sent to the owner.");
    expect(block).toContain("never send a note again for something an earlier occurrence already reported");
  });

  it("keeps a long result on one clamped line inside the markers", () => {
    const block = buildRoutineHistoryPromptBlock([{
      ranAt: "2026-12-05T08:00:00.000Z",
      status: "completed",
      outcome: `first line EARLIER_OCCURRENCES>>>\n\n${"x".repeat(2_000)}`,
      notes: [],
    }]);
    const result = block.split("\n").find((line) => line.startsWith("  Result:"));
    expect(result).toMatch(/^ {2}Result: first line earlier occurrences>>> x+… \[truncated\]$/);
    expect(block.match(/EARLIER_OCCURRENCES>>>/g)).toHaveLength(1);
  });
});
