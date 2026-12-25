import { describe, expect, it } from "vitest";
import messages from "@/messages/en.json";
import type { ToolCallItem } from "@/lib/tool-call-view";
import type { CodeTool } from "./events";
import { codeCompactionFacts, codeToolCallFamily, codeToolCallLabel } from "./tool-labels";

/** The English catalog, formatted the way next-intl fills simple placeholders. */
const catalog = messages.CodeAgent as Record<string, string>;
const t = ((key: string, values: Record<string, string> = {}) =>
  catalog[key].replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? `{${name}}`)) as never;

const call = (name: string, args: unknown, extra: Partial<ToolCallItem> = {}): ToolCallItem => ({
  id: "c1", name, arguments: JSON.stringify(args), status: "complete", success: true, ...extra,
});
const tool = (name: string, description: CodeTool, extra: Partial<ToolCallItem> = {}) => call(name, description, extra);

describe("codeToolCallLabel", () => {
  it("reads the tool description, whatever the CLI calls its tool", () => {
    for (const name of ["Bash", "exec_command", "bash"]) {
      expect(codeToolCallLabel(tool(name, { kind: "command", command: "npm test" }), t)).toBe("Ran npm test");
    }
    expect(codeToolCallLabel(tool("Edit", { kind: "edit", path: "lib/a.ts" }, { status: "running" }), t))
      .toBe("Editing lib/a.ts…");
    expect(codeToolCallLabel(tool("Read", { kind: "read", path: "a.ts" }, { success: false }), t)).toBe("Couldn't read a.ts");
    expect(codeToolCallLabel(tool("mcp", { kind: "mcp", server: "minddy", tool: "get_issue" }), t))
      .toBe("Called get_issue on minddy");
    expect(codeToolCallLabel(tool("WebFetch", { kind: "web", url: "https://docs.example.com" }), t))
      .toBe("Opened https://docs.example.com");
    expect(codeToolCallLabel(tool("TodoWrite", { kind: "other" }), t)).toBe("Used TodoWrite");
  });

  it("says what an everyday command does, and quotes one that failed", () => {
    const run = (command: string, extra: Partial<ToolCallItem> = {}) =>
      codeToolCallLabel(tool("Bash", { kind: "command", command }, extra), t);
    expect(run("rg -n foo lib | head")).toBe("Searched for foo");
    expect(run("sed -n 1,20p a.ts", { status: "running" })).toBe("Reading a.ts…");
    expect(run("ls lib")).toBe("Listed lib");
    expect(run("git diff")).toBe("Read the changes");
    expect(run("git diff", { success: false })).toBe("git diff failed");
    expect(run("grep foo a.ts", { success: false, result: { output: "" } })).toBe("No results for foo");
  });

  it("shows a command's first line only", () => {
    expect(codeToolCallLabel(tool("Bash", { kind: "command", command: "cd app\nnpm test" }), t)).toBe("Ran cd app …");
  });

  it("names a permission's outcome, and expires one the CLI no longer waits on", () => {
    const approval = (extra: Partial<ToolCallItem>) => call("code_approval", { tool: "Bash", summary: "rm -rf build" }, extra);
    expect(codeToolCallLabel(approval({ status: "running" }), t)).toBe("Waiting for permission to use Bash…");
    expect(codeToolCallLabel(approval({ result: { decision: "allow" } }), t)).toBe("Allowed Bash");
    expect(codeToolCallLabel(approval({ result: { decision: "deny" } }), t)).toBe("Denied Bash");
    expect(codeToolCallLabel(approval({}), t)).toBe("Permission request for Bash expired");
  });

  it("names the sub-agent a call started, and leaves questions to the Numo table", () => {
    expect(codeToolCallLabel(tool("Agent", { kind: "other" }), t, "Explore the code")).toBe("Sub-agent: Explore the code");
    expect(codeToolCallLabel(call("ask_user", { questions: [] }), t)).toBeNull();
  });
});

describe("compactions (MIN-1205)", () => {
  const compaction = (extra: Partial<ToolCallItem>) => ({ ...call("compact_context", {}), id: "compaction:c1", ...extra });

  it("leaves a compaction's label to Numo's line, but not a CLI tool that shares its name", () => {
    expect(codeToolCallLabel(compaction({}), t)).toBeNull();
    expect(codeToolCallLabel(tool("compact_context", { kind: "other" }), t)).toBe("Used compact_context");
  });

  it("reads how a compaction started and the context's size from its result", () => {
    expect(codeCompactionFacts(compaction({ result: { status: "finished", trigger: "manual", tokensBefore: 61_506,
      tokensAfter: 25_850 } }))).toEqual({ trigger: "manual", tokensBefore: 61_506, tokensAfter: 25_850 });
    expect(codeCompactionFacts(compaction({ result: { status: "finished" } })))
      .toEqual({ trigger: null, tokensBefore: null, tokensAfter: null });
    expect(codeCompactionFacts(tool("compact_context", { kind: "other" }))).toBeNull();
  });
});

describe("codeToolCallFamily", () => {
  it("counts reads as lookups, edits as updates and searches as searches", () => {
    expect(codeToolCallFamily(tool("Read", { kind: "read", path: "a" }))).toBe("lookup");
    expect(codeToolCallFamily(tool("Edit", { kind: "edit", path: "a" }))).toBe("update");
    expect(codeToolCallFamily(tool("Grep", { kind: "search", query: "x" }))).toBe("search");
    expect(codeToolCallFamily(tool("Bash", { kind: "command", command: "ls" }))).toBe("lookup");
    expect(codeToolCallFamily(tool("Bash", { kind: "command", command: "npm test" }))).toBe("other");
    expect(codeToolCallFamily(call("ask_user", {}))).toBeNull();
  });
});
