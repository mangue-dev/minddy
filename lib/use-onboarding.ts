"use client";

import { useAiAvailability } from "@/lib/use-ai-availability";
import { useCanInvite } from "@/lib/use-public-reachability";
import { useInstanceSetup } from "@/lib/use-instance-setup";
import { createContext, createElement, useContext, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { captureClientException } from "./analytics";
import { useAuth } from "./auth-context";
import { useProjects } from "./projects-context";
import { capabilitiesForProject } from "./use-project-capabilities";
import { useHomeSummaryQuery } from "./use-home-summary-query";
import { useAnalytics } from "./use-analytics";
import { ISSUE_SUBMITTED_EVENT } from "./issue-submitted-event";
import {
  ONBOARDING_COMPLETED_AT_META_KEY,
  ONBOARDING_CURRENT_VERSION,
  ONBOARDING_DISMISSED_META_KEY,
  ONBOARDING_STARTED_META_KEY,
  ONBOARDING_STEPS_META_KEY,
  ONBOARDING_VERSION_META_KEY,
  onboardingNeedsIssueCount,
  readAcknowledgedSteps,
  resolveOnboardingState,
  withAcknowledgedStep,
  type OnboardingState,
  type OnboardingStepId,
} from "./onboarding";

export interface UseOnboardingResult extends OnboardingState {
  loading: boolean;
  /** Keep the completion message visible until the user closes it. */
  finalScreen: boolean;
  showChecklist: boolean;
  acknowledgeStep: (step: OnboardingStepId) => Promise<void>;
  finish: () => Promise<void>;
  dismiss: () => Promise<void>;
}

/**
 * A tour write that failed: report it (consent permitting) by its error name
 * and step, never its message, which is the browser's own text (MIN-1064).
 */
function reportSaveFailure(error: unknown, action: "acknowledge" | "dismiss", step?: OnboardingStepId) {
  const name = error instanceof Error ? error.name : typeof error;
  captureClientException(error, {
    source: "onboarding",
    action,
    error_name: name,
    ...(step ? { step } : {}),
  });
}

export function useOnboarding(): UseOnboardingResult {
  const t = useTranslations("Onboarding");
  const { user, updateUserMetadata } = useAuth();
  const { projects, loading: projectsLoading } = useProjects();
  const { track, setPersonProperties } = useAnalytics();

  const [pendingSteps, setPendingSteps] = useState<OnboardingStepId[]>([]);
  const [pendingDismiss, setPendingDismiss] = useState(false);
  const [pendingStart, setPendingStart] = useState(false);

  const meta = user?.user_metadata as Record<string, unknown> | undefined;

  const effectiveMeta = useMemo(() => {
    if (pendingSteps.length === 0 && !pendingDismiss && !pendingStart) {
      return meta ?? null;
    }
    const patch: Record<string, unknown> = { ...meta };
    if (pendingStart) patch[ONBOARDING_STEPS_META_KEY] = [...readAcknowledgedSteps(meta)];
    for (const step of pendingSteps) {
      patch[ONBOARDING_STEPS_META_KEY] = withAcknowledgedStep(patch, step);
    }
    if (pendingSteps.length > 0 || pendingStart) patch[ONBOARDING_VERSION_META_KEY] = ONBOARDING_CURRENT_VERSION;
    if (pendingDismiss) patch[ONBOARDING_DISMISSED_META_KEY] = true;
    if (pendingStart) patch[ONBOARDING_STARTED_META_KEY] = true;
    return patch;
  }, [meta, pendingSteps, pendingDismiss, pendingStart]);

  // The dashboard payload supplies only the issue count here. Keep it, and its
  // realtime refetches, off the shell once the count cannot change the outcome.
  // A reader everywhere skips the steps they could not do (MIN-1105). No
  // project yet: the journey is the creator's.
  const canContribute = projects.length === 0 ||
    projects.some((project) => capabilitiesForProject(project, user?.id).canWrite);

  // Without AI the Numo step leaves the journey (MIN-851). Left out while the
  // keys load, so no instance without AI counts it even for a render (MIN-1165).
  const ai = useAiAvailability();
  const hasAi = !ai.loading && ai.runs("llm");
  // Nobody else reaches a local instance: no invite step (MIN-1166).
  const canInvite = useCanInvite();
  // The administrator of a self-hosted instance sets it up first (MIN-1167),
  // once two-factor authentication is on where it is required (MIN-1223).
  // Not asked once the tour is closed for good.
  const instanceSetup = useInstanceSetup({ enabled: effectiveMeta?.[ONBOARDING_DISMISSED_META_KEY] !== true });
  const completeInstanceSetup = instanceSetup.complete;

  const { counts, loading: summaryLoading } = useHomeSummaryQuery({
    enabled: !!user && onboardingNeedsIssueCount(effectiveMeta, projectsLoading ? null : projects.length),
  });

  const state = useMemo(
    () =>
      resolveOnboardingState({
        meta: effectiveMeta,
        projectCount: projects.length,
        issueCount: counts.created,
        canContribute,
        hasAi,
        canInvite,
        instanceSetup: instanceSetup.step,
        needsTwoFactor: instanceSetup.needsTwoFactor,
      }),
    [effectiveMeta, projects.length, counts.created, canContribute, hasAi, canInvite, instanceSetup.step, instanceSetup.needsTwoFactor],
  );

  const loading = !user || projectsLoading || summaryLoading || ai.loading || instanceSetup.loading;

  // Stamp eligibility before a project or issue can make the account look established.
  const stampedRef = useRef(false);
  useEffect(() => {
    if (loading || !state.needsStartStamp || stampedRef.current) return;
    stampedRef.current = true;
    setPendingStart(true);
    void updateUserMetadata({
      [ONBOARDING_STARTED_META_KEY]: true,
      [ONBOARDING_VERSION_META_KEY]: ONBOARDING_CURRENT_VERSION,
      [ONBOARDING_STEPS_META_KEY]: [...readAcknowledgedSteps(meta)],
    }).catch(() => {
      stampedRef.current = false;
      setPendingStart(false);
    });
  }, [loading, state.needsStartStamp, updateUserMetadata, meta]);

  const seenStepsRef = useRef<Set<OnboardingStepId>>(new Set());
  useEffect(() => {
    if (loading || !state.visible || !state.currentStepId) return;
    const step = state.currentStepId;
    if (seenStepsRef.current.has(step)) return;
    seenStepsRef.current.add(step);
    if (seenStepsRef.current.size === 1) {
      track("onboarding_viewed", {
        current_step: step,
        completed_count: state.completedCount,
      });
    }
    track("onboarding_step_viewed", {
      step,
      step_number: state.currentStepNumber,
    });
  }, [
    loading,
    state.visible,
    state.currentStepId,
    state.currentStepNumber,
    state.completedCount,
    track,
  ]);

  // Completion is an event of the account, not of the page: the stamp in the
  // metadata keeps every later load of the app from sending it again.
  // Only a tour finished while it was on screen is a completion: an account
  // that finished before the stamp existed, or skipped the tour, is stamped
  // without an event, so the funnel gets no burst of old completions (MIN-1106).
  const tourShownRef = useRef(false);
  useEffect(() => {
    if (state.visible) tourShownRef.current = true;
  }, [state.visible]);
  const completionSentRef = useRef(false);
  const completionStamped = !!meta?.[ONBOARDING_COMPLETED_AT_META_KEY];
  useEffect(() => {
    if (loading || !state.eligible || !state.allComplete || completionStamped || completionSentRef.current) return;
    completionSentRef.current = true;
    const completedAt = new Date().toISOString();
    if (tourShownRef.current && !state.dismissed) {
      track("onboarding_completed", { steps_acknowledged: state.completedCount });
      setPersonProperties(undefined, { onboarding_completed_at: completedAt });
    }
    void updateUserMetadata({ [ONBOARDING_COMPLETED_AT_META_KEY]: completedAt }).catch(() => {
      // Unsaved, the stamp is written again on a later load; the event of this
      // load was already sent.
    });
  }, [loading, state.eligible, state.allComplete, state.dismissed, state.completedCount, completionStamped, track, setPersonProperties, updateUserMetadata]);

  const wasVisibleRef = useRef(false);
  const [finalScreen, setFinalScreen] = useState(false);
  useEffect(() => {
    if (loading) return;
    if (state.visible) {
      setFinalScreen(false);
      wasVisibleRef.current = true;
      return;
    }
    if (wasVisibleRef.current && state.allComplete && !state.dismissed) {
      setFinalScreen(true);
    }
  }, [loading, state.visible, state.allComplete, state.dismissed]);

  const finish = useCallback(async () => {
    setFinalScreen(false);
    wasVisibleRef.current = false;
    if (!user) return;

    try {
      await updateUserMetadata({ [ONBOARDING_DISMISSED_META_KEY]: true });
    } catch {
      // Completed progress remains persisted even if closing the checklist fails.
    }
  }, [user, updateUserMetadata]);

  const acknowledgeStep = useCallback(
    async (step: OnboardingStepId) => {
      if (!user) return;
      track("onboarding_step_acknowledged", { step });
      setPendingSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
      // Done or put off, the instance step closes for every administrator.
      if (step === "instance") {
        void completeInstanceSetup().catch((e) => reportSaveFailure(e, "acknowledge", step));
      }
      try {
        await updateUserMetadata({
          [ONBOARDING_VERSION_META_KEY]: ONBOARDING_CURRENT_VERSION,
          [ONBOARDING_STEPS_META_KEY]: withAcknowledgedStep(
            effectiveMeta,
            step,
          ),
        });
      } catch (e) {
        setPendingSteps((prev) => prev.filter((s) => s !== step));
        reportSaveFailure(e, "acknowledge", step);
        toast.error(t("saveFailed"));
      }
    },
    [user, updateUserMetadata, track, effectiveMeta, t, completeInstanceSetup],
  );

  // An issue created from the form completes its step at once, before a
  // Smart Fill issue has been written (MIN-907).
  const ticketsDone = state.steps.find((step) => step.id === "tickets")?.completed ?? true;
  useEffect(() => {
    if (!state.visible || ticketsDone) return;
    const done = () => void acknowledgeStep("tickets");
    window.addEventListener(ISSUE_SUBMITTED_EVENT, done);
    return () => window.removeEventListener(ISSUE_SUBMITTED_EVENT, done);
  }, [state.visible, ticketsDone, acknowledgeStep]);

  const dismiss = useCallback(async () => {
    const wasFinalScreen = finalScreen;
    setFinalScreen(false);
    if (!user) return;
    track("onboarding_dismissed", {
      last_step: state.currentStepId ?? "none",
      completed_count: state.completedCount,
    });
    setPendingDismiss(true);
    try {
      await updateUserMetadata({ [ONBOARDING_DISMISSED_META_KEY]: true });
    } catch (e) {
      // The dismissal was not saved: bring back the screen it hid, since the
      // visibility effect will not run again on unchanged inputs.
      setPendingDismiss(false);
      if (wasFinalScreen) setFinalScreen(true);
      reportSaveFailure(e, "dismiss");
      toast.error(t("saveFailed"));
    }
  }, [user, updateUserMetadata, track, state.currentStepId, state.completedCount, finalScreen, t]);

  return {
    ...state,
    loading,
    finalScreen,
    showChecklist: !loading && (state.visible || finalScreen),
    acknowledgeStep,
    finish,
    dismiss,
  };
}

const OnboardingContext = createContext<UseOnboardingResult | null>(null);

/** One account tracker shared by desktop navigation and the mobile menu. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const onboarding = useOnboarding();
  return createElement(OnboardingContext.Provider, { value: onboarding }, children);
}

export function useOnboardingChecklist(): UseOnboardingResult {
  const onboarding = useContext(OnboardingContext);
  if (!onboarding) throw new Error("useOnboardingChecklist must be used within OnboardingProvider");
  return onboarding;
}
