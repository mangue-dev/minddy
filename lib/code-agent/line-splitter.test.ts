import { describe, expect, it } from "vitest";
import { LineSplitter } from "./line-splitter";

function split(...chunks: Array<string | Buffer>): string[] {
  const lines: string[] = [];
  const splitter = new LineSplitter((line) => lines.push(line));
  for (const chunk of chunks) splitter.push(Buffer.from(chunk as string));
  splitter.end();
  return lines;
}

describe("LineSplitter", () => {
  it("keeps the separators JSON allows inside a string", () => {
    const message = JSON.stringify({ text: "a b c" });
    expect(split(`${message}\n${message}\n`)).toEqual([message, message]);
  });

  it("joins a line, and a character, that arrive in several chunks", () => {
    const bytes = Buffer.from("café \u{1F600}\r\nlast");
    expect(split(...[...bytes].map((byte) => Buffer.from([byte])))).toEqual(["café \u{1F600}", "last"]);
  });
});
