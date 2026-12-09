import { describe, expect, it } from "vitest";
import { parseToolCallArguments, repairToolCallArguments } from "./tool-call-arguments";

const PLAN = "## Phase 1\\n- [ ] Map the \\\"invite\\\" routes {not a brace}\\n- [ ] Fix (then retest)";

describe("repairToolCallArguments", () => {
  it.each([
    // The two endings Claude Haiku 5.5 streamed through OpenRouter.
    ["a stray parenthesis among the closers", `{"issue_ids":["MIN-1"],"fields":{"plan":"${PLAN}"})}`],
    ["one brace too many", `{"issue_ids":["MIN-1"],"fields":{"plan":"${PLAN}"}}}`],
    ["a missing brace", `{"issue_ids":["MIN-1"],"fields":{"plan":"${PLAN}"}`],
    ["a bracket closed as a brace", `{"issue_ids":["MIN-1"}`],
  ])("rebuilds %s and keeps every value", (_name, raw) => {
    const repaired = repairToolCallArguments(raw);
    expect(repaired).not.toBeNull();
    const args = JSON.parse(repaired!);
    expect(args.issue_ids).toEqual(["MIN-1"]);
    if (args.fields) expect(args.fields.plan).toBe(JSON.parse(`"${PLAN}"`));
  });

  it("leaves valid arguments alone", () => {
    expect(repairToolCallArguments('{"title":"Ok"}')).toBeNull();
    expect(repairToolCallArguments("{}")).toBeNull();
  });

  it.each([
    ["a value cut off inside a string", '{"title":"Half a sen'],
    ["content after the object closed", '{"title":"A"},"extra":1}'],
    ["a closer it never opened in the middle", '{"a":"x"]],"b":"y"}'],
    ["an array at the root", '["a"]]'],
    ["a dangling key", '{"title":}'],
    ["nothing", ""],
  ])("refuses %s", (_name, raw) => {
    expect(repairToolCallArguments(raw)).toBeNull();
    expect(parseToolCallArguments(raw)).toBeNull();
  });
});

describe("parseToolCallArguments", () => {
  it("reads valid and repairable arguments as objects", () => {
    expect(parseToolCallArguments('{"title":"Ok"}')).toEqual({ title: "Ok" });
    expect(parseToolCallArguments('{"title":"Ok"}}')).toEqual({ title: "Ok" });
    expect(parseToolCallArguments("[1]")).toBeNull();
  });
});
