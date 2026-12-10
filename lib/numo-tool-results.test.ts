import { describe, expect, it } from "vitest";
import { resultObject, resultRecord, seedProposalFields, settingsEcho } from "./numo-tool-results";

describe("tolerant tool result readers", () => {
  it("reads objects and ignores text, arrays and null (results stored as plain content)", () => {
    expect(resultRecord({ a: 1 })).toEqual({ a: 1 });
    for (const odd of ["plain text", ["x"], null, undefined, 3]) expect(resultRecord(odd)).toBeUndefined();
    expect(resultObject({ issue: { id: "i" } }, "issue")).toEqual({ id: "i" });
    expect(resultObject({ issue: "i" }, "issue")).toBeUndefined();
    expect(resultObject("text", "issue")).toBeUndefined();
    expect(settingsEcho({ settings: { theme: "dark" } })).toEqual({ theme: "dark" });
  });

  it("reads a seed proposal and refuses a lost or empty one", () => {
    const proposal = { issues: [{ title: "A" }] };
    expect(seedProposalFields({ project_id: "p", proposal })?.proposal).toBe(proposal);
    expect(seedProposalFields({ project_id: "p", proposal: { issues: [] } })).toBeNull();
    expect(seedProposalFields({ project_id: "p" })).toBeNull();
    expect(seedProposalFields({ proposal })).toBeNull();
    expect(seedProposalFields("text")).toBeNull();
  });
});
