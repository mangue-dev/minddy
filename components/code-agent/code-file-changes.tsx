"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { CodeFileDiff } from "@/components/code-agent/code-file-diff";
import { AppIcon } from "@/components/icon";
import { DiffStatBar } from "@/components/pull-requests/diff-stat-bar";
import { DiffCounters, FilePathLabel, FileStatusIcon } from "@/components/pull-requests/pr-file-marks";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import type { CodeFileChange } from "@/lib/code-agent/to-assistant-messages";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";

/** How many files the list shows before "Show more". */
const FIRST_FILES = 5;

type ChangeKind = "created" | "deleted" | "edited";

const SUMMARY_KEYS = { created: "filesCreated", deleted: "filesDeleted", edited: "filesEdited" } as const;

function changeKind(changes: readonly CodeFileChange[]): ChangeKind {
  if (changes.every((change) => change.change === "added")) return "created";
  if (changes.every((change) => change.change === "deleted")) return "deleted";
  return "edited";
}

/** The lines of a change when the CLI reported them: an unknown count stays out rather than reading as zero. */
function Counters({ change }: { change: CodeFileChange }) {
  if (change.additions === undefined && change.deletions === undefined) return null;
  return <DiffCounters additions={change.additions ?? 0} deletions={change.deletions ?? 0} hideEmpty className="text-xs" />;
}

/** A file git read the turn of: its row unfolds its diff (MIN-1205). */
function hasDiff(change: CodeFileChange): boolean {
  return (change.patches?.length ?? 0) > 0 || change.omitted !== undefined;
}

/** A row is a pill inside the block, as a menu's items are. */
const ROW = "flex min-h-9 w-full min-w-0 items-center gap-2 rounded-full px-3 py-2";
const TOGGLE = "text-left outline-hidden transition-colors hover:bg-control-hover focus-visible:bg-control-hover";

/** One file: its kind, its path and its lines; its diff opens in a popover when git read it. */
function FileRow({ change }: { change: CodeFileChange }) {
  const [open, setOpen] = useState(false);
  // The phone's sheet names the file in its title already.
  const mobile = useMobileLayout() === true;
  const content = (
    <>
      <ResourceTypeIcon mime="" name={change.path} fallback="file" className="size-4" />
      <FilePathLabel path={change.path} />
      <Counters change={change} />
    </>
  );
  if (!hasDiff(change)) return <li className={ROW}>{content}</li>;
  return (
    <li>
      <ResponsivePopover open={open} onOpenChange={setOpen}>
        <ResponsivePopoverTrigger asChild>
          <button type="button" className={cn(ROW, TOGGLE, open && "bg-control-hover")}>{content}</button>
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent align="start" sideOffset={6} mobileTitle={change.path}
          className="w-[min(44rem,calc(100vw-2rem))] gap-0 overflow-hidden p-0">
          {/* The pull request's file card: what happened to the file, its path, its lines. */}
          {mobile ? null : (
            <div className="flex min-w-0 items-center gap-2 border-b border-border px-3 py-2.5">
              <FileStatusIcon status={change.change === "deleted" ? "removed" : change.change} />
              <FilePathLabel path={change.path} />
              <Counters change={change} />
              {change.additions !== undefined || change.deletions !== undefined
                ? <DiffStatBar additions={change.additions ?? 0} deletions={change.deletions ?? 0} />
                : null}
            </div>
          )}
          <MobileSheetScrollArea className="max-h-[min(32rem,70vh)] overflow-auto bg-popover">
            <CodeFileDiff path={change.path} patches={change.patches ?? []} omitted={change.omitted} />
          </MobileSheetScrollArea>
        </ResponsivePopoverContent>
      </ResponsivePopover>
    </li>
  );
}

/**
 * The files an exchange changed (MIN-1132): one line that says how many, which
 * folds the list away. Past the first ones, "Show more" brings the others.
 * Each file shows its kind and its lines, and opens
 * its diff in a popover when git read the turn (MIN-1205).
 */
export function CodeFileChanges({ changes }: { changes: readonly CodeFileChange[] }) {
  const t = useTranslations("CodeAgent");
  const tc = useTranslations("Common");
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  if (changes.length === 0) return null;

  return (
    // Filled like the composer and the code blocks, rather than outlined; a
    // tighter corner once open, where the list makes it a panel.
    <div className={cn("overflow-hidden bg-control transition-[border-radius] duration-150", open ? "rounded-2xl" : "rounded-3xl")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={oncePerPress(() => setOpen((value) => !value))}
        className={cn("flex w-full min-w-0 items-center gap-1.5 px-4 py-2.5 text-sm text-muted-foreground", TOGGLE)}
      >
        <AppIcon icon={ArrowRight01Icon} aria-hidden
          className={cn("size-3.5 shrink-0 transition-transform duration-150", open && "rotate-90")} />
        <span className="truncate">{t(SUMMARY_KEYS[changeKind(changes)], { count: changes.length })}</span>
      </button>
      {open ? (
        <ul className="space-y-0.5 px-1.5 pb-1.5">
          {(all ? changes : changes.slice(0, FIRST_FILES)).map((change) => <FileRow key={change.path} change={change} />)}
          {!all && changes.length > FIRST_FILES ? (
            <li>
              <button type="button" onClick={() => setAll(true)} className={cn(ROW, TOGGLE, "text-sm text-muted-foreground")}>
                {tc("showMore")}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
