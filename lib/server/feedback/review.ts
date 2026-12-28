import { categoryStore } from "@/lib/server/category-store";
import { decodeFeedbackPost, saveFeedbackPostContent } from "@/lib/server/feedback-post-store";
import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { getAppConfigValues } from "@/lib/server/app-config";
import { modelConfigKeys, resolveFromValues } from "@/lib/server/model-config";
import { newRunId } from "@/lib/server/ai-usage";
import {
  currentFeedbackVersion,
  embedText,
  feedbackEmbeddingColumns,
  feedbackEmbeddingText,
  matchFeedbackPosts,
  parseStoredEmbedding,
  type MatchedPost,
} from "@/lib/server/embeddings";
import { similarityFloors } from "@/lib/server/embedding-profile";
import { mergePosts } from "@/lib/server/feedback/merge";
import { forcedToolCall } from "@/lib/server/feedback/forced-tool-call";
import { ownerHasUsageBudget } from "@/lib/server/usage";
import { hasAi } from "@/lib/server/ai-availability";
import { setFeedbackPostCategories } from "@/lib/server/feedback/set-post-categories";
import { emitFeedbackFieldChanges } from "@/lib/server/feedback/events";
import {
  notifyFeedbackTransition,
  type FeedbackNotificationPost,
} from "@/lib/server/feedback/notify";
import {
  decideFeedbackReview,
  resolveFeedbackReviewMode,
  type FeedbackReviewMode,
  type FeedbackReviewVerdict,
} from "@/lib/feedback/review-policy";
import { defaultLocale } from "@/i18n/config";
import {
  shouldTranslateFeedback,
  type FeedbackTranslationSettings,
} from "@/lib/feedback/translation-policy";
import {
  normalizeLanguage,
  type FeedbackLanguage,
} from "@/lib/feedback/languages";
import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_TITLE_MAX,
  normalizeSensitivityKind,
  type FeedbackPostSource,
  type FeedbackPostStatus,
  type FeedbackReviewState,
} from "@/lib/feedback/types";
import { buildFeedbackReviewSpec } from "@/lib/server/decisions/prepare";
import { loadDecisionModelSettings } from "@/lib/server/decisions/runner";
import { runModelDecision } from "@/lib/server/decisions/decision-model";
import {
  decisionConfidence,
  type DecisionAnswers,
  type DecisionSpec,
} from "@/lib/server/decisions/types";
import { SMART_FILL_NONE } from "@/lib/server/smart-fill";

/**
 * Feedback review pass (MIN-87), now two-stage (MIN-565).
 *
 * Stage one is the configured decision model (Jev by default, MIN-694), the
 * System One classifier of the decision layer
 * (`lib/server/decisions/`): one cheap structured call that answers junk,
 * sensitivity, duplicate and categories on the SAME world the LLM prompt
 * paints. The short-circuit is deliberately narrow — ONLY a clean answer
 * (nothing to moderate, nothing to protect, no duplicate) at a confidence
 * above the decision-model floor skips the LLM: that is the case the pure policy would
 * settle with "categorize and publish" anyway, so the LLM is paid only for
 * what passes (MIN-557). A decision-model moderation verdict — junk, sensitive, a
 * suspected duplicate — NEVER auto-acts on its own: the full LLM pass
 * re-decides everything, translation included, which a decision model does not produce.
 *
 * Stage two is that LLM pass, ONE call per post, which replaces the two
 * separate passes before (MIN-37 deduplication then MIN-54 classification).
 *
 * Why merge them: they were rotating in the wrong order. The merge
 * went first, and a merged post leaves the classification queue (the
 * claim excludes `merged_into_id`) — a junk could therefore be absorbed by a real
 * post, its voice inflating the canonical, and a security report could be
 * merged BEFORE being detected sensitive, so never be reported to
 * the team. A single decision, made in the correct order (moderate → protect →
 * categorize → deduplicate), removes the window.
 *
 * Two triggers share the same core:
 * - `reviewFeedbackPost(id)` — at the submission, via `after()`: a return
 *   appears on the board in a few seconds instead of waiting for the cron;
 * - `runFeedbackReview()` — the hourly cron, safety net for posts
 *   whose immediate review has failed (LLM down, budget returned since).
 *
 * Competition: claim `for update skip locked` + 15 min lease
 * (self-healing if a run crashes); 3 failures → abandoned, the post remains in
 * waiting and goes back to the team's “To be reviewed” filter (fail-closed
 * assumed: nothing unmoderated is posted on a public board).
 */

const DEFAULT_AUTO_THRESHOLD = 0.92;
const DEFAULT_SUGGEST_FLOOR = 0.6;
const DEFAULT_BATCH_SIZE = 50;
const KNN_CANDIDATES = 8;

interface ClaimedPost {
  objective_id: string | null;
  analysis_claimed_at: string | null;
  id: string;
  project_id: string;
  submitted_title: string;
  submitted_body: string;
  is_public: boolean;
  source: FeedbackPostSource;
  review_state: FeedbackReviewState;
  embedding: unknown;
  embedding_version: string | null;
  analyzed_at: string | null;
  classified_at: string | null;
  analysis_failures: number;
}

export interface ReviewReport {
  posts_reviewed: number;
  posts_merged: number;
  posts_suggested: number;
  posts_categorized: number;
  posts_forced_private: number;
  /** Junk classified `spam` by moderation. */
  posts_rejected: number;
  /** Published without review: project which disarmed it, or exhausted budget shift. */
  posts_published_unreviewed: number;
  failures: number;
}

function emptyReport(): ReviewReport {
  return {
    posts_reviewed: 0,
    posts_merged: 0,
    posts_suggested: 0,
    posts_categorized: 0,
    posts_forced_private: 0,
    posts_rejected: 0,
    posts_published_unreviewed: 0,
    failures: 0,
  };
}

interface ReviewSettings {
  model: string;
  autoThreshold: number;
  suggestFloor: number;
  batchSize: number;
}

async function loadSettings(): Promise<ReviewSettings> {
  const cfg = await getAppConfigValues([
    ...modelConfigKeys("feedback_analysis_model"),
    "feedback_merge_auto_threshold",
    "feedback_merge_suggest_floor",
    "feedback_analysis_batch_size",
  ]);
  return {
    model: resolveFromValues("feedback_analysis_model", cfg).model,
    autoThreshold: parseFloatOr(cfg["feedback_merge_auto_threshold"], DEFAULT_AUTO_THRESHOLD),
    suggestFloor: parseFloatOr(cfg["feedback_merge_suggest_floor"], DEFAULT_SUGGEST_FLOOR),
    batchSize: Math.max(
      1,
      Math.round(parseFloatOr(cfg["feedback_analysis_batch_size"], DEFAULT_BATCH_SIZE))
    ),
  };
}

/**
 * Project translation settings (`projects` columns, safe defaults).
 *
 * `feedback_team_language` can be NULL — projects before migration, and
 * those created outside the wizard. We then fall back to the default locale of the app
 * rather than cutting the translation: a team that has not adjusted anything reads
 * probably English, and the setting is one click away to say the opposite.
 *
 * Before that last resort, a project that set a working language (MIN-988)
 * and no team language of its own is read in its working language.
 */
export async function projectTranslationSettings(
  projectId: string
): Promise<FeedbackTranslationSettings> {
  const service = getServiceClient();
  const { data } = await service
    .from("projects")
    .select(
      "feedback_translate_enabled, feedback_team_language, feedback_no_translate_languages, ai_language"
    )
    .eq("id", projectId)
    .maybeSingle();
  const skip = data?.feedback_no_translate_languages;
  return {
    enabled: (data?.feedback_translate_enabled as boolean | undefined) ?? true,
    teamLanguage:
      normalizeLanguage(data?.feedback_team_language) ??
      normalizeLanguage(data?.ai_language) ??
      (normalizeLanguage(defaultLocale) as FeedbackLanguage),
    skipLanguages: Array.isArray(skip) ? (skip as string[]) : [],
  };
}

/** Project review settings (`projects` columns, safe defaults if absent). */
async function projectReviewSettings(
  projectId: string
): Promise<{ reviewEnabled: boolean; skipOverBudget: boolean; ownerId: string | null }> {
  const service = getServiceClient();
  const { data } = await service
    .from("projects")
    .select("feedback_review_enabled, feedback_review_skip_over_budget, owner_id")
    .eq("id", projectId)
    .maybeSingle();
  return {
    reviewEnabled: (data?.feedback_review_enabled as boolean | undefined) ?? true,
    skipOverBudget:
      (data?.feedback_review_skip_over_budget as boolean | undefined) ?? false,
    ownerId: (data?.owner_id as string | null | undefined) ?? null,
  };
}

/**
 * Whether the project owner, who pays for the review, has the AI it runs on
 * (MIN-851): the LLM verdict and the embedding the duplicate search needs. On
 * minddy Cloud and on an instance that shares its AI this is always true. On
 * an instance without shared AI, an owner with no key of their own has none,
 * and every review call would fail: the review is then off, whatever the
 * project setting says. An unknown owner or a failed read keeps the review,
 * as the budget check does.
 */
async function ownerHasReviewAi(ownerId: string | null): Promise<boolean> {
  if (!ownerId) return true;
  try {
    const [llm, embedding] = await Promise.all([
      hasAi(ownerId, "llm"),
      hasAi(ownerId, "embedding"),
    ]);
    return llm && embedding;
  } catch {
    console.error("[feedback-review] ai_availability_unreadable");
    return true;
  }
}

/**
 * Is the review armed for this project? The owner's setting decides, and the
 * owner must have AI for it. When it is not, retaining pending posts would
 * make no sense — no one will come to publish them: the creation publishes
 * them immediately (see `createFeedbackPost`).
 */
export async function isFeedbackReviewEnabled(projectId: string): Promise<boolean> {
  const project = await projectReviewSettings(projectId);
  return project.reviewEnabled && (await ownerHasReviewAi(project.ownerId));
}

interface ProjectReviewMode {
  mode: FeedbackReviewMode;
  /** False when the owner has no AI for the review (MIN-851). */
  ownerHasAi: boolean;
}

/**
 * What we do with a post to be reviewed, project settings, owner AI and owner
 * budget included. See `resolveFeedbackReviewMode` for the truth table; an
 * owner without AI counts as a disarmed review.
 */
async function reviewModeForProject(projectId: string): Promise<ProjectReviewMode> {
  const [project, hasBudget] = await Promise.all([
    projectReviewSettings(projectId),
    ownerHasUsageBudget(projectId, "feedback", "feedback_analysis_model"),
  ]);
  const ownerHasAi = await ownerHasReviewAi(project.ownerId);
  return {
    mode: resolveFeedbackReviewMode({
      reviewEnabled: project.reviewEnabled && ownerHasAi,
      hasBudget,
      skipOverBudget: project.skipOverBudget,
    }),
    ownerHasAi,
  };
}

/**
 * Publication without review: the post is published as is, neither categorized nor moderated. On
 * sets the two completion markers so that it does not return to the queue
 * — re-arming the magazine (or recharging its budget) does not trigger a surprise retroactive pass
 * on the entire history.
 */
async function publishWithoutReview(postId: string): Promise<void> {
  const service = getServiceClient();
  const now = new Date().toISOString();
  const { data: fresh } = await service
    .from("feedback_posts")
    .select("id, project_id, source, review_state, status")
    .is("deleted_at", null)
    .eq("id", postId)
    .maybeSingle();
  if (!fresh) return;
  const updates: Record<string, unknown> = {
    analyzed_at: now,
    classified_at: now,
    analysis_claimed_at: null,
  };
  // Only a pending post is promoted: a team decision (published / discarded
  // by hand) is authentic, as everywhere else in the magazine.
  if (fresh.review_state === "pending") updates.review_state = "published";
  const { data: updated, error } = await service
    .from("feedback_posts")
    .update(updates)
    .is("deleted_at", null)
    .eq("id", postId)
    .is("merged_into_id", null)
    .select("id, project_id, source, review_state, status")
    .maybeSingle();
  if (error) {
    console.error("[feedback-review] publish_without_review_failed");
    return;
  }
  if (updated) {
    await notifyFeedbackTransition(
      service,
      fresh as FeedbackNotificationPost,
      updated as FeedbackNotificationPost
    );
  }
}

/** Batch pass (hourly cron): catches up with anything the immediate review missed. */
export async function runFeedbackReview(): Promise<ReviewReport> {
  const report = emptyReport();
  const settings = await loadSettings();

  const service = getServiceClient();
  const { data: claimed, error } = await service.rpc("claim_feedback_posts_for_review", {
    p_limit: settings.batchSize,
  });
  if (error) {
    console.error("[feedback-review] claim_failed");
    return report;
  }

  // Only one mode resolution per project in the batch (budget + mode settings
  // owner): it's two readings, no need to redo them for each post.
  const modeByProject = new Map<string, ProjectReviewMode>();
  const modeFor = async (projectId: string): Promise<ProjectReviewMode> => {
    let resolved = modeByProject.get(projectId);
    if (resolved === undefined) {
      resolved = await reviewModeForProject(projectId);
      modeByProject.set(projectId, resolved);
    }
    return resolved;
  };

  for (const stored of (claimed ?? []) as Record<string, unknown>[]) {
    const post = (typeof stored.encryption_version === "number" && stored.encryption_version > 0
      ? await decodeFeedbackPost(stored) : stored) as unknown as ClaimedPost;
    const { mode } = await modeFor(post.project_id);

    if (mode === "hold") continue; // budget exhausted, no switch requested
    if (mode === "publish") {
      // Disarmed review, or exhausted budget with requested switch: we release the
      // post rather than leaving it waiting indefinitely.
      await publishWithoutReview(post.id);
      report.posts_published_unreviewed += 1;
      continue;
    }

    await runOne(post, settings, report);
  }

  await releaseExhaustedPostsWithoutAi(settings.batchSize, modeFor, report);
  return report;
}

/**
 * How many abandoned pending posts one pass reads to find those of owners
 * without AI. Only two plain columns: a wide window costs little, and it keeps
 * the abandoned posts of owners WITH AI (left to the team) from hiding them.
 */
const EXHAUSTED_SCAN_LIMIT = 200;

/**
 * Releases the posts an owner without AI (MIN-851) left pending: before the
 * review checked the owner's AI, each attempt failed, and after 3 failures the
 * claim no longer selects the post. With no AI to review it, nobody would
 * ever publish it, so it is published as if the review were off. The posts of
 * an owner who has AI stay in the team's queue, as before.
 */
async function releaseExhaustedPostsWithoutAi(
  batchSize: number,
  modeFor: (projectId: string) => Promise<ProjectReviewMode>,
  report: ReviewReport
): Promise<void> {
  const service = getServiceClient();
  const { data, error } = await service
    .from("feedback_posts")
    .select("id, project_id")
    .is("deleted_at", null)
    .is("merged_into_id", null)
    .is("analyzed_at", null)
    .eq("review_state", "pending")
    .gte("analysis_failures", 3)
    .order("created_at")
    .limit(EXHAUSTED_SCAN_LIMIT);
  if (error) {
    console.error("[feedback-review] exhausted_scan_failed");
    return;
  }
  let released = 0;
  for (const row of (data ?? []) as { id: string; project_id: string }[]) {
    if (released >= batchSize) return;
    if ((await modeFor(row.project_id)).ownerHasAi) continue;
    await publishWithoutReview(row.id);
    report.posts_published_unreviewed += 1;
    released += 1;
  }
}

/**
 * Review of a single post, triggered just after its submission (`after()`). Set
 * the same lease as the cron so that the two do not step on each other; sort
 * silently if another run has already taken the post or if it is already reviewed.
 */
export async function reviewFeedbackPost(
  postId: string,
  projectId: string
): Promise<ReviewReport> {
  const report = emptyReport();
  const settings = await loadSettings();

  // Mode BEFORE the claim: a post that we are not going to review should not be seen
  // set a lease of 15 min — otherwise the recovery by the cron would be delayed
  // especially after the return of the budget.
  const { mode } = await reviewModeForProject(projectId);
  if (mode === "hold") return report;
  if (mode === "publish") {
    await publishWithoutReview(postId);
    report.posts_published_unreviewed += 1;
    return report;
  }

  const service = getServiceClient();
  // Same claim as the cron, targeted on a post: no double processing, no recovery
  // from a post already reviewed.
  const { data, error } = await service.rpc("claim_feedback_post_for_review", {
    p_post: postId,
  });
  if (error) {
    console.error("[feedback-review] inline_claim_failed");
    return report;
  }
  const stored = ((data ?? []) as Record<string, unknown>[])[0];
  const post = stored ? (typeof stored.encryption_version === "number" && stored.encryption_version > 0
    ? await decodeFeedbackPost(stored) : stored) as unknown as ClaimedPost : null;
  if (!post) return report;

  await runOne(post, settings, report);
  return report;
}

async function runOne(
  post: ClaimedPost,
  settings: ReviewSettings,
  report: ReviewReport
): Promise<void> {
  try {
    const ok = await reviewOne(post, settings, report);
    if (!ok) {
      report.failures += 1;
      await bumpFailure(post.id, post.analysis_failures);
    }
  } catch {
    console.error("[feedback-review] post_failed");
    report.failures += 1;
    await bumpFailure(post.id, post.analysis_failures);
  }
}

function parseFloatOr(value: string | null | undefined, fallback: number): number {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function bumpFailure(id: string, currentFailures: number): Promise<void> {
  // The lease (analysis_claimed_at) remains set: the retry waits for the next run
  // hourly. At 3 failures, the claim no longer selects the line — the post remains
  // on hold and the team sees it in “See You Again”.
  const service = getServiceClient();
  await service
    .from("feedback_posts")
    .update({ analysis_failures: currentFailures + 1 })
    .is("deleted_at", null)
    .eq("id", id);
}

/** Forbidden pairs (undo / rejected suggestions), in both directions. */
async function fetchRejectedPairIds(itemId: string): Promise<Set<string>> {
  const service = getServiceClient();
  const [asDup, asCanonical] = await Promise.all([
    service.from("feedback_merge_rejections").select("canonical_id").eq("dup_id", itemId),
    service.from("feedback_merge_rejections").select("dup_id").eq("canonical_id", itemId),
  ]);
  return new Set([
    ...(asDup.data ?? []).map((r) => r.canonical_id as string),
    ...(asCanonical.data ?? []).map((r) => r.dup_id as string),
  ]);
}

/**
 * Rejects merge candidates classified as spam: absorbing a real return in a
 * post rejected by moderation would bury it behind an invisible tombstone.
 */
async function dropSpamCandidates(candidates: MatchedPost[]): Promise<MatchedPost[]> {
  if (candidates.length === 0) return candidates;
  const service = getServiceClient();
  const { data } = await service
    .from("feedback_posts")
    .select("id")
    .is("deleted_at", null)
    .in("id", candidates.map((c) => c.id))
    .eq("status", "spam");
  const spam = new Set((data ?? []).map((r) => r.id as string));
  return spam.size === 0 ? candidates : candidates.filter((c) => !spam.has(c.id));
}

interface ProjectCategory {
  id: string;
  name: string;
}

/**
 * What one review verdict adds to the pure policy's input: the language and
 * translation FINDINGS, which only the LLM pass produces (a decision model
 * generates no text — MIN-565). A decision-model short-circuit carries nulls, and the update block
 * writes them as "no translation", like any pass that read no translatable
 * content.
 */
interface ReviewPassVerdict extends FeedbackReviewVerdict {
  sourceLanguage: FeedbackLanguage | null;
  translation: {
    title: string;
    body: string | null;
    language: FeedbackLanguage;
  } | null;
}

/**
 * Everything `reviewOne` decides on, assembled once (MIN-565): the decision
 * spec the decision-model filter consumes — built pure by `buildFeedbackReviewSpec` on
 * the SAME post, candidates and categories the LLM pass reads — plus the
 * context pieces the pass and the application still need afterwards.
 * `null` = the embedding could not be produced, the post fails closed.
 */
interface PreparedReview {
  spec: DecisionSpec;
  candidates: MatchedPost[];
  categories: ProjectCategory[];
  translation: FeedbackTranslationSettings;
  lookForDuplicates: boolean;
}

/**
 * The context of one review: embedding (recomputed when the submission could
 * not calculate it or another model did), kNN neighbors, project categories,
 * translation settings — the same inputs `reviewOne` has always gathered,
 * arranged once and handed to both engines through the spec.
 */
async function prepareFeedbackReview(
  post: ClaimedPost
): Promise<PreparedReview | null> {
  const service = getServiceClient();

  const stored = parseStoredEmbedding(post.embedding);
  const version = post.embedding_version;
  const current = stored && version ? await currentFeedbackVersion(post.project_id) : null;
  let embedding = stored && version && (current === null || current === version)
    ? { vector: stored, version }
    : null;
  if (!embedding) {
    embedding = await embedText(
      feedbackEmbeddingText(post.submitted_title, post.submitted_body),
      // Background pass (cron): no trigger, the owner pays (MIN-131).
      { record: { billTo: { projectOwner: post.project_id }, projectId: post.project_id } }
    );
    if (!embedding) return null;
    const saved = await saveFeedbackPostContent(service, post.id, post.project_id,
      feedbackEmbeddingColumns(embedding));
    if (saved.error || !saved.data) return null;
  }

  // A post already deduplicated (marker before MIN-87) does not go through the
  // search for duplicates: we would only re-propose a merger that has already been decided.
  const lookForDuplicates = post.analyzed_at === null;

  const [rejectedPairs, catRows, translation] = await Promise.all([
    lookForDuplicates ? fetchRejectedPairIds(post.id) : Promise.resolve(new Set<string>()),
    categoryStore(service).select("id, name").eq("project_id", post.project_id),
    projectTranslationSettings(post.project_id),
  ]);
  if (catRows.error) throw new Error("Unable to read feedback review categories");

  let candidates: MatchedPost[] = [];
  if (lookForDuplicates) {
    const matched = await matchFeedbackPosts({
      projectId: post.project_id,
      embedding,
      exclude: post.id,
      objectiveId: post.objective_id ?? null,
      limit: KNN_CANDIDATES,
      refresh: "await",
    });
    const floor = similarityFloors(embedding.version).feedbackDuplicate;
    candidates = await dropSpamCandidates(
      matched.filter(
        (c) => c.similarity >= floor && !rejectedPairs.has(c.id)
      )
    );
  }

  const categories = ((catRows.data ?? []) as { id: string; name: string }[]).map((c) => ({
    id: c.id,
    name: c.name,
  })) as ProjectCategory[];

  const spec = buildFeedbackReviewSpec({
    post: { title: post.submitted_title, body: post.submitted_body },
    candidates,
    categories,
    translation,
  });

  return { spec, candidates, categories, translation, lookForDuplicates };
}

/**
 * A decision-model outcome replayed as the verdict the pure policy consumes —
 * the adapter that keeps `decideFeedbackReview` engine-agnostic. `parseDecisionAnswers`
 * already validated every value against the spec, so this only unwraps: the
 * "none" sentinels fold to null, the duplicate certainty is the choice's
 * calibrated probability, and the reason stays empty — a decision model produces no text.
 */
export function feedbackVerdictFromAnswers(
  answers: DecisionAnswers
): FeedbackReviewVerdict {
  const kind = answers["sensitivity_kind"]?.value;
  const duplicate = answers["duplicate_of"];
  const categoryAnswer = answers["category_ids"]?.value;
  return {
    duplicateOf:
      typeof duplicate?.value === "string" && duplicate.value !== SMART_FILL_NONE
        ? duplicate.value
        : null,
    confidence: duplicate ? clamp01(duplicate.probability ?? duplicate.confidence) : 0,
    categoryIds: Array.isArray(categoryAnswer)
      ? categoryAnswer.filter((id): id is string => typeof id === "string")
      : [],
    isJunk: answers["is_junk"]?.value === true,
    isSensitive: answers["is_sensitive"]?.value === true,
    sensitivityKind:
      typeof kind === "string" && kind !== SMART_FILL_NONE
        ? normalizeSensitivityKind(kind)
        : null,
    reason: null,
  };
}

/**
 * The ONLY shape the decision-model filter may settle on its own: nothing to moderate,
 * nothing to protect, no duplicate — the case the policy resolves with
 * "categorize and publish" anyway. Every other decision-model verdict (junk, sensitive,
 * a suspected duplicate) hands the post to the full LLM pass: a moderation
 * decision from the classifier alone never auto-acts (MIN-565).
 */
export function isCleanFeedbackVerdict(verdict: FeedbackReviewVerdict): boolean {
  return !verdict.isJunk && !verdict.isSensitive && verdict.duplicateOf === null;
}

/**
 * The two-stage verdict (MIN-565): the decision model first, and only a CLEAN
 * answer at a confidence above the floor skips the LLM; everything else —
 * sensitive, junk, a suspected duplicate, low confidence, the model unavailable or switched
 * off — goes to the full LLM pass, which re-decides and translates.
 * `null` = both engines failed, the post fails closed to human review.
 */
async function reviewVerdictFor(
  post: ClaimedPost,
  settings: ReviewSettings,
  prepared: PreparedReview
): Promise<ReviewPassVerdict | null> {
  // One decision = one ledger run, whoever answers — the runner's contract,
  // replayed here because the feedback's LLM fallback is its own richer pass.
  const runId = newRunId();
  const decisions = await loadDecisionModelSettings();
  // The LLM-first switch (MIN-567) applies to this bespoke flow too: a use
  // case listed in `jev_llm_first` skips the decision-model stage entirely —
  // the review is structurally bad at it, the operator said so, config only.
  const modelStageRan = !decisions.llmFirstUseCases.includes("feedback_review");
  if (modelStageRan) {
    const result = await runModelDecision(prepared.spec, {
      runId,
      seq: 0,
      // The review is authorized by the owner's budget (reviewModeForProject):
      // it is to him that BOTH stages bill themselves, explicitly (MIN-131).
      billTo: { projectOwner: post.project_id },
      projectId: post.project_id,
    });
    if (result) {
      const confidence = decisionConfidence(prepared.spec, result.answers);
      const candidate = feedbackVerdictFromAnswers(result.answers);
      if (confidence >= decisions.confidenceFloor && isCleanFeedbackVerdict(candidate)) {
        // The decision model decided nothing the policy needs text for: the post publishes
        // as submitted, its translation columns untouched except by the
        // uniform write below (a claimed post never carries a translation
        // yet — the claim excludes reviewed posts).
        return { ...candidate, sourceLanguage: null, translation: null };
      }
    }
  }

  return reviewWithLlm(settings.model, post, prepared, {
    runId,
    seq: modelStageRan ? 1 : 0,
  });
}

async function reviewOne(
  post: ClaimedPost,
  settings: ReviewSettings,
  report: ReviewReport
): Promise<boolean> {
  const prepared = await prepareFeedbackReview(post);
  if (!prepared) return false;

  const verdict = await reviewVerdictFor(post, settings, prepared);
  if (!verdict) return false;

  const { translation, lookForDuplicates } = prepared;
  const service = getServiceClient();

  // Race guard: the team was able to merge/publish/reject the post during the call.
  const { data: fresh } = await service
    .from("feedback_posts")
    .select("id, objective_id, merged_into_id, is_public, status, review_state, analyzed_at, classified_at")
    .is("deleted_at", null)
    .eq("id", post.id)
    .maybeSingle();
  if (!fresh || fresh.merged_into_id !== null) return true;
  // A human changed the objective while review was running; retry from fresh context.
  if ((fresh.objective_id ?? null) !== (post.objective_id ?? null)) {
    if (post.analysis_claimed_at) {
      const { error } = await service.from("feedback_posts")
        .update({ analysis_claimed_at: null })
        .eq("id", post.id).eq("project_id", post.project_id)
        .eq("analysis_claimed_at", post.analysis_claimed_at)
        .is("merged_into_id", null).is("deleted_at", null);
      if (error) return false;
    }
    return true;
  }
  if (fresh.analyzed_at !== null && fresh.classified_at !== null) return true;

  const currentReviewState = fresh.review_state as FeedbackReviewState;
  const currentStatus = fresh.status as FeedbackPostStatus;
  const currentIsPublic = fresh.is_public as boolean;

  const decision = decideFeedbackReview({
    verdict,
    post: {
      source: post.source,
      isPublic: currentIsPublic,
      reviewState: currentReviewState,
      status: currentStatus,
    },
    autoThreshold: settings.autoThreshold,
    suggestFloor: settings.suggestFloor,
  });

  // ── Application, in policy order ─────────────────────────────
  if (decision.categoryIds.length > 0) {
    const res = await setFeedbackPostCategories({
      projectId: post.project_id,
      postId: post.id,
      categoryIds: decision.categoryIds,
    });
    if (res.ok && res.categoryIds.length > 0) report.posts_categorized += 1;
  }

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = {
    analyzed_at: now,
    classified_at: now,
    analysis_claimed_at: null,
    review_state: decision.reviewState,
    sensitivity: decision.sensitivity,
    moderation_reason: decision.moderationReason,
  };
  if (decision.markSpam) updates.status = "spam";
  // The language and translation are FINDINGS on the submitted text, not
  // moderation decisions: they do not go through `decideFeedbackReview`,
  // who would have nothing to say about it. We write them as the pass read them —
  // including `null`, which deletes a translation that has become irrelevant (the team has
  // added the language to its whitelist between two passes).
  if (verdict.sourceLanguage) updates.source_language = verdict.sourceLanguage;
  if (translation.enabled) {
    updates.translated_title = verdict.translation?.title ?? null;
    updates.translated_body = verdict.translation?.body ?? null;
    updates.translated_language = verdict.translation?.language ?? null;
  }
  // We only touch the suggestion if we have looked for duplicates - otherwise
  // we would erase the one that a previous pass had placed (post already analyzed
  // but not yet classified, case of lines before MIN-87).
  if (lookForDuplicates) {
    updates.suggested_merge_into_id = decision.suggestTargetId;
    updates.suggested_confidence = decision.suggestConfidence;
  }
  if (decision.forcePrivate) updates.is_public = false;

  const { data: updated, error: updError } = await saveFeedbackPostContent(
    service, post.id, post.project_id, updates);
  if (updError) {
    console.error("[feedback-review] update_failed");
    return false;
  }

  if (updated) {
    await notifyFeedbackTransition(
      service,
      {
        id: post.id,
        project_id: post.project_id,
        source: post.source,
        review_state: currentReviewState,
        status: currentStatus,
      },
      updated as unknown as FeedbackNotificationPost
    );
  }

  // Merge last: the post already has its moderation decision, so nothing
  // can no longer be absorbed without having been judged.
  if (decision.mergeTargetId) {
    const merged = await mergePosts({
      dupId: post.id,
      canonicalId: decision.mergeTargetId,
      performedBy: "ai",
      confidence: verdict.confidence,
    });
    if (merged.ok) {
      report.posts_merged += 1;
    } else if (!merged.error.includes("feedback_merge_objective_mismatch")) {
      // The PRC refused (state displaced under our feet) → we fall back on a
      // suggestion, which the team will decide.
      await service
        .from("feedback_posts")
        .update({
          suggested_merge_into_id: decision.mergeTargetId,
          suggested_confidence: verdict.confidence,
        })
        .is("deleted_at", null)
        .eq("id", post.id)
        .is("merged_into_id", null);
      report.posts_suggested += 1;
    }
  } else if (decision.suggestTargetId) {
    report.posts_suggested += 1;
  }

  // Activity thread: we only report notable moderation actions —
  // forced to private and classified as spam, attributed to Numo
  // (via_assistant). The “normal” publication of a verified post remains
  // silencieuse (pas de bruit).
  const eventUpdates: Record<string, unknown> = {};
  if (decision.forcePrivate) eventUpdates.is_public = false;
  if (decision.markSpam && currentStatus !== "spam") eventUpdates.status = "spam";
  if (Object.keys(eventUpdates).length > 0) {
    await emitFeedbackFieldChanges(service, {
      postId: post.id,
      actorId: null,
      before: { is_public: currentIsPublic, status: currentStatus },
      updates: eventUpdates,
      viaAssistant: true,
    });
  }

  if (decision.forcePrivate) report.posts_forced_private += 1;
  if (decision.markSpam) report.posts_rejected += 1;
  report.posts_reviewed += 1;
  return true;
}

// ── LLM (forced tool call, pattern smart-assign) ─────────────────────────────

async function reviewWithLlm(
  model: string,
  post: ClaimedPost,
  prepared: PreparedReview,
  ledger: { runId: string; seq?: number }
): Promise<ReviewPassVerdict | null> {
  const { spec, candidates, categories, translation } = prepared;
  // The prompt and the tool schema ride in the spec, built pure by the same
  // builder that briefed the decision model (`buildFeedbackReviewSpec`): both engines decide
  // on the exact same strings (MIN-562).
  const { toolName, systemPrompt, userMessage, parameters } = spec.llm;
  // The real ids the response is validated against below.
  const candidateIds = candidates.map((c) => c.id);
  const categoryIds = categories.map((c) => c.id);
  const wantsLanguage = translation.enabled;

  const args = await forcedToolCall(
    model,
    systemPrompt,
    userMessage,
    toolName,
    parameters,
    {
      xTitle: "Feedback Review (minddy)",
      logPrefix: "[feedback-review]",
      modelKey: "feedback_analysis_model",
      // The verdict shares the output with the post's translation: a reply
      // cut at the 1024 default returned nothing and the hourly batch paid
      // for it again, up to three times (MIN-1001). Only generated tokens are
      // billed, so the higher ceiling costs nothing on a short reply.
      maxTokens: 2_048,
      record: {
        feature: "feedback_classify",
        // Basic review: it is the owner's budget which authorizes it (line 164),
        // it is therefore to him that she invoices herself — explicitly (MIN-131).
        // Same run as the decision-model filter: a mixed decision reads as one gesture.
        runId: ledger.runId,
        seq: ledger.seq,
        billTo: { projectOwner: post.project_id },
        projectId: post.project_id,
      },
    }
  );
  if (!args) return null;

  const rawCategoryIds = Array.isArray(args.category_ids) ? args.category_ids : [];
  const validCategoryIds = rawCategoryIds.filter(
    (id): id is string => typeof id === "string" && categoryIds.includes(id)
  );
  const duplicateOf =
    typeof args.duplicate_of === "string" && candidateIds.includes(args.duplicate_of)
      ? args.duplicate_of
      : null;
  const reason =
    typeof args.reason === "string" && args.reason.trim()
      ? args.reason.trim().slice(0, 500)
      : null;

  // The language decides the translation, not the model: it renders a fact (in
  // what language is this text), politics draws a consequence from it. Without
  // this guard, an overzealous response — a French “translation” of a
  // already French text, because it contained three English words — would overwrite
  // the return of a paraphrase.
  const sourceLanguage = wantsLanguage ? normalizeLanguage(args.language) : null;
  const translate = shouldTranslateFeedback(translation, sourceLanguage);
  const text = (value: unknown, max: number): string | null => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed ? trimmed.slice(0, max) : null;
  };

  return {
    duplicateOf,
    confidence: clamp01(args.confidence),
    categoryIds: Array.from(new Set(validCategoryIds)),
    isJunk: args.is_junk === true,
    isSensitive: args.is_sensitive === true,
    sensitivityKind: args.is_sensitive === true ? normalizeSensitivityKind(args.sensitivity_kind) : null,
    reason,
    sourceLanguage,
    // An empty translated title is worthless: without it the interface toggle
    // has nothing to show, so no translation at all.
    translation:
      translate && text(args.translated_title, FEEDBACK_TITLE_MAX)
        ? {
            title: text(args.translated_title, FEEDBACK_TITLE_MAX)!,
            body: text(args.translated_body, FEEDBACK_BODY_MAX),
            language: translation.teamLanguage,
          }
        : null,
  };
}

function clamp01(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(1, Math.max(0, parsed));
}
