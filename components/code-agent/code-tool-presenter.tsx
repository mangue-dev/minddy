"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  BotIcon, ComputerTerminal01Icon, FileEditIcon, FileSearchIcon, GlobeIcon, Plug01Icon, Search01Icon,
  SecurityCheckIcon, WorkflowSquare01Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { AppIcon } from "@/components/icon";
import type { ToolCallPresenter } from "@/components/assistant/tool-call-presenter";
import {
  codeCompactionFacts, codeToolCallFamily, codeToolCallLabel, codeToolOf, type CodeCompactionFacts,
} from "@/lib/code-agent/tool-labels";
import {
  CODE_APPROVAL_TOOL, CODE_SUBAGENT_TOOL, CODE_WORKFLOW_TOOL, isCodeCompactionCall,
} from "@/lib/code-agent/to-assistant-messages";
import { MetaList } from "@/components/ui/meta-list";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { CodeImageStrip } from "./code-image-strip";
import { CodeSubagent } from "./code-subagent";
import type { CodeThread } from "./code-thread-context";

const KIND_ICONS: Record<string, AppIcon> = {
  command: ComputerTerminal01Icon,
  edit: FileEditIcon,
  read: FileSearchIcon,
  search: Search01Icon,
  web: GlobeIcon,
  mcp: Plug01Icon,
  other: Wrench01Icon,
};

/** The output a command call returned, as the CLI reported it. */
function CommandOutput({ result }: { result: unknown }) {
  const t = useTranslations("CodeAgent");
  const record = typeof result === "object" && result !== null ? (result as Record<string, unknown>) : null;
  const output = typeof record?.output === "string" ? record.output.replace(/\s+$/, "") : "";
  return (
    <div className="flex flex-col gap-1">
      {output ? (
        <pre className="content-selectable max-h-80 overflow-auto rounded-md bg-surface-sunken px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
          {output}
        </pre>
      ) : (
        <span className="text-sm text-muted-foreground">{t("commandNoOutput")}</span>
      )}
      {record?.truncated === true ? <span className="text-xs text-muted-foreground">{t("commandOutputCut")}</span> : null}
    </div>
  );
}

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
 * calls get their label, icon and orb, a command unfolds its output, a call that
 * read images shows them at the end of its line, a compaction unfolds how it
 * started and the context's size, and a call that started a sub-agent draws
 * the sub-agent with its own work.
 */
export function useCodeToolPresenter(thread: CodeThread): ToolCallPresenter {
  const t = useTranslations("CodeAgent");
  return useMemo<ToolCallPresenter>(() => ({
    label: (item) => codeToolCallLabel(item, t, thread.subagents.get(item.id)?.description),
    family: (item) => (thread.subagents.has(item.id) ? "other" : codeToolCallFamily(item)),
    icon: (item: ToolCallItem) => {
      if (thread.subagents.has(item.id) || item.name === CODE_SUBAGENT_TOOL) return BotIcon;
      if (item.name === CODE_APPROVAL_TOOL) return SecurityCheckIcon;
      if (item.name === CODE_WORKFLOW_TOOL) return WorkflowSquare01Icon;
      // Numo's icons for its own lines.
      if (item.name === "ask_user" || isCodeCompactionCall(item)) return null;
      return KIND_ICONS[codeToolOf(item)?.kind ?? "other"] ?? Wrench01Icon;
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
      return item.status === "complete" && codeToolOf(item)?.kind === "command" ? <CommandOutput result={item.result} /> : null;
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
      const view = thread.subagents.get(item.id);
      return view ? <CodeSubagent item={item} view={view} /> : null;
    },
  }), [t, thread]);
}
