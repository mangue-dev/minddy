"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BotIcon, Clock01Icon, ComputerTerminal01Icon, FileEditIcon, FileSearchIcon, Folder01Icon, GitBranchIcon, GlobeIcon, Plug01Icon, Search01Icon,
  SecurityCheckIcon, WorkflowSquare01Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { AppIcon } from "@/components/icon";
import type { ToolCallPresenter } from "@/components/assistant/tool-call-presenter";
import {
  codeCompactionFacts, codeToolCallFamily, codeToolCallLabel, codeToolOf, codeToolWork, type CodeCompactionFacts,
} from "@/lib/code-agent/tool-labels";
import {
  CODE_APPROVAL_TOOL, CODE_SUBAGENT_TOOL, CODE_WORKFLOW_TOOL, isCodeCompactionCall,
} from "@/lib/code-agent/to-assistant-messages";
import { McpToolCallFigure, TOOL_ICON_CLASS, toolCallIcon, toolCallMcpConnectionId } from "@/components/assistant/tool-call-display";
import { McpServiceLogo } from "@/components/mcp-service-logo";
import { MinddyLogo } from "@/components/minddy-logo";
import { MetaList } from "@/components/ui/meta-list";
import { mcpServiceForServerName } from "@/lib/mcp-catalog";
import { cn } from "@/lib/utils";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { CodeBackgroundCommand } from "./code-background-command";
import { CommandDetails } from "./code-command-details";
import { CodeImageStrip } from "./code-image-strip";
import { CodeSubagent } from "./code-subagent";
import { CodeTestRun } from "./code-test-run";
import type { CodeThread } from "./code-thread-context";
import { minddyCallLabel } from "./minddy-call-label";
import { minddyToolCall, readsMinddy } from "./minddy-tool-call";

const KIND_ICONS: Record<string, AppIcon> = {
  command: ComputerTerminal01Icon,
  edit: FileEditIcon,
  read: FileSearchIcon,
  search: Search01Icon,
  web: GlobeIcon,
  mcp: Plug01Icon,
  other: Wrench01Icon,
  list: Folder01Icon,
  folder: Folder01Icon,
  wait: Clock01Icon,
  git: GitBranchIcon,
};

/** How a compaction started and how much context it left, when the CLI said so (MIN-1205). */
function CompactionDetails({ facts }: { facts: CodeCompactionFacts }) {
  const t = useTranslations("CodeAgent");
  const parts: string[] = [];
  if (facts.trigger) parts.push(facts.trigger === "auto" ? t("compactionAuto") : t("compactionManual"));
  if (facts.tokensBefore !== null && facts.tokensAfter !== null) {
    parts.push(t("compactionTokens", { before: facts.tokensBefore, after: facts.tokensAfter }));
  }
  return <MetaList items={parts} className="text-sm text-muted-foreground" />;
}

/** A finished compaction's facts, when it has any to unfold. */
function compactionDetailsOf(item: ToolCallItem): CodeCompactionFacts | null {
  if (item.status !== "complete") return null;
  const facts = codeCompactionFacts(item);
  if (!facts) return null;
  const sized = facts.tokensBefore !== null && facts.tokensAfter !== null;
  return facts.trigger || sized ? facts : null;
}

/**
 * The presenter Numo's tool lines use inside a code agent thread: the CLI's
 * calls get their label, icon and orb, a call to minddy reads as Numo's own
 * and names its record, a command unfolds with its output, a call that
 * read images shows them at the end of its line, a compaction unfolds how it
 * started and the context's size, and a call that started a sub-agent, a
 * background command or tests draws its row.
 */
export function useCodeToolPresenter(thread: CodeThread): ToolCallPresenter {
  const t = useTranslations("CodeAgent");
  const tNumo = useTranslations("ToolCall");
  const tStatus = useTranslations("Status");
  const tField = useTranslations("Field");
  const locale = useLocale();
  return useMemo<ToolCallPresenter>(() => ({
    label: (item) => {
      const minddy = minddyToolCall(item, codeToolOf(item));
      const label = minddy && minddyCallLabel(minddy, thread.minddyNames, locale, { t: tNumo, tStatus, tField });
      if (label) return label;
      if (minddy && readsMinddy(minddy) && item.success !== false) {
        return t(item.status === "running" ? "toolMinddyReadRunning" : "toolMinddyReadDone");
      }
      return codeToolCallLabel(item, t, thread.subagents.get(item.id)?.description);
    },
    family: (item) => {
      if (thread.subagents.has(item.id)) return "other";
      const minddy = minddyToolCall(item, codeToolOf(item));
      // What a connected service's tool did is unknown, as in Numo's lines.
      if (minddy?.name === "call_mcp_tool") return "other";
      if (minddy) return readsMinddy(minddy) ? "lookup" : "update";
      return codeToolCallFamily(item);
    },
    icon: (item: ToolCallItem) => {
      if (thread.subagents.has(item.id) || item.name === CODE_SUBAGENT_TOOL) return BotIcon;
      if (item.name === CODE_APPROVAL_TOOL) return SecurityCheckIcon;
      if (item.name === CODE_WORKFLOW_TOOL) return WorkflowSquare01Icon;
      // Numo's icons for its own lines.
      if (item.name === "ask_user" || isCodeCompactionCall(item)) return null;
      const minddy = minddyToolCall(item, codeToolOf(item));
      if (minddy) return toolCallIcon(minddy.name);
      return KIND_ICONS[codeToolWork(item) ?? "other"] ?? Wrench01Icon;
    },
    // An MCP call shows where it went, as Numo's do: minddy, or a service of the catalog.
    figure: (item) => {
      const tool = codeToolOf(item);
      if (tool?.kind !== "mcp" || thread.subagents.has(item.id)) return null;
      const minddy = minddyToolCall(item, tool);
      // Through minddy to a service the person connected there: that service is where it went.
      const connectionId = minddy && toolCallMcpConnectionId(minddy);
      if (connectionId) return <McpToolCallFigure connectionId={connectionId} />;
      if (minddy) return <MinddyLogo className={cn(TOOL_ICON_CLASS, "h-4")} />;
      const service = mcpServiceForServerName(tool.server);
      return service ? <McpServiceLogo service={service} className={TOOL_ICON_CLASS} /> : null;
    },
    orb: (item) => {
      // A permission waits for the person: nothing runs until the answer.
      if (item.name === CODE_APPROVAL_TOOL) return null;
      return thread.subagents.has(item.id) || item.name === CODE_SUBAGENT_TOOL || item.name === CODE_WORKFLOW_TOOL
        ? "background" : undefined;
    },
    details: (item) => {
      const compaction = compactionDetailsOf(item);
      if (compaction) return <CompactionDetails facts={compaction} />;
      const tool = codeToolOf(item);
      return item.status === "complete" && tool?.kind === "command"
        ? <CommandDetails command={tool.command} result={item.result} /> : null;
    },
    trailing: (item) => {
      const read = thread.images.get(item.id);
      return read ? <CodeImageStrip images={read.images} more={read.more} /> : null;
    },
    // A folded step shows every image its calls read, in order, and the reader moves through them all.
    groupTrailing: (items) => {
      const reads = items.flatMap((item) => thread.images.get(item.id) ?? []);
      if (reads.length === 0) return null;
      return <CodeImageStrip images={reads.flatMap((read) => read.images)}
        more={reads.reduce((sum, read) => sum + read.more, 0)} />;
    },
    render: (item) => {
      const command = thread.commands.get(item.id);
      if (command) return <CodeBackgroundCommand callId={item.id} view={command} />;
      const view = thread.subagents.get(item.id);
      if (view) return <CodeSubagent item={item} view={view} />;
      const run = thread.tests.get(item.id);
      return run ? <CodeTestRun item={item} run={run} /> : null;
    },
  }), [t, tNumo, tStatus, tField, locale, thread]);
}
