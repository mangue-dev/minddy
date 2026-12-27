"use client";

import { useLastingFlag } from "@/lib/use-lasting-flag";
import { useMobileLayout } from "@/lib/use-mobile-layout";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Delete02Icon, MoreHorizontalIcon, CheckIcon, AlertCircleIcon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/core";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/kbd";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { TextLinesSkeleton } from "@/components/loading-skeletons";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { removeSettledTasks } from "@/lib/scratchpad";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BuildButton } from "@/components/agent/build-button";
import { useScratchpadBuild, type ScratchpadNote } from "@/components/agent/use-scratchpad-build";
import { IssueContextMenu } from "@/components/issue-context-menu";
import { resolvePromptCopyAutoStart } from "@/lib/prompt-copy-auto-start";
import { useAuth } from "@/lib/auth-context";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { useScratchpad } from "@/lib/scratchpad-context";
import { useScratchpadDoc } from "@/lib/use-scratchpad-query";
import { useRichDocument } from "@/lib/use-rich-document";
import { ScratchpadEditor } from "@/components/scratchpad/scratchpad-editor";
import { keepOverlayOpenForPopper } from "@/lib/overlay-dismiss";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Notes — the personal scratchpad, a minimal modal at the create-project
 * dialog's size (actions top-right, content in the centered column). One
 * always-editable WYSIWYG surface (edit == preview): '##' section titles +
 * checkbox tasks, autosaved. Copy the whole note, or any single section, as a
 * ready-to-paste agent prompt.
 */
export function ScratchpadModal() {
  const mobile = useMobileLayout() === true;
  const { isOpen, setOpen } = useScratchpad();
  const t = useTranslations("Scratchpad");

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={mobile}
        // The “/” and “@” menus are portaled to <body> so the window, not the note's
        // scroll box, bounds it — which makes Radix read a click in it as a
        // click outside the dialog. Keep the notebook open for those.
        onInteractOutside={keepOverlayOpenForPopper}
        className="scratchpad-shell-dialog flex -translate-x-0 -translate-y-0 h-[var(--spacing-dialog-h)] max-w-[calc(100%-2rem)] flex-col overflow-hidden p-0 rounded-(--app-pane-radius) sm:max-h-[var(--spacing-dialog-h)] sm:max-w-[var(--spacing-dialog-w)]"
      >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">
          {t("srDescription")}
        </DialogDescription>
        <ScratchpadBody />
      </DialogContent>
    </Dialog>
  );
}

/**
 * "Saved 5 minutes ago" — the tooltip behind the save tick. Once opened, Radix
 * keeps the tooltip content mounted, so reading the clock at mount would freeze
 * the label at "just now" for as long as the notebook stays open; a slow tick
 * keeps it honest between hovers.
 */
function SavedAgo({ updatedAt }: { updatedAt: string | null }) {
  const t = useTranslations("Scratchpad");
  const format = useFormatter();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const at = updatedAt ? new Date(updatedAt).getTime() : NaN;
  // Under a minute the relative formatter counts seconds out loud ("saved 4
  // seconds ago"), which is noisier than the text we just removed.
  if (!Number.isFinite(at) || now - at < 60_000) return <>{t("savedJustNow")}</>;
  return <>{t("savedAgo", { time: format.relativeTime(at, now) })}</>;
}

function ScratchpadBody() {
  const t = useTranslations("Scratchpad");
  const tCommon = useTranslations("Common");
  const { isOpen, setOpen, focusTaskIndex, clearFocusTask } = useScratchpad();
  const { user } = useAuth();
  // The notebook spans projects, so its mention picker uses the same global
  // source as Numo's global composer and only loads when "@" is typed.
  const { mentionables, links, scan, onMentionQuery } = useNumoMentionables(null);
  // Every page of every project is offered (MIN-899); the notebook itself is
  // not, since a note citing the notebook it sits in points nowhere new.
  const mentionOptions = useMemo(
    () => mentionables.filter((option) => option.type !== "scratchpad"),
    [mentionables],
  );

  const markdownRef = useRef<(() => string) | null>(null);
  const applyRef = useRef<
    ((content: string, opts?: { emitUpdate?: boolean }) => void) | null
  >(null);
  const removeSettledRef = useRef<(() => number) | null>(null);
  const startAllRef = useRef<(() => number) | null>(null);

  const { content, updatedAt, isLoading, isSaving, saveRetrying, saveRefused, save } = useScratchpadDoc({
    open: isOpen,
    liveRef: markdownRef,
    applyRef,
  });
  // The note's editor document (MIN-728); `undefined` while it loads.
  const { document: noteDocument, remember: rememberNoteDocument } =
    useRichDocument("notebook", "me", { enabled: isOpen });
  // The document being saved is the next opening's: no read needed then.
  const saveNote = useCallback(
    (content: string, document: JSONContent | null) => {
      save(content, document);
      rememberNoteDocument(document);
    },
    [save, rememberNoteDocument]
  );

  // Soft fade at the scroll edges (same pattern as the Kanban columns and the
  // agent feed) so it's clear the notes continue past the top/bottom.
  const { ref: fadeRef, scrollProps } = useScrollFade<HTMLDivElement>();

  // Counted on the live notebook first, so the confirmation says how many
  // tasks go (MIN-743); nothing to remove needs no dialog.
  const [settledToRemove, setSettledToRemove] = useState(0);
  const requestRemoveSettled = () => {
    const count = removeSettledTasks(liveMarkdown()).removed;
    if (count > 0) setSettledToRemove(count);
    else toast(t("noSettled"));
  };
  const removeSettled = () => {
    const removed = removeSettledRef.current?.() ?? 0;
    if (removed > 0) toast.success(t("removedSettled"));
    else toast(t("noSettled"));
  };

  // Handing work to an agent starts it when the account option is on (MIN-20)
  // — on the line (cf. task-item-view.tsx), the section, and here the entire
  // notebook: everything that remained to be done moves to "in progress".
  const startOnCopy = resolvePromptCopyAutoStart(user?.user_metadata);
  const liveMarkdown = () => (markdownRef.current?.() ?? content).trim();
  const close = useCallback(() => setOpen(false), [setOpen]);

  // The whole notebook, at minddy's code agent, in a connected app or copied.
  const build = useScratchpadBuild({
    read: () => {
      if (!liveMarkdown()) return null;
      const moved = startOnCopy ? startAllRef.current?.() ?? 0 : 0;
      // Read again after the move: the prompt carries the new markers.
      return { markdown: liveMarkdown(), moved };
    },
    close,
  });

  // One section, from the button by its title: the button opens the same
  // destinations as a menu at its place. The editor hands over how to read
  // the section; it runs only once a destination is picked.
  const sectionReadRef = useRef<(() => ScratchpadNote | null) | null>(null);
  const [sectionMenuAt, setSectionMenuAt] = useState<{ x: number; y: number } | null>(null);
  const sectionBuild = useScratchpadBuild({
    read: () => sectionReadRef.current?.() ?? null,
    section: true,
    close,
  });
  const openSectionMenu = (read: () => ScratchpadNote | null, anchor: DOMRect) => {
    sectionReadRef.current = read;
    setSectionMenuAt({ x: anchor.left, y: anchor.bottom });
  };

  const saveFailed = saveRetrying || saveRefused;
  const showSaving = useLastingFlag(isSaving);
  const showSaveState = !isLoading && (showSaving || saveFailed || content.trim() !== "");
  const saveLabel = showSaving
    ? t("saving")
    : saveRetrying
      ? t("saveRetrying")
      : saveRefused
        ? t("saveRefused")
        : t("saved");

  return (
    <>
      {showSaveState && (
        // On a phone the check is read at arm's length, as the page's save
        // state beside its header buttons (components/pages/page-view.tsx).
        <div data-mobile-sheet-save className="absolute top-3.5 left-3.5 z-30 flex size-8 items-center justify-center app-mobile:size-11">
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                role="status"
                aria-label={saveLabel}
                className={cn(
                  "flex transition-colors app-mobile:[&_svg]:size-5",
                  saveFailed
                    ? "text-destructive"
                    : "text-muted-foreground/60 hover:text-muted-foreground"
                )}
              >
                {showSaving ? (
                  <Spinner className="size-3.5" />
                ) : saveFailed ? (
                  <HugeiconsIcon icon={AlertCircleIcon} className="size-3.5" />
                ) : (
                  <HugeiconsIcon icon={CheckIcon} className="size-3.5" />
                )}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {showSaving || saveFailed ? saveLabel : <SavedAgo updatedAt={updatedAt} />}
            </TooltipContent>
          </Tooltip>
        </div>
      )}

      <div data-mobile-sheet-toolbar className="absolute top-3.5 right-3.5 z-30 flex items-center gap-1">
        {!isLoading && <BuildButton actions={build} variant="outline" className="mr-1 rounded-full" />}
        {!isLoading && build.dialog}
        {!isLoading && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("actions")}
                    className="rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("actions")}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={requestRemoveSettled}>
                <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                {t("removeSettled")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              data-mobile-sheet-close-legacy
              aria-label={tCommon("close")}
              onClick={() => setOpen(false)}
              className="rounded-full text-muted-foreground hover:text-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="flex items-center gap-1.5">
            {tCommon("close")}
            <Kbd size="sm">Esc</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* On a phone the save state, the menu and the close button form the
          sheet's title bar: the note starts under it and scrolls there, as a
          page does under its header, instead of sliding behind the buttons. */}
      <div aria-hidden data-mobile-sheet-bar className="hidden h-11 shrink-0 app-mobile:block" />
      <div
        ref={fadeRef}
        {...scrollProps}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-48 pb-12 app-mobile:pt-36"
      >
        {/* On a phone the note takes a page's measure (components/pages/page-column.ts). */}
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col app-mobile:max-w-(--content-width)">
          {isLoading || noteDocument === undefined ? (
            <TextLinesSkeleton lines={5} />
          ) : (
            <ScratchpadEditor
              initialValue={content}
              initialDocument={noteDocument}
              uploadScope={user ? `chat/${user.id}` : null}
              onChange={saveNote}
              onSectionMenu={openSectionMenu}
              startOnCopy={startOnCopy}
              placeholder={t("placeholder")}
              sectionAgentLabel={t("sectionAgent")}
              markdownRef={markdownRef}
              applyExternalRef={applyRef}
              removeSettledRef={removeSettledRef}
              startAllRef={startAllRef}
              focusTaskIndex={focusTaskIndex}
              onFocusTask={clearFocusTask}
              mentions={{
                options: mentionOptions,
                links,
                scan,
                onQuery: () => onMentionQuery(true),
              }}
            />
          )}
        </div>
      </div>
      <IssueContextMenu
        position={sectionMenuAt}
        onClose={() => setSectionMenuAt(null)}
        actions={sectionBuild.menuActions}
        searchable={false}
      />
      <ConfirmDeleteDialog
        open={settledToRemove > 0}
        onOpenChange={(open) => {
          if (!open) setSettledToRemove(0);
        }}
        title={t("removeSettledTitle", { count: settledToRemove })}
        description={t("removeSettledDescription")}
        confirmLabel={t("removeSettledConfirm")}
        cancelLabel={tCommon("cancel")}
        onConfirm={removeSettled}
      />
    </>
  );
}
