/**
 * The registry of AI ledger features: the single place that says which
 * features exist and how each one is billed, labelled, tiered and grouped.
 *
 * `AiFeature`, `BILLABLE_FEATURES`, the usage-bar segments, the history labels,
 * `FEATURE_TIERS` and the admin cost groups all derive from it. The SQL
 * `ai_usage_feature_check` constraint cannot: a feature added or retired here
 * needs a migration, and `lib/ai-features.test.ts` fails until the latest
 * constraint lists exactly the registry.
 *
 * Pure data and types, with no server imports: it is pulled into the client
 * dashboards and into the agent VM bundle (`lib/server/ai-usage-shape.ts`).
 */
import type { AiTaskTier, LlmCallKey } from "@/lib/ai-router";
import type { MessageKey } from "@/lib/i18n-keys";

/** The families of the usage bar, in bar order (`USAGE_SEGMENTS`). */
export type UsageSegmentId = "routines" | "numo" | "dictation" | "feedback" | "automations";

/**
 * - `billable`: counted in the usage bar, listed in a segment.
 * - `user`: charged to a user and shown in their history, but outside the bar.
 * - `platform`: paid by the platform for visitors without an account.
 * - `retired`: no code writes it any more; old rows and the SQL constraint remain.
 */
type FeatureKind = "billable" | "user" | "platform" | "retired";

interface AiFeatureSpecBase {
  id: string;
  /** Tier fixed by the feature, recorded on its ledger rows (`FEATURE_TIERS`). */
  tier?: AiTaskTier;
  /** The text call type whose route fixes that tier; `lib/ai-features.test.ts` pairs them. */
  callKey?: LlmCallKey;
  /** Admin cost group of a feature that belongs to no segment. */
  adminGroup?: "automations" | "site";
  /** `false` when the admin Costs tab has no row label for it. */
  adminCosts?: false;
}

/**
 * A `billable` feature must name its usage-bar segment and its history label,
 * and a `user` feature its label: without them it would silently drop out of
 * the bar or show a fallback label.
 */
type AiFeatureSpec =
  | (AiFeatureSpecBase & { kind: "billable"; segment: UsageSegmentId; label: MessageKey<"Billing"> })
  | (AiFeatureSpecBase & { kind: "user"; label: MessageKey<"Billing"> })
  | (AiFeatureSpecBase & { kind: Exclude<FeatureKind, "billable" | "user"> });

export const AI_FEATURE_SPECS = [
  { id: "numo_chat", kind: "billable", segment: "numo", label: "historyFeatureNumoChat" },
  { id: "numo_comment", kind: "billable", segment: "numo", label: "historyFeatureNumoComment" },
  { id: "dictation", kind: "billable", segment: "dictation", label: "historyFeatureDictation" },
  { id: "transcription", kind: "billable", segment: "dictation", label: "historyFeatureTranscription" },
  {
    id: "smart_assign", kind: "billable", segment: "automations", label: "historyFeatureSmartAssign",
    tier: "light", callKey: "smart_assign_model",
  },
  // Smart Fill (MIN-260): its own feature next to `smart_assign`, so their costs read separately.
  {
    id: "smart_fill", kind: "billable", segment: "automations", label: "historyFeatureSmartFill",
    tier: "light", callKey: "smart_fill_model",
  },
  { id: "feedback_classify", kind: "billable", segment: "feedback", label: "historyFeatureFeedbackClassify", tier: "standard" },
  {
    id: "feedback_analyze", kind: "billable", segment: "feedback", label: "historyFeatureFeedbackAnalyze",
    tier: "standard", callKey: "feedback_analysis_model",
  },
  // Dictated feedback (listen, clean up, store) written under one run id.
  { id: "feedback_voice", kind: "billable", segment: "feedback", label: "historyFeatureFeedbackVoice" },
  { id: "embedding", kind: "billable", segment: "feedback", label: "historyFeatureEmbedding" },
  {
    id: "web_search", kind: "billable", segment: "numo", label: "historyFeatureWebSearch",
    tier: "standard", callKey: "web_search_model",
  },
  // A routine occurrence (MIN-185): the same Numo calls as `numo_chat`, on its own line.
  { id: "routine_code", kind: "billable", segment: "routines", label: "historyFeatureRoutineCode" },
  // The decision model's calls (MIN-561, MIN-694); the id is historical.
  { id: "jev_decision", kind: "billable", segment: "automations", label: "historyFeatureJevDecision" },
  // Smart Triage (MIN-566): the LLM scoring pass of a column reorder.
  { id: "smart_triage", kind: "billable", segment: "automations", label: "historyFeatureSmartTriage", tier: "light", adminCosts: false },
  // The shadow replay of a sampled decision (MIN-567), kept apart so the sampling cost stays readable.
  { id: "jev_shadow", kind: "billable", segment: "automations", label: "historyFeatureJevShadow" },
  // Smart Fill relations (MIN-717): issue indexing and the relation decision's LLM fallback.
  { id: "issue_embedding", kind: "billable", segment: "automations", label: "historyFeatureIssueEmbedding" },
  {
    id: "issue_relation", kind: "billable", segment: "automations", label: "historyFeatureIssueRelation",
    tier: "light", callKey: "issue_relation_model",
  },
  // Issue search by meaning (MIN-718): the query embeddings of the pickers.
  { id: "issue_search", kind: "billable", segment: "automations", label: "historyFeatureIssueSearch" },
  // Background Numo (MIN-928): the LLM fallback of the wake decision.
  {
    id: "numo_wake", kind: "billable", segment: "numo", label: "historyFeatureNumoWake",
    tier: "light", callKey: "numo_wake_model",
  },
  // Numo's word on the home page (MIN-930).
  {
    id: "numo_home_brief", kind: "billable", segment: "numo", label: "historyFeatureNumoHomeBrief",
    tier: "light", callKey: "home_brief_model",
  },
  // The merge commit message written when a member merges a pull request from minddy (MIN-1001).
  {
    id: "merge_message", kind: "billable", segment: "automations", label: "historyFeatureMergeMessage",
    tier: "light", callKey: "merge_message_model",
  },
  // The Auto router's classification of a Numo request (MIN-1097).
  { id: "ai_routing", kind: "billable", segment: "numo", label: "historyFeatureAiRouting" },
  // CSV import column mapping (MIN-98), charged to the importer.
  {
    id: "import_map", kind: "user", label: "historyFeatureImportMap",
    tier: "standard", callKey: "import_map_model", adminGroup: "automations",
  },
  // Breaking a brief into objectives and tickets (MIN-172).
  {
    id: "brief_split", kind: "user", label: "historyFeatureBriefSplit",
    tier: "complex", callKey: "brief_model", adminGroup: "automations",
  },
  // Landing dictation demo (MIN-150): its three calls share one run id.
  { id: "landing_demo", kind: "platform", adminGroup: "site" },
  // FAQ ask box (MIN-590), billed to the platform.
  { id: "faq_ask", kind: "platform", tier: "standard", callKey: "faq_ask_model", adminGroup: "site" },
  { id: "agent_code", kind: "retired" },
  { id: "sandbox_compute", kind: "retired" },
  { id: "pr_review", kind: "retired" },
  { id: "routine_compute", kind: "retired" },
] as const satisfies readonly AiFeatureSpec[];

type Spec = (typeof AI_FEATURE_SPECS)[number];
type SpecOfKind<K extends FeatureKind> = Extract<Spec, { kind: K }>;

/** The types of AI calls tracked: every feature code writes. */
export type AiFeature = Exclude<Spec, { kind: "retired" }>["id"];
export type BillableFeature = SpecOfKind<"billable">["id"];
export type UserBilledInternalFeature = SpecOfKind<"user">["id"];

function idsOfKind<K extends FeatureKind>(kind: K): SpecOfKind<K>["id"][] {
  return AI_FEATURE_SPECS.filter((spec) => spec.kind === kind).map((spec) => spec.id) as SpecOfKind<K>["id"][];
}

/** The ledger features the usage bar counts. */
export const BILLABLE_FEATURES: BillableFeature[] = idsOfKind("billable");

/** Billable features of one usage-bar segment, in registry order. */
export function featuresOfSegment(segment: UsageSegmentId): BillableFeature[] {
  return AI_FEATURE_SPECS.filter(
    (spec): spec is Extract<Spec, { kind: "billable" }> => spec.kind === "billable" && spec.segment === segment,
  ).map((spec) => spec.id);
}

/** Charged to a user and shown in their history, outside the usage bar. */
export const USER_BILLED_INTERNAL_FEATURES: UserBilledInternalFeature[] = idsOfKind("user");

/** Every feature id a ledger row may hold, retired ones included: the SQL constraint's list. */
export const LEDGER_FEATURE_IDS: string[] = AI_FEATURE_SPECS.map((spec) => spec.id);

/** Label keys of the features the user history names. */
export const FEATURE_LABEL_KEYS = Object.fromEntries(
  AI_FEATURE_SPECS.flatMap((spec) => ("label" in spec ? [[spec.id, spec.label]] : [])),
) as Record<BillableFeature | UserBilledInternalFeature, MessageKey<"Billing">>;

/** The fixed task tier of a feature whose text calls all share one. */
export const FEATURE_TIER_BY_ID: Readonly<Record<string, AiTaskTier>> = Object.fromEntries(
  AI_FEATURE_SPECS.flatMap((spec) => ("tier" in spec ? [[spec.id, spec.tier]] : [])),
);

/** Feature and call type pairs whose tiers must agree (`lib/ai-features.test.ts`). */
export const FEATURE_CALL_KEYS: ReadonlyArray<{ feature: string; callKey: LlmCallKey; tier: AiTaskTier }> =
  AI_FEATURE_SPECS.flatMap((spec) =>
    "callKey" in spec && "tier" in spec ? [{ feature: spec.id, callKey: spec.callKey, tier: spec.tier }] : [],
  );

/** Admin cost group of a feature outside every usage segment. */
export const ADMIN_EXTRA_COST_GROUPS: Readonly<Record<string, "automations" | "site">> = Object.fromEntries(
  AI_FEATURE_SPECS.flatMap((spec) => ("adminGroup" in spec ? [[spec.id, spec.adminGroup]] : [])),
);

/** Features with a row label in the admin Costs tab. */
export const ADMIN_COST_FEATURES: string[] = AI_FEATURE_SPECS.filter(
  (spec) => !("adminCosts" in spec),
).map((spec) => spec.id);
