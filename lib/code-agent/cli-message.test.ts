import { describe, expect, it } from "vitest";
import { codeCliText } from "./cli-message";

const ISSUE = "8b1e04aa-0000-4000-8000-000000000001";

describe("codeCliText", () => {
  it("leaves a message without mentions as written", () => {
    expect(codeCliText("Fix the [login](https://example.com) page")).toBe("Fix the [login](https://example.com) page");
  });

  it("names what each mention points to, with the id minddy's tools take", () => {
    expect(codeCliText(`Fix [@](mention:issue/${ISSUE}) and ask [@](mention:member/u1).`))
      .toBe(`Fix minddy issue ${ISSUE} and ask minddy member u1.`);
    expect(codeCliText("See [@](mention:pull_request/pr1) and [@](mention:scratchpad/notebook)"))
      .toBe("See minddy pull request pr1 and the minddy task notebook");
  });

  it("writes a date as the date", () => {
    expect(codeCliText("Ship by [@](mention:date/2026-12-20?time=09:30)")).toBe("Ship by 2026-12-20 09:30");
  });
});
