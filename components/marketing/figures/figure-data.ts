import { demoPortraitSource } from "@/lib/avatar-source";
import { DEFAULT_CATEGORIES, type DefaultCategoryKey } from "@/lib/default-categories";
import type { IssueCardCategory, IssueCardIssue, Member } from "@/lib/types";

/**
 * The world every public illustration shows: the demo Aurora project, its four
 * teammates and the work on issue AUR-42. Plain data with no client directive,
 * so the server-rendered figures read it directly.
 */

export const PROJECT_NAME = "Aurora";
export const PROJECT_KEY = "AUR";
/** The orb seed of the demo world's Aurora project. */
export const PROJECT_ORB = "bdd736ea-c04b-49f0-9217-6965c2339364";
/** The pull request the agent opens for AUR-42. */
export const PULL_REQUEST = 128;

/** Portraits picked in distinct background families, so they read apart at 24 px. */
export const PEOPLE = {
  camille: { name: "Camille", seed: demoPortraitSource("camille") },
  noah: { name: "Noah", seed: demoPortraitSource("noah") },
  tom: { name: "Tom", seed: demoPortraitSource("tom") },
  alice: { name: "Alice", seed: demoPortraitSource("alice") },
} as const;

export type Person = keyof typeof PEOPLE;

/** The members the board card reads, by id. */
export const MEMBER_MAP = new Map<string, Member>(
  Object.entries(PEOPLE).map(([id, { name, seed }]) => [
    id,
    { user_id: id, email: null, full_name: name, avatar_seed: seed, role: "member", can_comment: false, is_owner: false },
  ]),
);

export const CATEGORY_COLORS = Object.fromEntries(
  DEFAULT_CATEGORIES.map(({ key, color }) => [key, color]),
) as Record<DefaultCategoryKey, string>;

/** The categories every new project starts with, named in the reader's language. */
export function categoryMap(name: (key: DefaultCategoryKey) => string): Map<string, IssueCardCategory> {
  return new Map(DEFAULT_CATEGORIES.map(({ key, color }) => [key, { id: key, name: name(key), color }]));
}

/** An issue as the board card reads it. */
export function cardIssue(
  fields: Pick<IssueCardIssue, "number" | "title" | "status" | "priority"> &
    Partial<IssueCardIssue> & { assignee?: Person; category?: DefaultCategoryKey },
): IssueCardIssue {
  const { assignee, category, ...issue } = fields;
  return {
    id: `figure-${issue.number}`,
    project_id: "aurora",
    effort: null,
    objective_id: null,
    due_date: null,
    recurrence: null,
    recurrence_interval: 1,
    assignee_id: assignee ?? null,
    category_ids: category ? [category] : [],
    ...issue,
  };
}
