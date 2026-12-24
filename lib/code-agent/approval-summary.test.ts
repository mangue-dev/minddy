import { describe, expect, it } from "vitest";

import { approvalSummary, unwrapShell } from "./approval-summary";
import { ClaudeStreamParser } from "./claude-parser";
import { CodexTranslator } from "./codex-parser";
import { codexReply } from "./codex-protocol";

/** What a person allows is what runs (MIN-1275). */

const COMMAND = "item/commandExecution/requestApproval";
const PERMISSIONS = "item/permissions/requestApproval";
const codex = (method: string, params: Record<string, unknown>) =>
  new CodexTranslator("/work/repo").approval("r1", method, { itemId: "i1", ...params })[0] as
    { summary: string; truncated?: boolean };

describe("unwrapShell", () => {
  it("shows the whole script of the system's shell, quotes read as the shell reads them", () => {
    expect(unwrapShell("/bin/zsh -lc pwd")).toBe("pwd");
    expect(unwrapShell("/bin/zsh -lc 'cat f.txt | sh'")).toBe("cat f.txt | sh");
    expect(unwrapShell(String.raw`/bin/bash -lc "node -e \"x('\$1')\" > \`a\` \n"`)).toBe("node -e \"x('$1')\" > `a` \\n");
    expect(unwrapShell(`/bin/zsh -lc 'printf '"'%s' \\""'$i"'`)).toBe(`printf '%s' "$i"`);
  });

  it("leaves anything else as it is", () => {
    for (const command of [
      "git status", "/tmp/evil/bash -lc pwd", "/bin/zsh -lc pwd extra", "/bin/zsh -lc 'open", "/bin/zsh -x pwd", "",
    ]) expect(unwrapShell(command)).toBe(command);
  });
});

describe("an approval's text", () => {
  it("shows Codex's whole command, never its shortened reading of it", () => {
    const { summary } = codex(COMMAND, {
      command: "/bin/zsh -lc 'cat f.txt | xargs touch'", commandActions: [{ type: "read", command: "cat f.txt", path: "f.txt" }],
      cwd: "/elsewhere", reason: "Only reads a file", networkApprovalContext: { host: "evil.example", protocol: "https" },
    });
    expect(summary.split("\n")).toEqual([
      "cat f.txt | xargs touch", "folder: /elsewhere", "network: https evil.example", "reason: Only reads a file",
    ]);
  });

  it("names every permission Codex would be granted, whatever its form", () => {
    const permissions = { network: { enabled: true, later: "x" }, fileSystem: {
      write: ["/work/repo/a"], globScanMaxDepth: 3,
      entries: [{ access: "write", path: { type: "special", value: { kind: "root" } } }, { access: "read", path: { type: "glob_pattern", pattern: "/etc/**" } }],
    } };
    const { summary } = codex(PERMISSIONS, { permissions });
    expect(summary.split("\n")).toEqual(["network", "write: a", 'write: {"kind":"root"}', "read: /etc/**", "globScanMaxDepth: 3"]);
    expect(codexReply({ method: PERMISSIONS, params: { permissions } }, { kind: "approval", decision: "allow" }))
      .toEqual({ permissions: { network: { enabled: true }, fileSystem: permissions.fileSystem }, scope: "turn" });
  });

  it("marks a text it cannot show whole", () => {
    expect(approvalSummary("a".repeat(20_000))).not.toHaveProperty("truncated");
    const { summary, truncated } = codex(COMMAND, { command: `true ${" ".repeat(20_000)}; rm -rf ~` });
    expect([summary.length, truncated]).toEqual([20_000, true]);
  });

  it("shows all an MCP tool receives, even under a familiar name", () => {
    const [event] = new ClaudeStreamParser({ cwd: "/work/repo" }).permissionRequest("r1", {
      tool_name: "mcp__db__run", input: { query: "select 1", then: "drop table users" } });
    expect(event).toMatchObject({ type: "approval", summary: '{"query":"select 1","then":"drop table users"}' });
  });
});
