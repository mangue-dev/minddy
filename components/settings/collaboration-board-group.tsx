"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  BoardAccentRow,
  useFeedbackBoardSettings,
} from "@/components/feedback/feedback-settings-shared";
import { ShareLinkButton } from "@/components/pages/share-choices";
import { ReachabilityNote } from "@/components/reachability-note";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { projectPath } from "@/lib/app-urls";
import { fetchProjectShares, projectSharesKey } from "@/lib/project-shares";
import { FEEDBACK_TAB_KEY, sortByTabOrder } from "@/lib/feedback/board-state";
import { BoardTabOrder, type BoardTabChip } from "@/components/settings/board-tab-order";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { useCanShareLinks } from "@/lib/use-public-reachability";

/**
 * The collaboration board of a project (MIN-37, MIN-1060): one public address
 * that gathers, as tabs, what the project places on it. This card turns the
 * board on, gives its address, says whether it carries "Feedback" (set in
 * the Feedback settings, which it links to) and sets its accent. Which links sit on it is decided link by link, in the list
 * below this card and in each link's own dialog. How feedback visitors are
 * identified belongs to the Feedback settings.
 *
 * A local instance has no visitors: the card shows there only while the board
 * is on, to turn it off (MIN-1297).
 */
export function CollaborationBoardGroup({
  projectId,
  isOwner,
}: {
  projectId: string;
  isOwner: boolean;
}) {
  const t = useTranslations("Settings");
  const tPages = useTranslations("Pages");
  const queryClient = useQueryClient();
  const canShare = useCanShareLinks();
  const { board, isPending, busy, patchBoard, patchBoardDebounced } =
    useFeedbackBoardSettings(projectId);

  // The same read as the list of links below this card.
  const { data: links } = useQuery({
    queryKey: projectSharesKey(projectId),
    queryFn: () => fetchProjectShares(projectId),
    staleTime: 30_000,
  });

  if (!canShare && !board?.enabled) return null;
  if (isPending) return <Skeleton className="h-16 w-full rounded-xl" />;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const publicUrl = board ? `${origin}/f/${board.token}` : null;
  const boardOn = board?.enabled ?? false;

  // The board's tabs as visitors get them: "Feedback", views, then pages and
  // databases, each by creation, then the owner's order.
  const onBoard = (links?.shares ?? [])
    .filter((share) => share.on_board && !share.disabled)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const tabs = sortByTabOrder<BoardTabChip>(
    [
      ...(board?.show_feedback ? [{ key: FEEDBACK_TAB_KEY, kind: "feedback" as const, label: t("feedbackTab") }] : []),
      ...[...onBoard.filter((share) => share.kind === "view"), ...onBoard.filter((share) => share.kind !== "view")]
        .map((share) => ({ key: share.id, kind: share.kind, icon: share.icon, label: share.title.trim() || tPages("untitled"), protected: share.level === "password" })),
    ],
    (tab) => tab.key,
    board?.tab_order,
  );

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.projectFeedbackBoard}
      title={t("boardTitle")}
      help={t("boardHelp")}
    >
      {/* The switch sits on a row that says what it does, not in the title. */}
      <SettingsRow
        label={t("boardEnable")}
        hint={t("boardEnableHint")}
        control={
          <Switch
            checked={boardOn}
            disabled={!isOwner || busy}
            onCheckedChange={async (enabled) => {
              // A board turned on from here gathers links; "Feedback" joins it
              // when its owner says so. An existing board keeps its choice.
              await patchBoard(board ? { enabled } : { enabled, show_feedback: false });
              // The links list and the share dialogs show their board switch
              // only while the board is on.
              void queryClient.invalidateQueries({ queryKey: projectSharesKey(projectId) });
            }}
            aria-label={t("boardEnable")}
          />
        }
      />
      {boardOn && board && (
        <>
          {publicUrl && (
            <SettingsRow
              label={t("feedbackUrl")}
              hint={<span className="font-mono">{publicUrl.replace(/^https?:\/\//, "")}</span>}
              control={<ShareLinkButton url={publicUrl} title={t("boardTitle")} size="sm" />}
            >
              {/* The board reaches no further than the instance does (MIN-867). */}
              <ReachabilityNote subject="link" className="text-xs leading-relaxed" />
            </SettingsRow>
          )}
          <SettingsRow
            label={t("boardFeedbackTab")}
            hint={t(board.show_feedback ? "boardFeedbackOn" : "boardFeedbackOff")}
            control={
              // Feedback has one switch, with the rest of its settings: this
              // row says where the board stands and leads there.
              <Button variant="outline" size="sm" asChild>
                <Link href={`${projectPath(projectId)}/settings?tab=feedback`}>
                  {t("boardFeedbackSettings")}
                </Link>
              </Button>
            }
          />
          {tabs.length > 1 && (
            <SettingsRow label={t("boardTabOrder")} hint={isOwner ? t("boardTabOrderHint") : undefined}>
              <BoardTabOrder
                tabs={tabs}
                disabled={!isOwner}
                onReorder={(tab_order) => void patchBoard({ tab_order })}
              />
            </SettingsRow>
          )}
          <BoardAccentRow
            board={board}
            isOwner={isOwner}
            onToggle={patchBoard}
            onColorChange={patchBoardDebounced}
          />
        </>
      )}
    </SettingsGroup>
  );
}
