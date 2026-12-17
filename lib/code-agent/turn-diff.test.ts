import { describe, expect, it } from "vitest";

import {
  CODE_DIFF_LINES_MAX, CODE_DIFF_TURN_MAX_CHARS, diffEntries, parseNameStatus, parseNumstatZ, patchOmission,
  turnDiffEntries, workingPath,
} from "./turn-diff";

describe("turn diff parsing", () => {
  it("reads git's NUL-separated lists, paths with spaces and accents included", () => {
    const names = "M\0a.txt\0A\0nouveau fichier é.md\0D\0gone.txt\0A\0img.bin\0";
    const counts = "1\t1\ta.txt\0" + "2\t0\tnouveau fichier é.md\0" + "0\t1\tgone.txt\0" + "-\t-\timg.bin\0";
    expect(diffEntries(names, counts)).toEqual([
      { path: "a.txt", change: "modified", binary: false, additions: 1, deletions: 1 },
      { path: "nouveau fichier é.md", change: "added", binary: false, additions: 2, deletions: 0 },
      { path: "gone.txt", change: "deleted", binary: false, additions: 0, deletions: 1 },
      { path: "img.bin", change: "added", binary: true },
    ]);
    expect(parseNameStatus("")).toEqual(new Map());
    expect(parseNumstatZ("-\t-\tx.png\0").get("x.png")).toEqual({ binary: true });
  });

  it("keeps no patch for a binary file, a huge change, or once the turn saved enough", () => {
    const entry = { path: "a.ts", change: "modified" as const, binary: false, additions: 10, deletions: 2 };
    expect(patchOmission(entry, 0)).toBeNull();
    expect(patchOmission({ ...entry, binary: true }, 0)).toBe("binary");
    expect(patchOmission({ ...entry, additions: CODE_DIFF_LINES_MAX + 1 }, 0)).toBe("too_large");
    expect(patchOmission(entry, CODE_DIFF_TURN_MAX_CHARS)).toBe("too_large");
  });

  it("names a reported file as git does from the working folder, nothing outside it", () => {
    expect(workingPath("/repo/.wt", "/repo/.wt/src/a.ts")).toBe("src/a.ts");
    expect(workingPath("/repo/.wt/", "./src/a.ts")).toBe("src/a.ts");
    expect(workingPath("C:\\repo", "C:\\repo\\src\\a.ts")).toBe("src/a.ts");
    expect(workingPath("/repo/.wt", "/etc/hosts")).toBeNull();
    expect(workingPath("/repo/.wt", "../other/a.ts")).toBeNull();
  });

  it("keeps every change of a turn alone in its folder, and only its CLI's files when another worked there", () => {
    const entries = diffEntries("M\0a.ts\0M\0b.ts\0", "1\t0\ta.ts\0" + "1\t0\tb.ts\0");
    expect(turnDiffEntries(entries, { shared: false, reported: new Set() }).map((entry) => entry.path))
      .toEqual(["a.ts", "b.ts"]);
    expect(turnDiffEntries(entries, { shared: true, reported: new Set(["b.ts"]) }).map((entry) => entry.path))
      .toEqual(["b.ts"]);
  });
});
