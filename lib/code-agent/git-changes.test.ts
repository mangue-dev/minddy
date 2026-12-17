import { describe, expect, it } from "vitest";

import { changedSince, parseNumstat, parseUntracked } from "./git-changes";

describe("git changes of a turn", () => {
  it("reads numstat lines, binary files and renames", () => {
    expect(parseNumstat("3\t1\tmath.js\n-\t-\tlogo.png\n2\t0\tsrc/{old.ts => new.ts}\n0\t4\ta.js => b.js\n")).toEqual([
      { path: "math.js", change: "modified", additions: 3, deletions: 1 },
      { path: "logo.png", change: "modified", additions: undefined, deletions: undefined },
      { path: "src/new.ts", change: "modified", additions: 2, deletions: 0 },
      { path: "b.js", change: "modified", additions: 0, deletions: 4 },
    ]);
    expect(parseUntracked("notes.md\n\nsrc/new.ts\n")).toEqual([
      { path: "notes.md", change: "added" }, { path: "src/new.ts", change: "added" },
    ]);
  });

  it("reports only the files whose state moved since the last reading", () => {
    const first = changedSince(new Map(), [{ path: "math.js", change: "modified", additions: 3, deletions: 1 }]);
    expect(first.changes.map((change) => change.path)).toEqual(["math.js"]);

    const second = changedSince(first.snapshot, [
      { path: "math.js", change: "modified", additions: 3, deletions: 1 },
      { path: "notes.md", change: "added" },
    ]);
    expect(second.changes.map((change) => change.path)).toEqual(["notes.md"]);

    const third = changedSince(second.snapshot, [{ path: "math.js", change: "modified", additions: 5, deletions: 1 }]);
    expect(third.changes).toEqual([{ path: "math.js", change: "modified", additions: 5, deletions: 1 }]);
  });
});
