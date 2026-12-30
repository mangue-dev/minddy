// Central destination rules for mentions.
//
// A mention can retain a canonical URL for modified clicks and browser menus
// while using a different ordinary-click interaction. Issues, pages and pull requests open
// in their app-wide side panels (pages since MIN-777, pull requests since
// MIN-1358); objectives continue to navigate to
// their screen. People have no profile destination and therefore remain plain
// text.
//
// This module is intentionally pure so every mention surface can share and
// test the same decision without mounting React.

import {
  issueHref,
  objectiveHref,
  pagePath,
  projectHref,
  projectPath,
  pullRequestHref,
  routineHref,
  withQuery,
} from "./app-urls";

/** What a mention can designate (see components/mention-chip.tsx). */
export type MentionTargetType =
  | "member"
  | "project"
  | "numo"
  | "forge"
  | "issue"
  | "objective"
  | "page"
  /** An attachment (MIN-742): its destination is the resource itself,
      resolved by the surface that holds it, never a route. */
  | "resource"
  // MIN-872.
  | "pull_request"
  | "routine"
  /** The task notebook opens in place, it has no route. */
  | "scratchpad"
  | "cycle"
  | "skill"
  | "mcp"
  | "secret"
  /** A date opens its own editor in an editor, and leads nowhere else. */
  | "date";

/** The global board on its cycle view: a cycle has no screen of its own. */
export const CYCLE_VIEW_PATH = withQuery("/all", { view: "cycle" });
/** The account settings card listing connected MCP servers. */
export const MCP_SETTINGS_PATH = withQuery("/settings", { tab: "mcp", section: "account-mcp-clients" });

/**
 * The path opened by a mention, or `null` when it leads nowhere.
 *
 * `null` covers two cases that should not be confused when called:
 * - a mention which has NO destination (a person, Numo, an account of
 * forge) — there will never be one;
 * - a ticket, an objective or a page whose project we do not know — the
 * resolution has not (yet) succeeded, the pill remains inert rather than
 * creating a false URL.
 */
export function mentionTargetPath(
  type: MentionTargetType,
  id: string,
  projectId?: string | null,
): string | null {
  // A project designates itself: its id IS that of its destination, it
  // there is nothing to resolve. So do the account-wide targets.
  if (type === "project") return id ? projectPath(id) : null;
  if (type === "pull_request") return id ? pullRequestHref(id) : null;
  if (type === "routine") return id ? routineHref(id, projectId) : null;
  if (type === "cycle") return CYCLE_VIEW_PATH;
  if (type === "mcp") return MCP_SETTINGS_PATH;
  if (!id || !projectId) return null;
  switch (type) {
    case "issue":
      return issueHref(projectId, { id, project_id: projectId });
    case "objective":
      return objectiveHref(projectId, id);
    case "page":
      return pagePath(projectId, id);
    case "secret":
      // The list, not the secret: opening it stays a gesture of its own.
      return projectHref(projectId, "settings", { tab: "secrets" });
    default:
      // member, numo, forge, skill: no one has a screen to open. A resource
      // opens from its surface (lib/use-resource-mentions.ts), the notebook
      // in place, and a date in its editor: none from a route.
      return null;
  }
}

export type MentionNavigationTarget =
  | {
      kind: "issue-panel";
      projectId: string;
      issueId: string;
      href: string;
    }
  | {
      kind: "page-panel";
      projectId: string;
      pageId: string;
      href: string;
    }
  | { kind: "pull-request-panel"; prId: string; href: string }
  | { kind: "route"; href: string };

/** Separates what opens in a side panel from mentions that navigate to a screen. */
export function mentionNavigationTarget(
  type: MentionTargetType,
  id: string,
  projectId?: string | null,
): MentionNavigationTarget | null {
  const href = mentionTargetPath(type, id, projectId);
  if (!href) return null;
  if (type === "issue" && projectId) {
    return { kind: "issue-panel", projectId, issueId: id, href };
  }
  if (type === "page" && projectId) {
    return { kind: "page-panel", projectId, pageId: id, href };
  }
  if (type === "pull_request") return { kind: "pull-request-panel", prId: id, href };
  return { kind: "route", href };
}

/** What you need to know about a quotable element to find your project. */
interface MentionRow {
  id: string;
  project_id: string;
}

/**
 * Which project does the cited item belong to — the missing link between the pill,
 * which only has the type and id (components/mention-node.ts), and the URL of
 * its screen, which starts with the project.
 *
 * A single table for the three natures, with a compound key: two entities of
 * different types can carry the same id without stepping on each other, and an unknown id
 * makes `undefined` — the pill then remains text.
 */
export function mentionProjectLookup(sources: {
  issues?: MentionRow[];
  objectives?: MentionRow[];
  pages?: MentionRow[];
  references?: Array<{ type: MentionTargetType; id: string; projectId?: string }>;
}): (type: MentionTargetType, id: string) => string | undefined {
  const byKey = new Map<string, string>();
  for (const reference of sources.references ?? []) {
    if (reference.projectId) byKey.set(`${reference.type}:${reference.id}`, reference.projectId);
  }
  for (const issue of sources.issues ?? []) {
    byKey.set(`issue:${issue.id}`, issue.project_id);
  }
  for (const objective of sources.objectives ?? []) {
    byKey.set(`objective:${objective.id}`, objective.project_id);
  }
  for (const page of sources.pages ?? []) {
    byKey.set(`page:${page.id}`, page.project_id);
  }
  return (type, id) => byKey.get(`${type}:${id}`);
}
