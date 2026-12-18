import type { IssueBriefAction } from "@/lib/issue-prompt";
import type { CodeTurnKind } from "./sessions";

/** A Build prompt's kind: an issue's brief, or fixing or reviewing a pull request. */
type PromptKind = IssueBriefAction | "fix" | "review";

/**
 * What a turn started from a Build prompt asks of the agent (MIN-1216), as a
 * board card says it. Planning an issue that already has a plan reviews that
 * plan: its prompt asks for a review, not a new plan.
 */
export function turnKindOf(kind: PromptKind, { hasPlan = false }: { hasPlan?: boolean } = {}): CodeTurnKind {
  switch (kind) {
    case "plan":
      return hasPlan ? "review" : "plan";
    case "verify":
    case "review":
      return "review";
    case "implement":
    case "comments":
    case "custom":
    case "fix":
      return "work";
  }
}
