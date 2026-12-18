import { describe, expect, it } from "vitest";
import { CODE_COMMANDS_MAX, codeCommand, codeCommandList, codeCommandOf } from "./commands";

describe("codeCommandOf (MIN-1205)", () => {
  it("reads a command written at the start of a message, and what follows it", () => {
    expect(codeCommandOf("/compact")).toEqual({ name: "compact", args: "" });
    expect(codeCommandOf("  /review only the parser\nand the tests ")).toEqual({ name: "review", args: "only the parser\nand the tests" });
    expect(codeCommandOf("/vercel:deploy prod")).toEqual({ name: "vercel:deploy", args: "prod" });
  });

  it("leaves a path or a slash inside the text alone", () => {
    expect(codeCommandOf("/usr/bin is missing")).toBeNull();
    expect(codeCommandOf("Run /compact later")).toBeNull();
    expect(codeCommandOf("/")).toBeNull();
  });
});

describe("codeCommandList (MIN-1205)", () => {
  it("keeps one entry per name, the kept built-ins first, each description on one line", () => {
    const list = codeCommandList([
      codeCommand("pdf", "Work with PDF files\nMore details"),
      codeCommand("review", "", " [instructions] "),
      codeCommand("pdf", "Another"),
      codeCommand("compact", ""),
      codeCommand("has space", "Dropped"),
      null,
    ]);
    expect(list).toEqual([
      { name: "review", description: "", argumentHint: "[instructions]" },
      { name: "compact", description: "" },
      { name: "pdf", description: "Work with PDF files" },
    ]);
  });

  it("stops at its ceiling", () => {
    const many = Array.from({ length: CODE_COMMANDS_MAX + 20 }, (_, index) => codeCommand(`skill-${index}`, ""));
    expect(codeCommandList(many)).toHaveLength(CODE_COMMANDS_MAX);
  });
});
