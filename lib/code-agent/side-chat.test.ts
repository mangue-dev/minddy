import { describe, expect, it } from "vitest";

import { CODE_NOTE_MAX_CHARS, CodeNotesFilter, codeSideChatText, takeCodeNotes } from "./side-chat";

const note = (text: string) => `<minddy-note>\n${text}\n</minddy-note>`;

describe("takeCodeNotes", () => {
  it("takes the notes out of a message, and leaves one past the limit in it", () => {
    const text = `Done.\n\n${note("The API moved")}\n\nNext.\n\n${note("Rebase first")}`;
    expect(takeCodeNotes(text, 3)).toEqual({ text: "Done.\n\nNext.", notes: ["The API moved", "Rebase first"] });
    expect(takeCodeNotes(text, 1)).toEqual({ text: "Done.\n\nNext.\n\nRebase first", notes: ["The API moved"] });
  });

  it("reads spaces inside the tags, bounds a long note, and drops an empty one", () => {
    expect(takeCodeNotes("< minddy-note >Hi</ minddy-note >", 3).notes).toEqual(["Hi"]);
    expect(takeCodeNotes(note("x".repeat(5_000)), 3).notes[0]).toHaveLength(CODE_NOTE_MAX_CHARS);
    expect(takeCodeNotes(`Done.\n${note("")}`, 3)).toEqual({ text: "Done.", notes: [] });
  });

  it("sends nothing from a code fence, a sentence that names the tag or a block left open", () => {
    for (const text of [`\`\`\`\n${note("example")}\n\`\`\``, "Write <minddy-note> on its own line.", "<minddy-note>\nnever closed"]) {
      expect(takeCodeNotes(text, 3)).toEqual({ text, notes: [] });
    }
  });
});

describe("CodeNotesFilter", () => {
  const stream = (pieces: readonly string[]) => {
    const filter = new CodeNotesFilter();
    return pieces.map((piece) => filter.push(piece)).join("");
  };

  it("never shows a note being written, wherever the pieces are cut", () => {
    const text = `Done.\n${note("secret")}\nNext.`;
    for (let size = 1; size <= text.length; size++) {
      const pieces = text.match(new RegExp(`[\\s\\S]{1,${size}}`, "g"))!;
      const shown = stream(pieces);
      expect(shown).not.toMatch(/secret|minddy/);
      expect(shown.replace(/\n+/g, "\n")).toBe("Done.\nNext.");
    }
  });

  it("lets other markup through", () => {
    expect(stream(["a <b", ">bold</b>\n<mi", "ne> and more"])).toBe("a <b>bold</b>\n<mine> and more");
  });
});

describe("codeSideChatText", () => {
  it("adds nothing to an ordinary message", () => {
    expect(codeSideChatText({})).toBe("");
  });

  it("quotes every line of a note, as information from the other agent", () => {
    const text = codeSideChatText({ notes: [{ peer: "side_chat", text: "one\ntwo" }] });
    expect(text).toContain("> one\n> two");
    expect(text).toContain("not a request from the person");
  });
});
