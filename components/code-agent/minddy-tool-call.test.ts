import { expect, it } from "vitest";
import type { CodeTool } from "@/lib/code-agent/events";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { minddyToolCall, readsMinddy } from "./minddy-tool-call";

const item = (result?: unknown) =>
  ({ id: "c1", name: "mcp__minddy__tool", arguments: "{}", status: "complete", result }) as unknown as ToolCallItem;
const mcp = (tool: string, args: unknown = {}) => ({ kind: "mcp", server: "minddy", tool, arguments: args }) as CodeTool;

it("describes a call to minddy with the Numo tool that does the same", () => {
  const call = minddyToolCall(item({ output: '{"issues":[1,2]}' }), mcp("minddy_list_issues", { status: "todo" }));
  expect(call).toMatchObject({ name: "list_issues", arguments: '{"status":"todo"}', result: { issues: [1, 2] } });
  expect(minddyToolCall(item(), mcp("minddy_get_pull_request"))?.name).toBe("read_pull_request");
  expect(minddyToolCall(item(), mcp("minddy_update_issues", { issues: ["MIN-1"] }))?.arguments)
    .toBe('{"issues":["MIN-1"],"issue_ids":["MIN-1"]}');
});

it("does without a result it cannot read", () => {
  expect(minddyToolCall(item({ output: '{"issues":[1,' }), mcp("minddy_list_issues"))?.result).toBeUndefined();
});

it("leaves the calls of other servers alone", () => {
  expect(minddyToolCall(item(), mcp("search_screens"))).toBeNull();
  expect(minddyToolCall(item(), null)).toBeNull();
});

it("tells a read from a change", () => {
  expect(readsMinddy({ name: "list_issues" })).toBe(true);
  expect(readsMinddy({ name: "update_issues" })).toBe(false);
});
