"use client";

import { projectPath } from "@/lib/app-urls";
import { HugeiconsIcon } from "@hugeicons/react";
import { MessageMultiple01Icon, Settings02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import Link from "@/components/app-link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { FeedbackSsoRow } from "@/components/feedback/feedback-sso-row";
import { useIntegrationsQuery } from "@/lib/use-integrations-query";
import {
  BoardFeedbackRows,
  FeedbackTranslationGroup,
  NumoReviewGroup,
  useFeedbackBoardSettings,
} from "@/components/feedback/feedback-settings-shared";
import { FeedbackParticipantsGroup } from "@/components/feedback/feedback-participants-group";
import { useCanShareLinks } from "@/lib/use-public-reachability";
import { FeedbackSetupWizard } from "@/components/feedback/feedback-setup-wizard";
import { EmptyScene } from "@/components/empty-scene";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Feedback tab of settings (MIN-37). Two cumulative public channels — the
 * voting board and the server-to-server API (internal input by the team is
 * always active). Each setting fits in one row: label + control,
 * and long explanations (SSO, payload API) live behind an icon ⓘ or
 * a fallback, so that the config remains readable at a glance.
 *
 * This is where the card + row pattern that all screens of
 * settings used since MIN-167. Its local `Channel` and `Row` were therefore
 * DELETED in favor of `SettingsGroup` / `SettingsRow`: the source of the pattern
 * must be a consumer, otherwise the two diverge again at the first adjustment.
 *
 * **The page is no longer the entry point**: the configuration wizard is
 * ([feedback-setup-wizard.tsx](feedback/feedback-setup-wizard.tsx)). Tant
 * no channel is open, the tab ONLY shows them — a list
 * of switches off doesn't say where to start, and the first setting to
 * take (how returns arrive) orders all others. Once a
 * channel in place, the cards come back: we touch up a detail without redoing the
 * parcours.
 *
 * Rows and cards are shared with the wizard
 * ([feedback-settings-shared.tsx](feedback/feedback-settings-shared.tsx)): the
 * two surfaces show the same switch and write by the same route.
 */

export function ProjectFeedbackSettings({
  projectId,
  isOwner,
}: {
  projectId: string;
  isOwner: boolean;
}) {
  const t = useTranslations("Settings");
  const [wizardOpen, setWizardOpen] = useState(false);
  const {
    board,
    isPending,
    busy,
    patchBoard,
    post,
  } = useFeedbackBoardSettings(projectId);

  // The public board has no visitors on a local instance: it shows there only
  // while it is on, to turn it off. The API stays (MIN-1297).
  const canShare = useCanShareLinks();

  const { integrations } = useIntegrationsQuery(projectId);
  const feedbackKeyCount = integrations.filter(
    (i) => i.kind === "feedback" && !i.revoked_at,
  ).length;

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  // Feedback is public when the collaboration board is on and carries it.
  const boardOn = (board?.enabled ?? false) && (board?.show_feedback ?? false);
  /** An open channel somewhere: this is what makes the configuration exist. */
  const configured = boardOn || feedbackKeyCount > 0;

  // Nothing open: the stage, and nothing else. The gesture is the wizard — a
  // member who is not entitled to it reads the scene and knows what to ask the owner.
  if (!configured) {
    return (
      <div className="flex flex-col gap-6">
        <FeedbackWizardMount
          projectId={projectId}
          isOwner={isOwner}
          open={wizardOpen}
          onOpenChange={setWizardOpen}
        />
        <EmptyScene icon={MessageMultiple01Icon} title={t("feedbackSetupEmptyTitle")}>
          {isOwner && (
            <Button onClick={() => setWizardOpen(true)}>
              {t("feedbackSetupButton")}
            </Button>
          )}
        </EmptyScene>
      </div>
    );
  }

  return (
    // The same gap between cards as every other settings tab.
    <div className="flex flex-col gap-8">
      {/* The SAME place in the tree as in the “nothing open” branch
          above: turning on the board at the first step flips the page
          from one branch to another, and a wizard reassembled at that moment would leave again
          of its step 1 under the user's fingers. */}
      <FeedbackWizardMount
        projectId={projectId}
        isOwner={isOwner}
        open={wizardOpen}
        onOpenChange={setWizardOpen}
      />

      {/* ── The complete route, in mind: it is through this that we configure ── */}
      {isOwner && (
        <SettingsGroup
          title={t("feedbackSetupTitle")}
          help={t("feedbackSetupDesc")}
          action={
            <Button variant="outline" size="sm" onClick={() => setWizardOpen(true)}>
              <HugeiconsIcon icon={Settings02Icon} />
              {t("feedbackSetupButtonAgain")}
            </Button>
          }
        />
      )}

      {/* "Feedback" as a tab of the collaboration board: whether it is there,
          what visitors may do in it and how they are identified. The board
          itself (address, accent, links) lives in Sharing. */}
      {(canShare || boardOn) && <SettingsGroup
        title={t("feedbackPublicTitle")}
        help={t("feedbackPublicHelp")}
        action={
          <Switch
            checked={boardOn}
            disabled={!isOwner}
            // Turning feedback on needs the board; turning it off leaves the
            // board and its links as they are.
            onCheckedChange={(on) =>
              void patchBoard(on ? { enabled: true, show_feedback: true } : { show_feedback: false })}
            aria-label={t("feedbackPublicTitle")}
          />
        }
      >
        {boardOn && board ? (
          <>
            <BoardFeedbackRows board={board} isOwner={isOwner} onPatch={patchBoard} />
            <FeedbackSsoRow board={board} isOwner={isOwner} busy={busy} onPost={post} />
          </>
        ) : (
          <SettingsRow label={t("feedbackBoardOff")} />
        )}
      </SettingsGroup>}

      {/* ── Channel 2: the keys your backend carries ──────────────────── */}
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.projectFeedbackApi}
        title={t("feedbackChannelApiTitle")}
        help={t("feedbackChannelApiHelp")}
      >
        {/* One row, whatever the count: the keys themselves live in the
            Integrations tab, where they are created and revoked. */}
        <SettingsRow
          label={t("feedbackApiKeysCount", { count: feedbackKeyCount })}
          control={<ManageKeysButton projectId={projectId} />}
        />
      </SettingsGroup>

      {/* ── Numo review: applies to the three channels ────────────────── */}
      <NumoReviewGroup
        projectId={projectId}
        isOwner={isOwner}
        anchor={SETTINGS_SECTIONS.projectFeedbackReview}
      />

      {/* ── Translation: one step of the same pass ─────────────────────── */}
      <FeedbackTranslationGroup
        projectId={projectId}
        isOwner={isOwner}
        anchor={SETTINGS_SECTIONS.projectFeedbackTranslation}
      />

      {/* ── Delete a participant: the right to be forgotten, equipped (MIN-119) ─
          After the three channels, because it can't be fixed - it needs to be practiced,
          once, when someone asks. */}
      <FeedbackParticipantsGroup projectId={projectId} />
    </div>
  );
}

/**
 * The wizard, mounted in the same place in both states of the page — and
 * only for the owner, who is the only one who can provision a board or
 * make a key. Name it rather than copying its four props to both
 * places, this is what guarantees that there is only ONE place left in the tree.
 */
function FeedbackWizardMount({
  projectId,
  isOwner,
  open,
  onOpenChange,
}: {
  projectId: string;
  isOwner: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!isOwner) return null;
  return (
    <FeedbackSetupWizard
      projectId={projectId}
      isOwner={isOwner}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

/** Referral to the Integrations tab, where keys are created and revoked. */
function ManageKeysButton({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={`${projectPath(projectId)}/settings?tab=integrations`}>
        {t("feedbackApiManageKeys")}
      </Link>
    </Button>
  );
}
