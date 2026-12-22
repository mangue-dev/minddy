import { projectPath } from "./app-urls";
import type { Project } from "./types";

// Account onboarding combines real project/issue signals with optional acknowledgments.
// Metadata remains compatible with the previous home onboarding; no migration is needed.

// Cycles left the journey (MIN-907): they are a planning habit to find later,
// not a first step. A stored "cycles" acknowledgment is ignored.
// Inviting someone joined in version 3 (MIN-1105), right after the first
// tickets: a project with work in it is worth sharing.
// Setting up the instance comes first, for the administrator of a self-hosted
// instance only (MIN-1167): what they connect there (an AI, Git) shapes the
// steps after it. Two-factor authentication comes before it where the
// instance requires it of its administrators (MIN-1223): without it they
// cannot change any of those settings.
export const ONBOARDING_STEPS = ["twoFactor", "instance", "project", "tickets", "invite", "numo", "mcp"] as const;
export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number];

export const ONBOARDING_STEPS_META_KEY = "onboarding_steps";
export const ONBOARDING_DISMISSED_META_KEY = "onboarding_dismissed";
export const ONBOARDING_CURRENT_VERSION = 3;
export const ONBOARDING_VERSION_META_KEY = "onboarding_version";
export const ONBOARDING_STARTED_META_KEY = "onboarding_started";
/** When the tour was completed: `onboarding_completed` is sent once, then this is written. */
export const ONBOARDING_COMPLETED_AT_META_KEY = "onboarding_completed_at";

export interface OnboardingSignals {
  projectCount: number;
  /** Tickets the person created; tickets of a project they joined do not count. */
  issueCount: number;
  /**
   * Whether the account may write in at least one of its projects, or has
   * none yet (MIN-1105). An account that is only a reader somewhere skips
   * the steps it could not do: creating tickets and connecting an agent.
   */
  canContribute?: boolean;
  /**
   * Whether the account has AI (MIN-851). Without it Numo cannot answer, so
   * its step is left out of the journey.
   */
  hasAi?: boolean;
  /**
   * Whether anyone else can reach the instance (MIN-1166). On a local
   * instance nobody can be invited, so the invite step is left out.
   */
  canInvite?: boolean;
  /**
   * The "Set up your instance" step of a self-hosted instance (MIN-1167), as
   * the server reports it for this account: `null` or absent on minddy Cloud
   * and for anyone who is not an administrator. It belongs to the instance:
   * once an administrator closed it, it is `done` for every one of them.
   */
  instanceSetup?: "pending" | "done" | null;
  /**
   * Whether the account administers the instance but still has to turn on the
   * second factor the instance requires for it (MIN-1223).
   */
  needsTwoFactor?: boolean;
}

export interface OnboardingStep {
  id: OnboardingStepId;
  completed: boolean;
}

export interface OnboardingState {
  steps: OnboardingStep[];
  currentStepId: OnboardingStepId | null;
  currentStepNumber: number;
  completedCount: number;
  totalCount: number;
  allComplete: boolean;
  dismissed: boolean;
  eligible: boolean;
  needsStartStamp: boolean;
  visible: boolean;
}

function readRawAcknowledged(meta: Record<string, unknown> | null | undefined): Set<string> {
  const raw = meta?.[ONBOARDING_STEPS_META_KEY];
  return new Set(Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : []);
}

/** A journey stamped before version 2, or never stamped. */
function beforeVersion(meta: Record<string, unknown> | null | undefined, version: number): boolean {
  const stamped = meta?.[ONBOARDING_VERSION_META_KEY];
  return typeof stamped !== "number" || stamped < version;
}

/** Translate retired steps before writing progress, so older accounts keep their place. */
export function readAcknowledgedSteps(
  meta: Record<string, unknown> | null | undefined,
): Set<OnboardingStepId> {
  const raw = readRawAcknowledged(meta);
  if (raw.has("key")) raw.add("numo");
  if (raw.has("issue") || raw.has("import") || (raw.has("mcp") && beforeVersion(meta, 2))) raw.add("tickets");
  return new Set(ONBOARDING_STEPS.filter((id) => raw.has(id)));
}

export function withAcknowledgedStep(
  meta: Record<string, unknown> | null | undefined,
  step: OnboardingStepId,
): OnboardingStepId[] {
  const acknowledged = readAcknowledgedSteps(meta);
  acknowledged.add(step);
  return ONBOARDING_STEPS.filter((id) => acknowledged.has(id));
}

/**
 * Whether the account-wide issue count can still change the onboarding outcome:
 * it completes a started journey's tickets step and decides whether an
 * unstarted account without projects is eligible. Pass `null` while projects load.
 */
export function onboardingNeedsIssueCount(
  meta: Record<string, unknown> | null | undefined,
  projectCount: number | null,
): boolean {
  if (meta?.[ONBOARDING_STARTED_META_KEY] === true) return !readAcknowledgedSteps(meta).has("tickets");
  return projectCount === 0;
}

/** The steps a reader cannot do, left out of their journey. */
const CONTRIBUTOR_STEPS: readonly OnboardingStepId[] = ["tickets", "invite", "mcp"];

export function resolveOnboardingState({
  meta, projectCount, issueCount, canContribute = true, hasAi = true, canInvite = true, instanceSetup = null,
  needsTwoFactor = false,
}: OnboardingSignals & { meta: Record<string, unknown> | null | undefined }): OnboardingState {
  const acknowledged = readAcknowledgedSteps(meta);
  // An administrator turns on two-factor authentication before their first
  // project, even when another one already set up the instance.
  const offersTwoFactor = acknowledged.has("twoFactor") || (needsTwoFactor && projectCount === 0);
  // The instance step joins the journey of the administrator who closes it,
  // before their first project. Another administrator arriving once it is
  // closed, or an account already working in projects, never sees it. Nor
  // does one who put two-factor authentication off: they could change nothing
  // there, and it stays open for whoever can.
  const putOffTwoFactor = needsTwoFactor && acknowledged.has("twoFactor");
  const offersInstanceSetup = acknowledged.has("instance") ||
    (instanceSetup === "pending" && projectCount === 0 && !putOffTwoFactor);
  const completed: Record<OnboardingStepId, boolean> = {
    twoFactor: acknowledged.has("twoFactor"),
    instance: acknowledged.has("instance") || instanceSetup === "done",
    project: acknowledged.has("project") || projectCount > 0,
    tickets: acknowledged.has("tickets") || issueCount > 0,
    invite: acknowledged.has("invite"),
    numo: acknowledged.has("numo"),
    mcp: acknowledged.has("mcp"),
  };
  // Accounts that finished an older journey stay finished: the steps added
  // since then (Numo in version 2, inviting in version 3) count as done.
  if (beforeVersion(meta, 2) && (["project", "tickets", "mcp"] as const).every((id) => completed[id])) {
    completed.numo = true;
  }
  if (beforeVersion(meta, 3) && (["project", "tickets", "numo", "mcp"] as const).every((id) => completed[id])) {
    completed.invite = true;
  }

  const steps = ONBOARDING_STEPS
    .filter((id) => offersTwoFactor || id !== "twoFactor")
    .filter((id) => offersInstanceSetup || id !== "instance")
    .filter((id) => canContribute || !CONTRIBUTOR_STEPS.includes(id))
    .filter((id) => hasAi || id !== "numo")
    .filter((id) => canInvite || id !== "invite")
    .map((id) => ({ id, completed: completed[id] }));
  const currentIndex = steps.findIndex((step) => !step.completed);
  const completedCount = steps.filter((step) => step.completed).length;
  const allComplete = currentIndex === -1;
  const dismissed = meta?.[ONBOARDING_DISMISSED_META_KEY] === true;
  const started = meta?.[ONBOARDING_STARTED_META_KEY] === true;
  const eligible = started || (projectCount === 0 && issueCount === 0);
  const visible = eligible && !dismissed && !allComplete;

  return {
    steps,
    currentStepId: allComplete ? null : steps[currentIndex].id,
    currentStepNumber: allComplete ? steps.length : currentIndex + 1,
    completedCount, totalCount: steps.length, allComplete, dismissed, eligible,
    needsStartStamp: visible && !started,
    visible,
  };
}

/**
 * The project the tour is about: the one joined from it, else the newest
 * project the person owns (the one they just created), else the newest they
 * are in. Null without a project.
 */
export function tourProjectId(
  projects: readonly Pick<Project, "id" | "owner_id" | "created_at">[],
  joinedProjectId: string | null,
  userId: string | undefined,
): string | null {
  if (joinedProjectId) return joinedProjectId;
  const newest = (list: typeof projects) =>
    [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return (newest(projects.filter((project) => project.owner_id === userId)) ?? newest(projects))?.id ?? null;
}

/** Where the tour ends (MIN-1105): in the tour's project, else on Home. */
export function tourDestination(
  projects: readonly Pick<Project, "id" | "key" | "owner_id" | "created_at">[],
  joinedProjectId: string | null,
  userId: string | undefined,
): string {
  const id = tourProjectId(projects, joinedProjectId, userId);
  if (!id) return "/home";
  return projectPath(projects.find((project) => project.id === id) ?? id);
}

/**
 * Whether a project created during the tour opens the new-issue dialog on it
 * (MIN-1188): only while the tickets step is still to do, and not when the
 * project starts from an import, which brings its own issues.
 */
export function opensFirstIssue(steps: readonly OnboardingStep[], seeded: boolean): boolean {
  if (seeded) return false;
  return steps.some((step) => step.id === "tickets" && !step.completed);
}
