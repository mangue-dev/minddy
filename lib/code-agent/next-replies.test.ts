import { describe, expect, it } from "vitest";

import { codeEventSchema, type CodeEvent } from "./events";
import { CODE_REPLIES_INSTRUCTIONS, codeNextReplies, CodeRepliesFilter, takeCodeReplies } from "./next-replies";

const BLOCK = "<minddy-replies>\n- Open a pull request\n- Add a test first\n</minddy-replies>";

describe("takeCodeReplies", () => {
  it("takes the block that closes a message out of it, with or without its closing tag", () => {
    const expected = { text: "Done.", replies: ["Open a pull request", "Add a test first"] };
    expect(takeCodeReplies(`Done.\n\n${BLOCK}\n`)).toEqual(expected);
    expect(takeCodeReplies("Done.\r\n\r\n<minddy-replies>\r\n1. Open a pull request\r\n2. Add a test first")).toEqual(expected);
    expect(takeCodeReplies(BLOCK)).toEqual({ ...expected, text: "" });
    // As Codex wrote it once.
    expect(takeCodeReplies("Done.\n\n< minddy-replies >\n- Open a pull request\n- Add a test first\n</minddy-replies>")).toEqual(expected);
  });

  it("leaves a message that only talks about the block as it is", () => {
    for (const text of ["Done.", `The format:\n\`\`\`\n${BLOCK}\n\`\`\``, `${BLOCK}\nThat is the format.`,
      "It closes with <minddy-replies>", "<minddy-replies>\nis the opening tag."]) {
      expect(takeCodeReplies(text)).toEqual({ text, replies: [] });
    }
  });

  it("keeps three replies at most, each once, and none that a button could not show whole", () => {
    const lines = ["Yes", "Yes", `Do it ${"x".repeat(200)}`, "Safe\u202Etxet", "No", "Later", "Never"];
    expect(takeCodeReplies(`<minddy-replies>\n${lines.map((line) => `- ${line}`).join("\n")}\n</minddy-replies>`).replies)
      .toEqual(["Yes", "No", "Later"]);
  });

  it("reads the example the agent is given", () => {
    const example = /<minddy-replies>[\s\S]*?<\/minddy-replies>/.exec(CODE_REPLIES_INSTRUCTIONS)?.[0] ?? "";
    expect(takeCodeReplies(example).replies).toHaveLength(2);
  });
});

describe("CodeRepliesFilter", () => {
  const written = (text: string, size: number) => {
    const filter = new CodeRepliesFilter();
    const pieces: string[] = [];
    for (let index = 0; index < text.length; index += size) pieces.push(filter.push(text.slice(index, index + size)));
    return pieces.join("");
  };

  it("never shows the block, however the message is cut", () => {
    for (let size = 1; size <= 40; size += 1) {
      for (const block of [BLOCK, BLOCK.replace("<minddy-replies>", "< minddy-replies >")]) {
        expect(written(`Fixed <b> in a.\n  <main>\nDone.\n${block}`, size)).toBe("Fixed <b> in a.\n  <main>\nDone.\n");
      }
    }
  });

  it("holds a line only while it can still open the block", () => {
    const filter = new CodeRepliesFilter();
    expect(filter.push("Use\n<mind")).toBe("Use\n");
    expect(filter.push("map>")).toBe("<mindmap>");
    expect(filter.push(" and <minddy-replies>")).toBe(" and <minddy-replies>");
  });
});

describe("codeNextReplies", () => {
  type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;
  const events = (...bodies: Body[]) => bodies.map((body, seq) => codeEventSchema.parse({ ...body, seq, at: "2026-12-25T10:00:00.000Z" }));
  const turn = (reason: "done" | "interrupted" | "error" = "done"): Body[] => [
    { type: "user_message", text: "Fix it" },
    { type: "turn_started", turnId: "t1" },
    { type: "text", messageId: "m1", text: "Fixed.", suggestions: ["Open a pull request"] },
    { type: "turn_finished", turnId: "t1", reason },
  ];

  it("offers the last message's replies once its turn ended, what git reports after it included", () => {
    expect(codeNextReplies(events(...turn()))).toEqual(["Open a pull request"]);
    expect(codeNextReplies(events(...turn(), { type: "branch", branch: "fix" },
      { type: "text", messageId: "c1", text: "Child", parent: "sub" } as Body))).toEqual(["Open a pull request"]);
    expect(codeNextReplies(events(...turn().slice(0, 3)))).toEqual([]);
  });

  it("takes them away with a new message, a new turn, a later text, a stop or a failure", () => {
    expect(codeNextReplies(events(...turn(), { type: "user_message", text: "Wait" }))).toEqual([]);
    expect(codeNextReplies(events(...turn(), { type: "turn_started", turnId: "t2" }))).toEqual([]);
    expect(codeNextReplies(events(...turn(), { type: "turn_started", turnId: "t2" },
      { type: "turn_finished", turnId: "t2", reason: "done" }))).toEqual([]);
    expect(codeNextReplies(events(...turn().slice(0, 3), { type: "text", messageId: "m2", text: "One more thing." },
      { type: "turn_finished", turnId: "t1", reason: "done" }))).toEqual([]);
    expect(codeNextReplies(events(...turn("interrupted")))).toEqual([]);
    expect(codeNextReplies(events(...turn("error")))).toEqual([]);
  });
});
