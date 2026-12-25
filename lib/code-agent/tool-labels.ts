import type { useTranslations } from "next-intl";

import type { ToolCallFamily, ToolCallItem } from "@/lib/tool-call-view";
import { commandIntent, type CommandIntent } from "./command-intent";
import { codeToolSchema, type CodeTool } from "./events";
import {
  CODE_APPROVAL_TOOL, CODE_SUBAGENT_TOOL, CODE_WORKFLOW_TOOL, isCodeCompactionCall,
} from "./to-assistant-messages";

/**
 * The line each CLI tool gets in the code chat (MIN-1132). A call's
 * arguments are the event's `tool` description (`lib/code-agent/events.ts`),
 * so a label never depends on the CLI's own tool names: `Bash`,
 * `exec_command` and OpenCode's `bash` all read "Ran npm test", and a command
 * that only searches, reads or edits says so (`./command-intent.ts`). The thread's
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

/** The tool a command stands for: `rg foo` is a search, like the CLI's own search tool. */
function toolOfIntent(intent: CommandIntent): CodeTool | null {
  switch (intent.kind) {
    case "search": return { kind: "search", query: commandLine(intent.query) };
    case "read": case "edit": return { kind: intent.kind, path: commandLine(intent.path) };
    default: return null;
  }
}

/** The line of a command with a purpose of its own that no CLI tool has. */
function intentLabel(intent: CommandIntent, running: boolean, t: CodeTranslate): string | null {
  switch (intent.kind) {
    case "list":
      if (!intent.path) return t(running ? "toolListHereRunning" : "toolListHereDone");
      return running ? t("toolListRunning", { path: intent.path }) : t("toolListDone", { path: intent.path });
    case "folder":
      return running ? t("toolFolderRunning", { path: intent.path }) : t("toolFolderDone", { path: intent.path });
    case "wait":
      return running ? t("toolWaitRunning", { seconds: intent.seconds }) : t("toolWaitDone", { seconds: intent.seconds });
    case "git":
      if (intent.subject === "status") return t(running ? "toolGitStatusRunning" : "toolGitStatusDone");
      if (intent.subject === "changes") return t(running ? "toolGitChangesRunning" : "toolGitChangesDone");
      return t(running ? "toolGitHistoryRunning" : "toolGitHistoryDone");
    default:
      return null;
  }
}

/** The kind of work a call did, for its icon and its count: a command that searches is a search. */
export function codeToolWork(item: Pick<ToolCallItem, "arguments">): CodeTool["kind"] | CommandIntent["kind"] | null {
  const tool = codeToolOf(item);
  if (tool?.kind !== "command") return tool?.kind ?? null;
  return commandIntent(tool.command)?.kind ?? "command";
}

function toolLabel(tool: CodeTool, name: string, phase: Phase, t: CodeTranslate): string {
  switch (tool.kind) {
    case "command": {
      const intent = commandIntent(tool.command);
      const known = intent && toolOfIntent(intent);
      if (known) return toolLabel(known, name, phase, t);
      // A failure quotes the command: what went wrong is in how it was written.
      const label = intent && phase !== "failed" ? intentLabel(intent, phase === "running", t) : null;
      if (label) return label;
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
  // `grep` fails when nothing matches: that is an answer, not an error.
  if (tool?.kind === "command" && phaseOf(item) === "failed" && !text(result?.output)) {
    const intent = commandIntent(tool.command);
    if (intent?.kind === "search") return t("toolSearchNone", { query: commandLine(intent.query) });
  }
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
  switch (codeToolWork(item)) {
    case "edit":
      return "update";
    case "read":
    case "list":
    case "git":
      return "lookup";
    case "search":
    case "web":
      return "search";
    default:
      return "other";
  }
}
