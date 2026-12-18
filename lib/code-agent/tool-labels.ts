import type { useTranslations } from "next-intl";

import type { ToolCallFamily, ToolCallItem } from "@/lib/tool-call-view";
import { codeToolSchema, type CodeTool } from "./events";
import {
  CODE_APPROVAL_TOOL, CODE_SUBAGENT_TOOL, CODE_WORKFLOW_TOOL, isCodeCompactionCall,
} from "./to-assistant-messages";

/**
 * The line each CLI tool gets in the code chat (MIN-1132). A call's
 * arguments are the event's `tool` description (`lib/code-agent/events.ts`),
 * so a label never depends on the CLI's own tool names: `Bash`,
 * `exec_command` and OpenCode's `bash` all read "Ran npm test". The thread's
 * Numo table keeps `ask_user`, which the code agent's questions reuse.
 */

type CodeTranslate = ReturnType<typeof useTranslations<"CodeAgent">>;

const COMMAND_LABEL_MAX = 160;

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function parseArguments(item: Pick<ToolCallItem, "arguments">): Record<string, unknown> {
  if (!item.arguments) return {};
  try {
    return record(JSON.parse(item.arguments)) ?? {};
  } catch {
    return {};
  }
}

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** The first line of a command, cut to what one line shows. */
function commandLine(command: string): string {
  const first = command.trim().split("\n")[0] ?? "";
  const cut = first.length > COMMAND_LABEL_MAX ? `${first.slice(0, COMMAND_LABEL_MAX)}…` : first;
  return command.trim().includes("\n") && cut === first ? `${cut} …` : cut;
}

/** The tool a CLI call describes, or null for a call that is not one. */
export function codeToolOf(item: Pick<ToolCallItem, "arguments">): CodeTool | null {
  const parsed = codeToolSchema.safeParse(parseArguments(item));
  return parsed.success ? parsed.data : null;
}

type Phase = "running" | "done" | "failed";

function phaseOf(item: ToolCallItem): Phase {
  if (item.status === "running") return "running";
  return item.success === false ? "failed" : "done";
}

function toolLabel(tool: CodeTool, name: string, phase: Phase, t: CodeTranslate): string {
  switch (tool.kind) {
    case "command": {
      const command = commandLine(tool.command) || name;
      if (phase === "running") return t("toolCommandRunning", { command });
      return phase === "failed" ? t("toolCommandFailed", { command }) : t("toolCommandDone", { command });
    }
    case "edit":
      if (phase === "running") return t("toolEditRunning", { path: tool.path });
      return phase === "failed" ? t("toolEditFailed", { path: tool.path }) : t("toolEditDone", { path: tool.path });
    case "read":
      if (phase === "running") return t("toolReadRunning", { path: tool.path });
      return phase === "failed" ? t("toolReadFailed", { path: tool.path }) : t("toolReadDone", { path: tool.path });
    case "search":
      if (phase === "running") return t("toolSearchRunning", { query: tool.query });
      return phase === "failed" ? t("toolSearchFailed", { query: tool.query }) : t("toolSearchDone", { query: tool.query });
    case "web": {
      if (tool.url) {
        if (phase === "running") return t("toolOpenRunning", { url: tool.url });
        return phase === "failed" ? t("toolOpenFailed", { url: tool.url }) : t("toolOpenDone", { url: tool.url });
      }
      const query = tool.query ?? name;
      if (phase === "running") return t("toolWebSearchRunning", { query });
      return phase === "failed" ? t("toolWebSearchFailed", { query }) : t("toolWebSearchDone", { query });
    }
    case "mcp": {
      const values = { tool: tool.tool, server: tool.server };
      if (phase === "running") return t("toolMcpRunning", values);
      return phase === "failed" ? t("toolMcpFailed", values) : t("toolMcpDone", values);
    }
    case "other":
      if (phase === "running") return t("toolOtherRunning", { name });
      return phase === "failed" ? t("toolOtherFailed", { name }) : t("toolOtherDone", { name });
  }
}

/**
 * The label of a code agent call, or null for one the Numo table labels
 * (`ask_user`, a compaction). `subagentDescription` names the sub-agent a call started,
 * when it started one (Claude Code's `Agent` tool).
 */
export function codeToolCallLabel(item: ToolCallItem, t: CodeTranslate, subagentDescription?: string | null): string | null {
  if (item.name === "ask_user" || isCodeCompactionCall(item)) return null;
  const args = parseArguments(item);
  const result = record(item.result);

  if (subagentDescription || item.name === CODE_SUBAGENT_TOOL) {
    return t("toolSubagent", { description: subagentDescription || text(args.description) || item.name });
  }
  if (item.name === CODE_APPROVAL_TOOL) {
    const tool = text(args.tool) || item.name;
    const decision = result?.decision;
    if (decision === "allow") return t("approvalAllowed", { tool });
    if (decision === "deny") return t("approvalDenied", { tool });
    // An unanswered request the CLI no longer waits on (it stopped) is expired too.
    if (decision === "expired" || item.status !== "running") return t("approvalExpired", { tool });
    return t("approvalPending", { tool });
  }
  if (item.name === CODE_WORKFLOW_TOOL) {
    const name = text(args.name) || item.name;
    const phase = phaseOf(item);
    if (phase === "running") return t("toolWorkflowRunning", { name });
    return phase === "failed" ? t("toolWorkflowFailed", { name }) : t("toolWorkflowDone", { name });
  }
  const tool = codeToolOf(item);
  return toolLabel(tool ?? { kind: "other" }, item.name, phaseOf(item), t);
}

/** What a compaction reported: how it started and the context's size before and after. */
export interface CodeCompactionFacts {
  trigger: "auto" | "manual" | null;
  tokensBefore: number | null;
  tokensAfter: number | null;
}

/** The facts of a compaction call, or null for any other call. */
export function codeCompactionFacts(item: ToolCallItem): CodeCompactionFacts | null {
  if (!isCodeCompactionCall(item)) return null;
  const result = record(item.result);
  const args = parseArguments(item);
  const trigger = result?.trigger ?? args.trigger;
  const tokens = (value: unknown) => (typeof value === "number" && value >= 0 ? value : null);
  return {
    trigger: trigger === "auto" || trigger === "manual" ? trigger : null,
    tokensBefore: tokens(result?.tokensBefore),
    tokensAfter: tokens(result?.tokensAfter),
  };
}

/** How a group heading counts a code agent call ("2 lookups, 1 update"). */
export function codeToolCallFamily(item: ToolCallItem): ToolCallFamily | null {
  if (item.name === "ask_user") return null;
  switch (codeToolOf(item)?.kind) {
    case "edit":
      return "update";
    case "read":
      return "lookup";
    case "search":
    case "web":
      return "search";
    default:
      return "other";
  }
}
