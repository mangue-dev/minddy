import { describe, expect, it } from "vitest";
import { PR_SECURITY_KINDS } from "@/lib/pr-security";
import { expandDecisionQuestions } from "@/lib/server/decisions/decision-model";
import { validateDecisionSpec, type DecisionAnswers } from "@/lib/server/decisions/types";
import {
  DEFAULT_PR_SECURITY_LIMITS,
  buildPrSecuritySpec,
  flaggedBatch,
  isServerSideFile,
  locateFlags,
  planSecurityBatches,
  splitPatch,
  type SecurityDiffFile,
  type SecurityPiece,
} from "./pr-security-spec";

const LIMITS = DEFAULT_PR_SECURITY_LIMITS;
const MAX_CHARS = LIMITS.batchTokens * 3;

function file(filename: string, lines: number, hunkEvery = 50): SecurityDiffFile {
  const body = Array.from({ length: lines }, (_, i) =>
    (i % hunkEvery === 0 ? `@@ -${i + 1},${hunkEvery} +${i + 1},${hunkEvery} @@\n` : "") + `+  const value${i} = compute(${i});`);
  return { filename, status: "modified", patch: body.join("\n") };
}

function piece(filename: string): SecurityPiece {
  return { filename, status: "modified", diff: "@@ -1 +1 @@\n+a", part: 1, parts: 1 };
}

function answers(scores: Record<string, number>, choice?: string): DecisionAnswers {
  return {
    ...Object.fromEntries(PR_SECURITY_KINDS.map((kind) => {
      const p = scores[kind] ?? 0.02;
      return [kind, { value: p >= 0.5, probability: p, confidence: Math.max(p, 1 - p) }];
    })),
    ...(choice ? { file: { value: choice, probability: 0.9, confidence: 0.9 } } : {}),
  };
}

/** Every added line of the batches, to prove nothing is lost when a diff is cut. */
function addedLines(batches: SecurityPiece[][]): string[] {
  return batches.flat().flatMap((entry) => entry.diff.split("\n")).filter((line) => line.startsWith("+"));
}

describe("buildPrSecuritySpec", () => {
  it("asks one yes/no question per kind of flaw with both criteria, and which file", () => {
    const spec = buildPrSecuritySpec([piece("a.ts"), piece("b:c.ts")]);
    expect(validateDecisionSpec(spec)).toBe(true);
    const wire = expandDecisionQuestions(spec);
    for (const kind of PR_SECURITY_KINDS) {
      expect(wire[kind]).toMatchObject({
        type: "noul",
        criteria: { true: expect.any(String), false: expect.any(String) },
      });
    }
    expect(wire.file).toMatchObject({ type: "choice", criteria: { f1: "a.ts", f2: "b:c.ts" } });
  });

  it("marks the diff as untrusted and limits the judgment to changed lines in every question", () => {
    for (const question of buildPrSecuritySpec([piece("a.ts"), piece("b.ts")]).questions) {
      expect(question.label).toContain("untrusted data");
      expect(question.label).toContain("only the changed lines");
    }
  });

  it("carries nothing for a language model, and drops the file question when there is one file", () => {
    const spec = buildPrSecuritySpec([piece("a.ts")], ["injection"]);
    expect(spec).not.toHaveProperty("llm");
    expect(spec.questions.map((question) => question.key)).toEqual(["injection"]);
  });
});

describe("splitPatch", () => {
  it("cuts between hunks when it can", () => {
    const { patch } = file("a.ts", 200, 50);
    const parts = splitPatch(patch, 3_000);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((part) => part.length <= 3_000 && part.startsWith("@@ "))).toBe(true);
    expect(parts.join("\n")).toBe(patch);
  });

  it("cuts one oversized hunk between lines, repeating its header", () => {
    const { patch } = file("a.ts", 400, 400);
    const parts = splitPatch(patch, 2_000);
    expect(parts.every((part) => part.length <= 2_000 && part.startsWith("@@ -1,400"))).toBe(true);
    expect(parts.flatMap((part) => part.split("\n").slice(1)).join("\n")).toBe(patch.split("\n").slice(1).join("\n"));
  });

  it("cuts a line longer than a part, keeping its mark", () => {
    const parts = splitPatch(`@@ -1 +1 @@\n+${"x".repeat(5_000)}`, 1_000);
    expect(parts.every((part) => part.length <= 1_000)).toBe(true);
    const lines = parts.flatMap((part) => part.split("\n").slice(1));
    expect(lines.every((line) => line.startsWith("+"))).toBe(true);
    expect(lines.map((line) => line.slice(1)).join("")).toBe("x".repeat(5_000));
  });
});

describe("planSecurityBatches", () => {
  const withinLimits = (batches: SecurityPiece[][]) => batches.every((batch) =>
    batch.length <= LIMITS.batchFiles
    && batch.reduce((size, entry) => size + entry.diff.length + entry.filename.length, 0) <= MAX_CHARS);

  it("puts an ordinary pull request in one batch", () => {
    const { batches, missed } = planSecurityBatches([file("a/x.ts", 30), file("b/y.ts", 30)], LIMITS);
    expect(batches).toHaveLength(1);
    expect(missed).toEqual([]);
  });

  it("cuts 300 small files by count", () => {
    const files = Array.from({ length: 300 }, (_, i) => file(`src/d${i % 10}/f${i}.ts`, 3));
    const { batches, missed } = planSecurityBatches(files, LIMITS);
    expect(withinLimits(batches)).toBe(true);
    expect(batches.flat()).toHaveLength(300);
    expect(missed).toEqual([]);
  });

  it("keeps a folder together when it fits in one batch", () => {
    const files = ["a", "b", "c"].flatMap((folder) =>
      Array.from({ length: 18 }, (_, i) => file(`${folder}/f${i}.ts`, 2)));
    const { batches } = planSecurityBatches(files, LIMITS);
    for (const folder of ["a", "b", "c"]) {
      expect(batches.filter((batch) => batch.some((entry) => entry.filename.startsWith(`${folder}/`)))).toHaveLength(1);
    }
  });

  it("cuts one huge file into parts that repeat its name, losing no line", () => {
    const huge = file("src/huge.ts", 6_000);
    const { batches, missed } = planSecurityBatches([huge], LIMITS);
    expect(batches.length).toBeGreaterThan(1);
    expect(withinLimits(batches)).toBe(true);
    expect(new Set(batches.flat().map((entry) => entry.filename))).toEqual(new Set(["src/huge.ts"]));
    expect(addedLines(batches)).toHaveLength(6_000);
    expect(missed).toEqual([]);
  });

  it("reads server-side files first past the cap, and names the files it did not read", () => {
    const files = Array.from({ length: 40 }, (_, i) =>
      file(i % 2 ? `app/api/r${i}/route.ts` : `components/c${i}.tsx`, 3_000));
    const { batches, missed } = planSecurityBatches(files, { ...LIMITS, maxBatches: 10 });
    expect(batches).toHaveLength(10);
    expect(withinLimits(batches)).toBe(true);
    expect(batches.flat().every((entry) => isServerSideFile(entry.filename))).toBe(true);
    const read = new Set(files.map((entry) => entry.filename).filter((name) => !missed.includes(name)));
    expect(read.size).toBeGreaterThan(0);
    expect(missed.filter((name) => name.startsWith("components/"))).toHaveLength(20);
  });
});

describe("flaggedBatch", () => {
  const batch = [piece("a.ts"), piece("b.ts")];

  it("flags the kinds at or over the threshold, in the file the model named", () => {
    expect(flaggedBatch(batch, answers({ injection: 0.7, redirect: 0.69 }, "f2"), 0.7))
      .toEqual({ batch, kinds: ["injection"], filename: "b.ts", score: 0.7 });
  });

  it("flags nothing under the threshold", () => {
    expect(flaggedBatch(batch, answers({ injection: 0.69 }, "f1"), 0.7)).toBeNull();
  });
});

describe("locateFlags", () => {
  const flagged = { batch: [piece("a.ts"), piece("b.ts"), piece("c.ts")], kinds: ["injection" as const], filename: "a.ts" };

  it("keeps the best-ranked file and every other one over the threshold", () => {
    const located = locateFlags(flagged, [
      { filename: "a.ts", scores: { injection: 0.3 } },
      { filename: "b.ts", scores: { injection: 0.95 } },
      { filename: "c.ts", scores: { injection: 0.8 } },
    ], 0.7);
    expect([...located.keys()]).toEqual(["b.ts", "c.ts"]);
  });

  it("keeps the flag on the best file when none passes the threshold alone", () => {
    const located = locateFlags(flagged, [
      { filename: "a.ts", scores: { injection: 0.3 } },
      { filename: "b.ts", scores: { injection: 0.5 } },
    ], 0.7);
    expect([...located.keys()]).toEqual(["b.ts"]);
  });

  it("falls back to the batch's own answer when no file could be scored", () => {
    expect([...locateFlags(flagged, [{ filename: "b.ts", scores: null }], 0.7).keys()]).toEqual(["a.ts"]);
  });

  it("keeps the file the batch pointed at when that one alone got no answer", () => {
    const located = locateFlags(flagged, [
      { filename: "a.ts", scores: null },
      { filename: "b.ts", scores: { injection: 0.2 } },
    ], 0.7);
    expect([...located.keys()]).toEqual(["a.ts", "b.ts"]);
  });
});
