"use client";

import { useNumoAvailable } from "@/lib/use-ai-availability";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Edit04Icon, GitMergeIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { NumoIcon } from "@/components/numo-icon";
import { TAB_LIST_DENSE, TAB_TRIGGER_DENSE } from "@/components/tab-bar";
import { shouldSubmitCustomMergeMessage, type MergeCommitMessageDraft } from "@/lib/pr-merge-message";
import { REPO_PROVIDERS, type RepoProviderId } from "@/lib/repo-providers";
import { cn } from "@/lib/utils";

/** A tab of the merge confirmation: on a phone it may shrink, and takes the
    room its label needs rather than half the sheet. */
const MERGE_TAB_TRIGGER = "min-w-0 gap-1.5 app-mobile:flex-auto app-mobile:shrink app-mobile:py-1.5 app-mobile:whitespace-normal";

/** The commit the manual merge sends, or null to keep the forge's own. */
export type MergeCommitChoice = { commitTitle: string; commitMessage: string } | null;

/**
 * The merge confirmation of a pull request, shared by the Code review page and
 * the board card's menu (which opens it in place). Two choices, like "request
 * changes" for Numo (MIN-548): the generated route leads, and writing the
 * commit stays at hand. The dialog owns its tab and the edited commit; the
 * caller owns the read, the merge itself and its wait.
 */
export function PrMergeDialog({
  open,
  onOpenChange,
  onCancel,
  provider,
  defaultDraft,
  ready = true,
  merging,
  numoMerging,
  numoAvailable,
  onNumoMerge,
  onMerge,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The footer's Cancel. Defaults to closing the dialog. */
  onCancel?: () => void;
  provider: RepoProviderId;
  /** The commit the forge would write; followed until the user edits it. */
  defaultDraft: MergeCommitMessageDraft | null;
  /** False while a fresh read of the pull request is still landing. */
  ready?: boolean;
  merging: boolean;
  numoMerging: boolean;
  /** Numo merges only a pull request linked to a project. */
  numoAvailable: boolean;
  onNumoMerge: () => void;
  onMerge: (commit: MergeCommitChoice) => void;
}) {
  const t = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  // Without AI (MIN-851) the dialog is the manual merge alone, with no tabs.
  const withNumo = useNumoAvailable();
  const firstTab = withNumo ? "numo" : "manual";
  const [tab, setTab] = useState<"numo" | "manual">(firstTab);
  const [draft, setDraft] = useState<MergeCommitMessageDraft | null>(null);
  const [edited, setEdited] = useState(false);

  // Each opening starts on Numo with the forge's commit. Resetting on close
  // too means the next opening never shows the last edit for a frame.
  useEffect(() => {
    setTab(firstTab);
    setDraft(null);
    setEdited(false);
  }, [open, firstTab]);

  const shown = edited ? draft : defaultDraft;
  const edit = (patch: Partial<MergeCommitMessageDraft>) => {
    if (!shown) return;
    setDraft({ ...shown, ...patch });
    setEdited(true);
  };

  const merge = () => {
    const custom = shown && shouldSubmitCustomMergeMessage(provider, edited) ? shown : null;
    onMerge(custom
      ? { commitTitle: custom.title.trim(), commitMessage: custom.message.trim() }
      : null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader icon={GitMergeIcon}>
          <DialogTitle>{t("confirmMergeTitle")}</DialogTitle>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(value) => setTab(value as "numo" | "manual")}>
          {/* On a phone the two labels and their icons are wider than the
              sheet: the tabs share its width by their text, without the
              icons, and a label that still does not fit is cut short. */}
          {withNumo ? (
          <TabsList variant="line" className={cn(TAB_LIST_DENSE, "min-w-0 app-mobile:h-auto app-mobile:min-h-11")}>
            <TabsTrigger value="numo" className={cn(TAB_TRIGGER_DENSE, MERGE_TAB_TRIGGER)}>
              <NumoIcon animated={false} className="app-mobile:hidden" />
              <span className="min-w-0 text-balance">{t("mergeTabNumo")}</span>
            </TabsTrigger>
            <TabsTrigger value="manual" className={cn(TAB_TRIGGER_DENSE, MERGE_TAB_TRIGGER)}>
              <HugeiconsIcon icon={Edit04Icon} className="app-mobile:hidden" />
              <span className="min-w-0 text-balance">{t("mergeTabManual")}</span>
            </TabsTrigger>
          </TabsList>
          ) : null}
          <TabsContent value="numo" className="mt-4 flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t("mergeAutoHint")}</p>
            <Button
              data-testid="pr-merge-with-numo"
              disabled={!ready || merging || numoMerging || !numoAvailable}
              onClick={onNumoMerge}
            >
              {numoMerging || !ready ? <Spinner /> : <NumoIcon animated={false} />}
              {t("mergeGenerateThenMerge")}
            </Button>
          </TabsContent>
          <TabsContent value="manual" className={cn("flex flex-col gap-3", withNumo && "mt-4")}>
            <p className="text-sm text-muted-foreground">{t("confirmMergeDescription")}</p>
            {shown ? (
              <div className="grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">
                  {t("mergeCommitTitle")}
                  <input
                    data-testid="pr-merge-commit-title"
                    value={shown.title}
                    maxLength={256}
                    onChange={(event) => edit({ title: event.target.value })}
                    className="h-9 w-full rounded-md bg-control px-3 text-sm font-normal outline-none focus-visible:bg-control-hover"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  {t("mergeCommitMessage")}
                  <Textarea
                    data-testid="pr-merge-commit-message"
                    value={shown.message}
                    rows={5}
                    maxLength={65_536}
                    onChange={(event) => edit({ message: event.target.value })}
                    className="max-h-44 min-h-28 resize-y overflow-y-auto font-mono text-xs font-normal"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  {t("mergeCommitDefaultsHint", { provider: REPO_PROVIDERS[provider].displayName })}
                </p>
              </div>
            ) : null}
            <DialogFooter className="mt-3">
              <Button variant="outline" disabled={merging} onClick={onCancel ?? (() => onOpenChange(false))}>
                {tCommon("cancel")}
              </Button>
              <Button
                disabled={!ready || merging || !shown || !shown.title.trim()}
                onClick={merge}
              >
                {merging ? <Spinner /> : null}
                {t("merge")}
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
