/**
 * Pure builders of the decision layer (MIN-562): each use case assembles its
 * `DecisionSpec` here — the dense structured state (System One style) plus
 * the typed questions — from data the caller already holds.
 *
 * Nothing in this module touches the base or the network: the caller fetches
 * (categories, members, kNN candidates…), the builder arranges. The option
 * values are ALWAYS real ids or real enum values — the engines may pick a
 * wrong one, they can never invent one — and the lists are capped to the
 * same ceilings the LLM prompts use, so both engines see the same world.
 */

import "server-only";

import {
  ISSUE_EFFORTS,
  ISSUE_PRIORITIES,
} from "@/lib/issue-validation";
import type { FeedbackSensitivityKind } from "@/lib/feedback/types";
import { FEEDBACK_SENSITIVITY_KINDS } from "@/lib/feedback/types";
import type { FeedbackTranslationSettings } from "@/lib/feedback/translation-policy";
import {
  buildFeedbackReviewPrompt,
  FEEDBACK_REVIEW_BODY_TRUNCATE,
  type FeedbackReviewPromptCandidate,
} from "@/lib/feedback/review-prompt";
import {
  buildSmartFillPrompt,
  buildSmartFillUserMessage,
  fillParameters,
  MAX_CATEGORIES_PER_ISSUE,
  MAX_CONTEXT_ITEMS,
  MAX_DESCRIPTION_CHARS,
  MAX_TITLE_CHARS,
  SMART_FILL_NONE,
  type SmartFillContext,
} from "@/lib/server/smart-fill";
import {
  buildSmartAssignMemberLines,
  buildSmartAssignSystemPrompt,
  buildSmartAssignUserMessage,
  smartAssignHintGuidance,
  smartAssignParameters,
  type SmartAssignMember,
  type SmartAssignMemberHints,
} from "@/lib/server/smart-assign";
import type { SmartFillMention } from "@/lib/server/smart-fill-mentions";
import { toNamed } from "@/lib/server/auth-users";
import { displayName } from "@/lib/display-name";
import type { User } from "@supabase/supabase-js";
import type { DecisionOption, DecisionQuestion, DecisionSpec } from "@/lib/server/decisions/types";
import {
  aiInstructionQuestionSuffix,
  normalizeAiInstruction,
  type AiInstructions,
} from "@/lib/ai-instructions";

/**
 * MODULE-LEVEL RULE — the reason `NO_OBJECTIVE`/`NO_EFFORT` below are built
 * INLINE instead of as module constants.
 *
 * The LLM recipes live in the use-case modules (`smart-fill.ts`,
 * `smart-assign.ts`), the spec builders live here, so the imports are mutual.
 * A module-level binding of THIS file that reads a use-case module's export
 * (e.g. `SMART_FILL_NONE`) evaluates while that module is still initializing:
 * a TDZ crash at import time in production bundles — the Next build dies on
 * it during page-data collection — that vitest never reproduces (Vite's SSR
 * transform resolves the cycle differently). Everything of the other side is
 * therefore read lazily, inside the builders' function bodies.
 */

function choiceOptions(entries: { value: string; label: string }[]): DecisionOption[] {
  return entries.map((e) => ({ value: e.value, label: e.label }));
}

/**
 * The owner's instructions a use case reads (MIN-988), as the structured
 * state carries them: only the use cases passed, only those with a text, and
 * no key at all when there is none, so the state of a project without
 * instructions is exactly what it was.
 *
 * An instruction reaches both engines as text to weigh. It never touches the
 * option lists or the tool schema: the answers an engine may give, and the
 * sanitizer they go through, are the same with or without it.
 */
function instructionState(
  instructions: AiInstructions | undefined,
  useCases: readonly (keyof AiInstructions)[],
): { project_instructions?: AiInstructions } {
  const kept: AiInstructions = {};
  for (const useCase of useCases) {
    const text = normalizeAiInstruction(instructions?.[useCase]);
    if (text) kept[useCase] = text;
  }
  return Object.keys(kept).length > 0 ? { project_instructions: kept } : {};
}

/** The mentioned records as the structured state carries them (MIN-1350). */
function mentionState(mentions: readonly SmartFillMention[]): { mentioned_records?: SmartFillMention[] } {
  return mentions.length > 0 ? { mentioned_records: [...mentions] } : {};
}

function truncate(text: string | null | undefined, max: number): string | null {
  const trimmed = text?.trim() || null;
  return trimmed ? trimmed.slice(0, max) : null;
}

/**
 * SMART FILL — what a new ticket IS, deduced from its title and description.
 *
 * The state is the same world the LLM prompt paints (project name, issue,
 * categories, open objectives) in structured form; the questions are the
 * four fields of `fill_issue`, keyed exactly like the tool arguments so the
 * answers feed `sanitizeSmartFill` whichever engine produced them.
 *
 * `instructions` are the owner's (MIN-988): `properties` goes to the
 * priority, effort and category questions, `objectives` to the objective
 * question, and both to the LLM pass's prompt.
 *
 * `mentions` are the records the description mentions (MIN-1350), given to
 * both engines beside the text; the key is absent when there is none.
 */
export function buildSmartFillSpec(input: {
  projectName: string;
  title: string;
  description: string | null;
  mentions?: readonly SmartFillMention[];
  ctx: SmartFillContext;
  instructions?: AiInstructions;
}): DecisionSpec {
  const { projectName, title, description, mentions = [], ctx, instructions } = input;
  // The decision model has no system prompt: the question is where it reads
  // the instruction, like the hint rule of Smart Assign.
  const forProperties = aiInstructionQuestionSuffix(instructions?.properties);
  const forObjective = aiInstructionQuestionSuffix(instructions?.objectives);
  const questions: DecisionQuestion[] = [
    {
      key: "priority",
      kind: "single_choice",
      label: `How urgent does this issue read?${forProperties}`,
      options: choiceOptions(ISSUE_PRIORITIES.map((p) => ({ value: p, label: p }))),
    },
    {
      key: "effort",
      kind: "single_choice",
      label: `What is the t-shirt size of the work described?${forProperties}`,
      options: [
        ...choiceOptions(ISSUE_EFFORTS.map((e) => ({ value: e, label: e }))),
        {
          value: SMART_FILL_NONE,
          label: "Nothing estimable",
          description: "The text describes nothing sizable — a question, a note.",
        },
      ],
    },
  ];
  // A question with no option teaches nothing and fails the spec validation
  // (`validateDecisionSpec` refuses an empty choice): with no category to
  // classify into, the question is simply not asked — the patch carries no
  // category field, exactly like an LLM answering an empty array. The other
  // three questions always have an option (the enums, the "none" sentinels).
  if (ctx.categories.length > 0) {
    questions.push({
      key: "category_ids",
      kind: "multi_choice",
      label: `Which of this project's categories does the issue belong to?${forProperties}`,
      options: choiceOptions(
        ctx.categories.slice(0, MAX_CONTEXT_ITEMS).map((c) => ({ value: c.id, label: c.name }))
      ),
      maxSelections: Math.min(MAX_CATEGORIES_PER_ISSUE, ctx.categories.length),
    });
  }
  questions.push({
    key: "objective_id",
    kind: "single_choice",
    label: `Which objective does the issue plainly belong to?${forObjective}`,
    options: [
      ...choiceOptions(
        ctx.objectives.slice(0, MAX_CONTEXT_ITEMS).map((o) => ({ value: o.id, label: o.name }))
      ),
      {
        value: SMART_FILL_NONE,
        label: "No objective",
        description: "No objective of this project fits this issue.",
      },
    ],
  });
  return {
    useCase: "smart_fill",
    state: {
      project: projectName,
      issue: {
        title: truncate(title, MAX_TITLE_CHARS),
        description: truncate(description, MAX_DESCRIPTION_CHARS),
        ...mentionState(mentions),
      },
      categories: ctx.categories.slice(0, MAX_CONTEXT_ITEMS),
      objectives: ctx.objectives.slice(0, MAX_CONTEXT_ITEMS),
      ...instructionState(instructions, ["properties", "objectives"]),
    },
    questions,
    // The existing pass: same tool schema, and the same prompt for a project
    // without instructions (MIN-562).
    llm: {
      toolName: "fill_issue",
      parameters: fillParameters(ctx),
      systemPrompt: buildSmartFillPrompt(projectName, ctx, instructions),
      userMessage: buildSmartFillUserMessage(title, description, mentions),
    },
  };
}

/**
 * SMART ASSIGN — who takes the ticket.
 *
 * The members arrive with their names already resolved and their owner mark
 * and rule attached (`SmartAssignMember`); the question offers exactly the
 * real member ids, like the `choose_assignee` enum does today.
 *
 * When the run read them, each member also carries workload and context
 * hints (MIN-957). Both engines get them: the decision model in the state,
 * with the weighing rule in its question, and the LLM pass in its prompt.
 */
export function buildSmartAssignSpec(input: {
  projectName: string;
  issue: {
    title: string;
    description: string | null;
    /** Category names of the issue, comma-joined, or an empty string. */
    categories: string;
    priority: string | null;
    effort: string | null;
  };
  /** The records the description mentions, readable by the whole project. */
  mentions?: readonly SmartFillMention[];
  members: SmartAssignMember[];
  /** The owner's general instruction (MIN-988), next to the member rules. */
  instruction?: string | null;
}): DecisionSpec {
  const { projectName, issue, mentions = [], members, instruction } = input;
  const hinted = members.some((m) => m.hints);
  const question = "Which team member is best suited to handle this issue?";
  const forAssign = aiInstructionQuestionSuffix(instruction);
  return {
    useCase: "smart_assign",
    state: {
      project: projectName,
      issue: {
        title: truncate(issue.title, MAX_TITLE_CHARS),
        description: truncate(issue.description, MAX_DESCRIPTION_CHARS),
        categories: issue.categories,
        priority: issue.priority,
        effort: issue.effort,
        ...mentionState(mentions),
      },
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        owner: m.owner,
        rule: m.rule?.trim() || null,
        ...(m.hints
          ? {
              open_issues: m.hints.openCount,
              open_effort_points: m.hints.openPoints,
              leads_objective: m.hints.leadsObjective,
              related_issues: m.hints.relatedCount,
              recent_category_issues: m.hints.recentCategoryCount,
            }
          : {}),
      })),
      ...instructionState({ assign: instruction ?? undefined }, ["assign"]),
    },
    questions: [
      {
        key: "user_id",
        kind: "single_choice",
        // The decision model has no system prompt: the question is where it
        // learns that the hints only break ties.
        label: `${
          hinted
            ? `${question} Each member has an assignment rule, a workload (open_issues, open_effort_points) and context marks (leads_objective, related_issues, recent_category_issues). ${smartAssignHintGuidance()}`
            : question
        }${forAssign}`,
        options: choiceOptions(members.map((m) => ({ value: m.id, label: m.name }))),
      },
    ],
    llm: {
      toolName: "choose_assignee",
      parameters: smartAssignParameters(members.map((m) => m.id)),
      systemPrompt: buildSmartAssignSystemPrompt(projectName, instruction),
      userMessage: buildSmartAssignUserMessage(issue, buildSmartAssignMemberLines(members), mentions),
    },
  };
}

/**
 * SMART ASSIGN — the spec, from the rows the caller fetched (`runSmartAssign`
 * in `lib/server/smart-assign.ts`): the team resolved from Supabase Auth
 * (`fetchAuthUsersById`), the issue's category names, the owner-written
 * rules. One member line per teammate (name, `[owner]` mark, raw rule), the
 * issue capped to the same ceilings as the LLM prompt — the assembly the
 * pre-decision pass used to build inline.
 *
 * The member order is the caller's (owner first, then members) and is what
 * both the structured state and the `user_id` option list keep — the
 * `choose_assignee` enum is rebuilt from the same list, so both engines see
 * the exact same electorate.
 */
export function prepareSmartAssign(input: {
  projectName: string;
  issue: {
    title: string;
    description: string | null;
    priority: string | null;
    effort: string | null;
  };
  /** The records the description mentions (MIN-1350), read by the caller. */
  mentions?: readonly SmartFillMention[];
  /** Owner first, then members — the caller's team, in claim order. */
  memberIds: string[];
  ownerId: string;
  /** Owner-written rules, keyed by member id (raw — trimmed downstream). */
  rules: Record<string, string>;
  /** Resolved accounts, from `fetchAuthUsersById(service, memberIds)`. */
  authUsers: Map<string, User>;
  /** The issue's category names, already resolved by the caller. */
  categoryNames: string[];
  /** Workload and context per member (MIN-957), or nothing when the caller
   * could not read them: the spec is then the rules-only one. */
  hints?: ReadonlyMap<string, SmartAssignMemberHints> | null;
  /** The owner's general instruction for Smart Assign (MIN-988). */
  instruction?: string | null;
}): DecisionSpec {
  const members: SmartAssignMember[] = input.memberIds.map((id) => {
    const hints = input.hints?.get(id);
    return {
      id,
      name: displayName(toNamed(input.authUsers.get(id))),
      owner: id === input.ownerId,
      rule: input.rules[id] ?? null,
      ...(hints ? { hints } : {}),
    };
  });
  return buildSmartAssignSpec({
    projectName: input.projectName,
    issue: {
      title: input.issue.title,
      description: input.issue.description,
      categories: input.categoryNames.join(", "),
      priority: input.issue.priority,
      effort: input.issue.effort,
    },
    mentions: input.mentions,
    members,
    instruction: input.instruction,
  });
}

/**
 * FEEDBACK AI REVIEW — what happens to a submitted post.
 *
 * The moderation verdicts (`is_junk`, `is_sensitive` + its kind), the
 * categories and the duplicate verdict are decisions; the language and the
 * translation are NOT part of the spec — they stay on the LLM pass
 * (MIN-565), which is why the LLM recipe here is the full existing schema
 * while the questions carry only the decisions.
 *
 * `duplicate_of` and `category_ids` are only asked when there is something
 * to compare against / classify into — a question whose only option is
 * "none" teaches the engines nothing.
 */
export function buildFeedbackReviewSpec(input: {
  post: { title: string; body: string };
  candidates: FeedbackReviewPromptCandidate[];
  categories: { id: string; name: string }[];
  translation: FeedbackTranslationSettings;
}): DecisionSpec {
  const { post, candidates, categories, translation } = input;
  const sensitivityOptions: DecisionOption[] = [
    ...choiceOptions(
      FEEDBACK_SENSITIVITY_KINDS.map((k: FeedbackSensitivityKind) => ({ value: k, label: k }))
    ),
    { value: SMART_FILL_NONE, label: "Not sensitive" },
  ];
  const questions: DecisionQuestion[] = [
    {
      key: "is_junk",
      kind: "boolean",
      label: "Is this post spam, gibberish, an empty test, an ad, or abuse with no real product signal?",
    },
    {
      key: "is_sensitive",
      kind: "boolean",
      label: "Could publishing this post publicly cause harm (security, personal data, legal)?",
    },
    {
      key: "sensitivity_kind",
      kind: "single_choice",
      label: "What kind of sensitivity applies, if the post is sensitive?",
      options: sensitivityOptions,
    },
  ];
  if (candidates.length > 0) {
    questions.push({
      key: "duplicate_of",
      kind: "single_choice",
      label: "Which candidate post expresses the SAME underlying need as this post?",
      options: [
        ...choiceOptions(candidates.map((c) => ({ value: c.id, label: c.title }))),
        { value: SMART_FILL_NONE, label: "No duplicate" },
      ],
    });
  }
  if (categories.length > 0) {
    questions.push({
      key: "category_ids",
      kind: "multi_choice",
      label: "Which of the project's categories does the post fit?",
      options: choiceOptions(categories.map((c) => ({ value: c.id, label: c.name }))),
      maxSelections: Math.min(categories.length, MAX_CONTEXT_ITEMS),
    });
  }
  return {
    useCase: "feedback_review",
    state: {
      post: {
        title: post.title,
        body: truncate(post.body, FEEDBACK_REVIEW_BODY_TRUNCATE),
      },
      candidates: candidates.map((c) => ({
        id: c.id,
        title: c.title,
        body: truncate(c.body, FEEDBACK_REVIEW_BODY_TRUNCATE),
        similarity: c.similarity,
      })),
      categories,
    },
    questions,
    llm: {
      toolName: "review_feedback",
      ...buildFeedbackReviewPrompt({ post, candidates, categories, translation }),
    },
  };
}
