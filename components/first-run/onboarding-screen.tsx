"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { MobileSheetContent, MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import { Spinner } from "@/components/ui/spinner";
import { AUTH_SUBMIT_CLASS } from "@/components/auth/auth-chrome";
import { ConfettiBurst } from "@/components/first-run/confetti-burst";
import { FirstRunLayer } from "@/components/first-run/first-run-layer";
import { ProfileSetupScreen } from "@/components/first-run/profile-setup-screen";
import { OnboardingJoinDialog } from "@/components/home/onboarding-join-dialog";
import { McpConnectPanel } from "@/components/settings/mcp-connect-panel";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuth } from "@/lib/auth-context";
import { useCreate } from "@/lib/create-context";
import { opensFirstIssue, tourDestination, tourProjectId, type OnboardingStepId } from "@/lib/onboarding";
import { onProjectCreated } from "@/lib/project-created";
import { ProjectMembers } from "@/components/project-members";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { useProjects } from "@/lib/projects-context";
import { useInvitationResponder } from "@/lib/use-invitations-query";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useOnboardingChecklist } from "@/lib/use-onboarding";
import { useCanInvite } from "@/lib/use-public-reachability";
import { cn } from "@/lib/utils";
import { NextIcon } from "@hugeicons/core-free-icons";

// The instance step (MIN-1167) carries the administration sections: only an
// administrator of a self-hosted instance loads them.
const InstanceSetupStep = dynamic(
  () => import("@/components/first-run/instance-setup-step").then((m) => m.InstanceSetupStep),
  { ssr: false },
);

// Two-factor authentication comes before it, where the instance requires it
// (MIN-1223).
const TwoFactorStep = dynamic(
  () => import("@/components/first-run/two-factor-step").then((m) => m.TwoFactorStep),
  { ssr: false },
);

// The import wizard (CSV parsing, column mapping) loads on its first opening.
const OnboardingImportDialog = dynamic(
  () => import("@/components/home/onboarding-import-dialog").then((m) => m.OnboardingImportDialog),
  { ssr: false },
);

/**
 * The getting-started steps of a new account (MIN-907), on a phone and on a
 * computer alike (MIN-964): a full-screen page that shows one step at a time.
 * Each step's action opens the same dialog the app uses (a project, an issue,
 * Numo, the agent connection) over this page, never a navigation; the step
 * completes from what was created. Every step can be skipped, and so can the
 * whole tour.
 */
export function OnboardingScreen() {
  const t = useTranslations("Onboarding");
  const tCommon = useTranslations("Common");
  const onboarding = useOnboardingChecklist();
  const { projects, openCreateProject } = useProjects();
  const { openCreateIssue } = useCreate();
  const { open: openAssistant } = useAssistantPanelActions();
  const { invitations, busyId, answer } = useInvitationResponder({ openOnAccept: false });
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const mobile = useMobileLayout() === true;
  // Nobody else reaches a local instance (MIN-1166): there is no project of
  // someone else to join.
  const canJoin = useCanInvite();
  const [busy, setBusy] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [skipOpen, setSkipOpen] = useState(false);
  /** The project joined from the tour, where the tour ends (MIN-1105). */
  const [joinedProjectId, setJoinedProjectId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  // Mounted on first opening, then kept so it can animate out.
  const [importMounted, setImportMounted] = useState(false);
  if (importOpen && !importMounted) setImportMounted(true);

  /*
   * Holds every button while an action the screen waits on runs: leaving
   * the tour, answering an invitation. Acknowledging a step does not go
   * through here: the screen has already moved on, and the hook reverts the
   * step and says so if the write fails, so a slow write never locks the
   * tour (MIN-1064).
   */
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<OnboardingStepId, string> = {
    twoFactor: t("twoFactorTitle"), instance: t("instanceTitle"), project: t("projectTitle"), tickets: t("ticketsTitle"), invite: t("inviteTitle"),
    numo: t("numoTitle"), mcp: t("mcpTitle"),
  };
  // The instance step says it all in its list (MIN-1167).
  const descriptions: Partial<Record<OnboardingStepId, ReactNode>> = {
    twoFactor: t.rich("twoFactorDesc", {
      required: (chunks) => <strong className="font-medium text-foreground">{chunks}</strong>,
    }),
    project: t("projectDesc"), tickets: t("ticketsDesc"), invite: t("inviteDesc"),
    numo: t("numoDesc"), mcp: t("mcpDesc"),
  };

  /**
   * The step on screen: the first one left to do, unless the person went
   * back to an earlier one. Before the first step, back is the profile
   * screen, which belongs to the tour on a phone.
   */
  const [viewing, setViewing] = useState<OnboardingStepId | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  /**
   * Two-factor authentication was just turned on and its recovery codes are
   * on screen, for the only time: the tour stays there until they are saved
   * (MIN-1223).
   */
  const [savingCodes, setSavingCodes] = useState(false);
  const step = savingCodes ? "twoFactor" : viewing ?? onboarding.currentStepId;
  const stepIndex = step ? onboarding.steps.findIndex((item) => item.id === step) : -1;
  // Importing writes into a project of one's own; a computer has the CSV.
  const canImport = !mobile && projects.some((project) => project.owner_id === user?.id);

  /*
   * The tour ends in the project the person created or joined (MIN-1105),
   * on Home when there is none. That page loads under the last screen, or
   * under the skip confirmation, so the app shows up ready when the tour
   * closes, with no loading in between (MIN-964).
   */
  const destination = tourDestination(projects, joinedProjectId, user?.id);
  // Inviting happens in a project the person may invite into (MIN-1105).
  const inviteProjectId = tourProjectId(
    projects.filter((project) => capabilitiesForProject(project, user?.id).canWrite),
    joinedProjectId,
    user?.id,
  );
  const invited = () => {
    setInviteOpen(false);
    setViewing(null);
    void onboarding.acknowledgeStep("invite");
  };
  const onDestination = pathname === destination || pathname.startsWith(`${destination}/`);
  const ending = onboarding.finalScreen || !step || skipOpen;
  useEffect(() => {
    if (ending && !onDestination) router.push(destination);
  }, [ending, onDestination, destination, router]);
  const destinationWaiters = useRef<Array<() => void>>([]);
  useEffect(() => {
    if (onDestination) for (const resolve of destinationWaiters.current.splice(0)) resolve();
  }, [onDestination]);
  const reachDestination = () => {
    if (onDestination) return Promise.resolve();
    router.push(destination);
    // A navigation that never lands must not keep the tour open.
    return new Promise<void>((resolve) => {
      destinationWaiters.current.push(resolve);
      setTimeout(resolve, 5000);
    });
  };

  /*
   * A project created from the tour opens the new-issue dialog on it right
   * away (MIN-1188): the first issue is where most new accounts stopped, and
   * the tickets step would only have offered the same dialog one tap later.
   * Closing the dialog leaves the person on the tickets step. Read through a
   * ref so the listener is registered once.
   */
  const firstIssue = useRef({ steps: onboarding.steps, openCreateIssue });
  useLayoutEffect(() => {
    firstIssue.current = { steps: onboarding.steps, openCreateIssue };
  }, [onboarding.steps, openCreateIssue]);
  useEffect(() => onProjectCreated(({ projectId, seeded }) => {
    if (!opensFirstIssue(firstIssue.current.steps, seeded)) return;
    setViewing(null);
    firstIssue.current.openCreateIssue({ projectId, source: "onboarding" });
  }), []);

  const goBack = () => {
    if (stepIndex <= 0) {
      setEditingProfile(true);
      return;
    }
    setViewing(onboarding.steps[stepIndex - 1].id);
  };

  const skipStep = () => {
    if (!step) return;
    const current = onboarding.steps[stepIndex];
    // A step already done or skipped: just move on to the next one, back to
    // the first one left once it is reached.
    if (current?.completed) {
      const next = onboarding.steps.slice(stepIndex + 1).find((item) => !item.completed || item.id === onboarding.currentStepId);
      setViewing(next && next.id !== onboarding.currentStepId ? next.id : null);
      return;
    }
    setViewing(null);
    void onboarding.acknowledgeStep(step);
  };

  const progress = (
    <ol className="flex justify-center gap-1.5" aria-label={t("progress", { done: onboarding.completedCount, total: onboarding.totalCount })}>
      {onboarding.steps.map((item) => (
        <li
          key={item.id}
          aria-hidden
          className={cn(
            "h-1.5 rounded-full transition-all",
            item.id === step ? "w-6 bg-primary" : item.completed ? "w-1.5 bg-primary/60" : "w-1.5 bg-muted-foreground/25",
          )}
        />
      ))}
    </ol>
  );

  /* Back and skip, under every step. An administrator's steps read "Later"
     until they are done (MIN-1167, MIN-1223). */
  const navigation = (skipLabel: string) => (
    <div className="grid grid-cols-2 gap-3 pt-1">
      <Button variant="outline" className="h-12 rounded-full" disabled={busy} onClick={goBack}>
        {tCommon("back")}
      </Button>
      <Button variant="outline" className="h-12 rounded-full" disabled={busy} onClick={skipStep}>
        {skipLabel}
      </Button>
    </div>
  );

  const leave = (action: () => Promise<void>) => run(async () => {
    await reachDestination();
    await action();
  });

  if (editingProfile) {
    return <ProfileSetupScreen onDone={() => setEditingProfile(false)} />;
  }

  if (onboarding.finalScreen || !step) {
    return (
      <FirstRunLayer label={t("checklistTitle")}>
        <ConfettiBurst />
        <div className="space-y-6 text-center" role="status">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{t("finalTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("checklistFinalHint")}</p>
          </div>
          <Button className={AUTH_SUBMIT_CLASS} disabled={busy} onClick={() => void leave(onboarding.finish)}>
            {busy && <Spinner />}
            {tCommon("continue")}
          </Button>
        </div>
      </FirstRunLayer>
    );
  }

  const mcpPanel = (
    <McpConnectPanel
      layout="cards"
      source="onboarding"
      onConnected={() => {
        setMcpOpen(false);
        setViewing(null);
        void onboarding.acknowledgeStep("mcp");
      }}
    />
  );

  const primary = (label: string, onClick: () => void) => (
    <Button className={AUTH_SUBMIT_CLASS} disabled={busy} onClick={onClick}>
      {label}
    </Button>
  );
  const secondary = (label: string, onClick: () => void) => (
    <Button variant="outline" className="h-12 w-full rounded-full" disabled={busy} onClick={onClick}>
      {label}
    </Button>
  );

  return (
    <FirstRunLayer
      label={t("checklistTitle")}
      footer={savingCodes ? null : (
        <button
          type="button"
          disabled={busy}
          onClick={() => setSkipOpen(true)}
          className="mx-auto mt-4 rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-60"
        >
          {t("skip")}
        </button>
      )}
    >
      <div className="space-y-8">
        {progress}
        <div className="space-y-2 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{titles[step]}</h1>
          {descriptions[step] && !savingCodes ? <p className="text-sm leading-relaxed text-muted-foreground">{descriptions[step]}</p> : null}
          {step === "tickets" && projects.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("ticketsNeedProject")}</p>
          )}
        </div>
        <div className="space-y-3">
          {step === "project" && (
            <>
              {/* Every invitation waiting, not only the first (MIN-1105). */}
              {invitations.map((invitation) => (
                <Button
                  key={invitation.id}
                  className={AUTH_SUBMIT_CLASS}
                  disabled={busy || busyId !== null}
                  onClick={() => void run(async () => {
                    const joined = await answer(invitation.id, "accept");
                    if (joined) setJoinedProjectId(joined);
                  })}
                >
                  {busyId === invitation.id && <Spinner />}
                  {t("joinProjectCta", { project: invitation.project_name })}
                </Button>
              ))}
              {invitations.length > 0 ? secondary(t("projectCta"), openCreateProject) : primary(t("projectCta"), openCreateProject)}
              {canJoin && secondary(t("joinCta"), () => setJoinOpen(true))}
            </>
          )}
          {step === "tickets" && (projects.length === 0
            ? primary(t("projectCta"), openCreateProject)
            : (
              <>
                {primary(t("ticketsCreateCta"), () => openCreateIssue({ source: "onboarding" }))}
                {canImport && secondary(t("ticketsImportCta"), () => setImportOpen(true))}
              </>
            ))}
          {step === "invite" && (inviteProjectId
            ? (
              <>
                {primary(t("inviteCta"), () => setInviteOpen(true))}
                {secondary(t("inviteNobody"), invited)}
              </>
            )
            : primary(t("projectCta"), openCreateProject))}
          {step === "numo" && primary(t("numoCta"), () => {
            openAssistant({ projectId: null, focusComposer: false });
            setViewing(null);
            void onboarding.acknowledgeStep("numo");
          })}
          {step === "mcp" && primary(t("mcpCta"), () => setMcpOpen(true))}
          {step === "twoFactor" ? (
            <TwoFactorStep
              onEnabled={() => {
                setSavingCodes(true);
                setViewing(null);
                void onboarding.acknowledgeStep("twoFactor");
              }}
              onDone={() => setSavingCodes(false)}
              navigation={(enabled) => navigation(enabled ? tCommon("continue") : t("instanceLater"))}
            />
          ) : step === "instance"
            ? <InstanceSetupStep navigation={(allReady) => navigation(allReady ? tCommon("continue") : t("instanceLater"))} />
            : navigation(tCommon("skip"))}
        </div>
      </div>

      {/* Skipping cannot be undone: the tour does not come back. */}
      <AlertDialog open={skipOpen} onOpenChange={setSkipOpen}>
        <AlertDialogContent>
          <AlertDialogHeader icon={NextIcon}>
            <AlertDialogTitle>{t("skipConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("skipConfirmDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void leave(onboarding.dismiss)}>{t("skip")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {canJoin && <OnboardingJoinDialog open={joinOpen} onOpenChange={setJoinOpen} />}
      {/* The same member management as the Share panel, over the tour: an
          invitation sent or the invite link copied completes the step. */}
      {inviteProjectId && (
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
            <DialogTitle>{t("inviteTitle")}</DialogTitle>
            <ProjectMembers
              projectId={inviteProjectId}
              enabled={inviteOpen}
              layout="panel"
              onInvited={invited}
            />
          </DialogContent>
        </Dialog>
      )}
      {importMounted && (
        <OnboardingImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={() => {
            setImportOpen(false);
            setViewing(null);
            void onboarding.acknowledgeStep("tickets");
          }}
        />
      )}
      {/* The agent connection opens here rather than in the settings: the
          tour never navigates (MIN-907). A sheet on a phone, a dialog on a
          computer. */}
      {mobile ? (
        <Sheet open={mcpOpen} onOpenChange={setMcpOpen}>
          <MobileSheetContent side="bottom" aria-describedby={undefined}>
            {/* A visible title row keeps the sheet's close button off the
                agent list. */}
            <SheetTitle className="flex min-h-11 shrink-0 items-center pr-14 text-lg font-semibold">{t("mcpTitle")}</SheetTitle>
            <MobileSheetScrollArea className="px-1 pb-2">{mcpPanel}</MobileSheetScrollArea>
          </MobileSheetContent>
        </Sheet>
      ) : (
        <Dialog open={mcpOpen} onOpenChange={setMcpOpen}>
          <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
            <DialogTitle>{t("mcpTitle")}</DialogTitle>
            {mcpPanel}
          </DialogContent>
        </Dialog>
      )}
    </FirstRunLayer>
  );
}
