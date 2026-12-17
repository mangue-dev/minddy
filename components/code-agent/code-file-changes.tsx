"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown01Icon, ArrowRight01Icon, ArrowUp01Icon, DiffIcon } from "@hugeicons/core-free-icons";
import { CodeFileDiff } from "@/components/code-agent/code-file-diff";
import { AppIcon } from "@/components/icon";
import { DiffCounters, FilePathLabel } from "@/components/pull-requests/pr-file-marks";
import type { CodeFileChange } from "@/lib/code-agent/to-assistant-messages";
import { cn } from "@/lib/utils";

/** Files listed before "View more". */
const INITIAL_VISIBLE_FILES = 5;

type ChangeKind = "created" | "deleted" | "edited";

const SUMMARY_KEYS = { created: "filesCreated", deleted: "filesDeleted", edited: "filesEdited" } as const;
const SINGLE_FILE_KEYS = { created: "fileCreated", deleted: "fileDeleted", edited: "fileEdited" } as const;

function changeKind(changes: readonly CodeFileChange[]): ChangeKind {
  if (changes.every((change) => change.change === "added")) return "created";
  if (changes.every((change) => change.change === "deleted")) return "deleted";
  return "edited";
}

function fileName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** The lines of a change when the CLI reported them: an unknown count stays out rather than reading as zero. */
function Counters({ change, className }: { change: { additions?: number; deletions?: number }; className?: string }) {
  if (change.additions === undefined && change.deletions === undefined) return null;
  return <DiffCounters additions={change.additions ?? 0} deletions={change.deletions ?? 0} hideEmpty className={className} />;
}

/** A file git read the turn of: its row unfolds its diff (MIN-1205). */
function hasDiff(change: CodeFileChange): boolean {
  return (change.patches?.length ?? 0) > 0 || change.omitted !== undefined;
}

const ROW = "flex w-full min-w-0 items-center gap-2 bg-background px-3 py-2.5";
const TOGGLE = "text-left outline-hidden transition-colors hover:bg-muted focus-visible:bg-muted";

/** One file's row: a toggle over its diff when git read it, else a plain line. */
function FileRow({ change }: { change: CodeFileChange }) {
  const [open, setOpen] = useState(false);
  if (!hasDiff(change)) {
    return (
      <li className={ROW}>
        <FilePathLabel path={change.path} className="text-sm" />
        <Counters change={change} className="text-sm" />
      </li>
    );
  }
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={cn(ROW, TOGGLE)}>
        <AppIcon icon={open ? ArrowDown01Icon : ArrowRight01Icon} className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <FilePathLabel path={change.path} className="text-sm" />
        <Counters change={change} className="text-sm" />
      </button>
      {open ? (
        <div className="border-t border-border">
          <CodeFileDiff patches={change.patches ?? []} omitted={change.omitted} />
        </div>
      ) : null}
    </li>
  );
}

/**
 * The files an exchange changed (MIN-1132), as the card minddy's first agent
 * ended a turn with: what happened and the lines in all, then the files with
 * their own lines, five at first. A file git read the turn of unfolds its
 * diff from its row; a single file from the card's header.
 */
export function CodeFileChanges({ changes }: { changes: readonly CodeFileChange[] }) {
  const t = useTranslations("CodeAgent");
  const [expanded, setExpanded] = useState(false);
  const [singleOpen, setSingleOpen] = useState(false);
  if (changes.length === 0) return null;

  const kind = changeKind(changes);
  const counted = changes.some((change) => change.additions !== undefined || change.deletions !== undefined);
  const totals = counted ? {
    additions: changes.reduce((sum, change) => sum + (change.additions ?? 0), 0),
    deletions: changes.reduce((sum, change) => sum + (change.deletions ?? 0), 0),
  } : {};
  const summary = changes.length === 1
    ? t(SINGLE_FILE_KEYS[kind], { file: fileName(changes[0].path) })
    : t(SUMMARY_KEYS[kind], { count: changes.length });
  const visible = changes.length === 1 ? [] : expanded ? changes : changes.slice(0, INITIAL_VISIBLE_FILES);
  const hidden = changes.length - INITIAL_VISIBLE_FILES;
  const single = changes.length === 1 && hasDiff(changes[0]) ? changes[0] : null;

  const headerContent = (
    <>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/50">
        <AppIcon icon={DiffIcon} className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{summary}</p>
        <Counters change={totals} className="mt-0.5 text-sm" />
      </div>
    </>
  );
  const headerClass = cn("flex w-full min-w-0 items-center gap-3 px-3 py-2.5",
    (visible.length > 0 || (single && singleOpen)) && "border-b border-border");

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      {single ? (
        <button type="button" aria-expanded={singleOpen} onClick={() => setSingleOpen((value) => !value)}
          className={cn(headerClass, TOGGLE)}>
          {headerContent}
          <AppIcon icon={singleOpen ? ArrowUp01Icon : ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      ) : (
        <div className={headerClass}>{headerContent}</div>
      )}
      {single && singleOpen ? <CodeFileDiff patches={single.patches ?? []} omitted={single.omitted} /> : null}

      {visible.length > 0 ? (
        <ul>
          {visible.map((change) => <FileRow key={change.path} change={change} />)}
        </ul>
      ) : null}

      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between border-t border-border px-3 py-2.5 text-left text-sm font-medium text-foreground outline-hidden transition-colors hover:bg-muted focus-visible:bg-muted"
        >
          <span>{t(expanded ? "filesHide" : "filesShowMore", { count: hidden })}</span>
          <AppIcon icon={expanded ? ArrowUp01Icon : ArrowDown01Icon} className="size-4 shrink-0" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
