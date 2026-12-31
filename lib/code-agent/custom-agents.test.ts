import { describe, expect, it } from "vitest";

import { customAgentLine, parseCustomAgentCommand, splitAgentArguments } from "./custom-agents";

describe("the command of an added agent (MIN-1281)", () => {
  it("takes a program's name or its absolute path, never one that depends on the folder", () => {
    for (const command of ["qwen", "/opt/agents/run", "~/bin/agent", "C:\\agents\\run.exe", "\\\\server\\share\\run.exe"]) {
      expect(parseCustomAgentCommand({ command: ` ${command} `, args: ["--acp"] })).toEqual({ command, args: ["--acp"] });
    }
    for (const command of ["", " ", "./agent", "../agent", "bin/agent", "bin\\agent", ".", "..", 12, null]) {
      expect(parseCustomAgentCommand({ command, args: [] })).toBeNull();
    }
  });

  it("refuses what could hide part of the command from the person who accepts it", () => {
    for (const hidden of ["a\nb", "a\u001b[2K", "a\u202eb", "a\u2066b", "a\u0000"]) {
      expect(parseCustomAgentCommand({ command: "qwen", args: [hidden] })).toBeNull();
      expect(parseCustomAgentCommand({ command: hidden, args: [] })).toBeNull();
    }
    expect(parseCustomAgentCommand({ command: "qwen", args: "--acp" })).toBeNull();
    expect(parseCustomAgentCommand({ command: "qwen", args: Array.from({ length: 51 }, () => "x") })).toBeNull();
    expect(parseCustomAgentCommand({ command: "qwen", args: ["x".repeat(1_001)] })).toBeNull();
  });

  it("parts the arguments at spaces, keeps what is quoted, and leaves every other character alone", () => {
    expect(splitAgentArguments("  --acp   --model 'big one' --path=\"C:\\a b\" '' ")).toEqual(["--acp", "--model", "big one", "--path=C:\\a b", ""]);
    expect(splitAgentArguments("$(id) `id` ; rm *")).toEqual(["$(id)", "`id`", ";", "rm", "*"]);
    expect(splitAgentArguments("")).toEqual([]);
    expect(splitAgentArguments("--name 'open")).toBeNull();
  });

  it("shows a command that reads back the same", () => {
    const args = ["--acp", "big one", "", "it's", "say \"hi\""];
    expect(splitAgentArguments(customAgentLine({ command: "agent", args }))).toEqual(["agent", ...args]);
  });
});
