"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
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
import { toolCallIcon } from "@/components/assistant/tool-call-display";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { IconButton } from "@/components/ui/icon-button";
import { MetaList } from "@/components/ui/meta-list";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { cn } from "@/lib/utils";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { CodeImageStrip } from "./code-image-strip";
import { CodeSubagent } from "./code-subagent";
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

/** Text a terminal shows, folded past a height. It never scrolls by itself: the wheel stays the conversation's. */
function TerminalText({ children }: { children: string }) {
  const tc = useTranslations("Common");
  const ref = useRef<HTMLPreElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || open || typeof ResizeObserver === "undefined") return;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children, open]);
  return (
    <>
      <pre ref={ref} className={cn(
        "mt-1 font-mono whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]",
        !open && "max-h-60 overflow-clip",
        !open && cut && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-3rem),transparent)]",
      )}>
        {children}
      </pre>
      {cut && !open ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}
          className="mt-1 -ml-2 h-7 px-2 text-xs text-muted-foreground hover:text-foreground">
          {tc("showMore")}
        </Button>
      ) : null}
    </>
  );
}

/** The name of a part of a command's details, and the button that copies the part. */
function CommandPartHeader({ title, copyLabel, text }: { title: string; copyLabel: string; text: string }) {
  const tc = useTranslations("Common");
  const { copied, copy } = useCopyFeedback();
  const onCopy = async () => {
    if (await copy(text)) toast(tc("copied"));
    else toast.error(tc("copyFailed"));
  };
  return (
    <div className="flex h-6 items-center justify-between">
      <h4 className="font-medium text-muted-foreground">{title}</h4>
      {text ? (
        <AppTooltip label={copyLabel}>
          <IconButton type="button" variant="ghost" size="sm" onClick={onCopy} aria-label={copyLabel}
            className="-mr-1.5 size-6 shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground">
            <CopyStateIcon copied={copied} className="size-3.5" />
          </IconButton>
        </AppTooltip>
      ) : null}
    </div>
  );
}

/** The whole command, then what it printed, each under its name. */
function CommandDetails({ command, result }: { command: string; result: unknown }) {
  const t = useTranslations("CodeAgent");
  const record = typeof result === "object" && result !== null ? (result as Record<string, unknown>) : null;
  const output = typeof record?.output === "string" ? record.output.replace(/\s+$/, "") : "";
  return (
    <div className="content-selectable overflow-hidden rounded-xl bg-control text-xs leading-relaxed">
      <section className="px-4 py-3">
        <CommandPartHeader title={t("commandLabel")} copyLabel={t("commandCopy")} text={command} />
        <TerminalText>{command}</TerminalText>
      </section>
      <section className="border-t border-border px-4 py-3">
        <CommandPartHeader title={t("commandOutputLabel")} copyLabel={t("commandOutputCopy")} text={output} />
        {output ? <TerminalText>{output}</TerminalText>
          : <p className="mt-1 text-muted-foreground">{t("commandNoOutput")}</p>}
        {record?.truncated === true ? (
          <p className="mt-2 text-muted-foreground">{t("commandOutputCut")}</p>
        ) : null}
      </section>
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
 * calls get their label, icon and orb, a call to minddy reads as Numo's own
 * and names its record, a command unfolds with its output, a call that
 * read images shows them at the end of its line, a compaction unfolds how it
 * started and the context's size, and a call that started a sub-agent draws
 * the sub-agent with its own work.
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
      const view = thread.subagents.get(item.id);
      return view ? <CodeSubagent item={item} view={view} /> : null;
    },
  }), [t, tNumo, tStatus, tField, locale, thread]);
}
