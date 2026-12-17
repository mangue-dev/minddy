"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, FileEditIcon } from "@hugeicons/core-free-icons";
import { TOOL_ICON_CLASS, TOOL_LINE_CLASS } from "@/components/assistant/tool-call-display";
import { DiffCounters, FilePathLabel, FileStatusIcon } from "@/components/pull-requests/pr-file-marks";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { CodeFileChange } from "@/lib/code-agent/to-assistant-messages";
import type { FileStatus } from "@/lib/pr-file-tree";

const STATUS: Record<CodeFileChange["change"], FileStatus> = {
  added: "added",
  modified: "modified",
  deleted: "removed",
  renamed: "renamed",
};

/**
 * The files a turn changed (MIN-1132), with the marks of a pull request's
 * file list: what happened to each file, its path and its lines. Counts the
 * CLI did not report stay out rather than read as zero.
 */
export function CodeFileChanges({ changes }: { changes: readonly CodeFileChange[] }) {
  const t = useTranslations("CodeAgent");
  const [open, setOpen] = useState(changes.length <= 6);
  if (changes.length === 0) return null;
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={`${TOOL_LINE_CLASS} group w-fit max-w-full text-left text-muted-foreground outline-hidden transition-colors hover:text-foreground`}
      >
        <HugeiconsIcon icon={FileEditIcon} className={TOOL_ICON_CLASS} />
        <span>{t("filesChanged", { count: changes.length })}</span>
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="ml-6 flex flex-col gap-1 pt-1">
          {changes.map((change) => (
            <li key={change.path} className="flex min-w-0 items-center gap-2">
              <FileStatusIcon status={STATUS[change.change]} />
              <FilePathLabel path={change.path} />
              {change.additions !== undefined || change.deletions !== undefined ? (
                <DiffCounters additions={change.additions ?? 0} deletions={change.deletions ?? 0} hideEmpty />
              ) : null}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
