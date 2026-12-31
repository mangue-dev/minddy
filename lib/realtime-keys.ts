import type { QueryClient, QueryKey } from "@tanstack/react-query";

import {
  ALL_STATS_KEY,
  CODE_COMMANDS_KEY,
  CODE_DEVICES_KEY,
  CODE_MACHINE_USAGE_KEY,
  CODE_SESSION_LISTS_KEY,
  GLOBAL_BOARD_KEY,
  GLOBAL_VIEWS_KEY,
  HOME_SUMMARY_KEY,
  PROJECTS_KEY,
  SEARCH_INDEX_KEY,
  SMART_ASSIGN_WARNINGS_KEY,
  TRIAGE_COUNTS_KEY,
  categoriesKey,
  issueRelationsKey,
  issuesKey,
  membersKey,
  objectivesKey,
  projectWorkflowsKey,
  sameQueryKey,
  viewsKey,
} from "./query-keys";
import { issueWrites, objectiveWrites } from "./optimistic/issue-writes";
import { isAcceptedPageEcho } from "./optimistic-page-writes";
import { isOwnRelationEcho } from "./optimistic/relation-writes";
import { CODE_AGENT_FRESH_MS } from "./code-agent/running-agents";
import { hasLivePageSession } from "./page-collaboration-signals";

/**
 * WHAT A BROADCAST EVENT REFRESHES — the realtime
 * bridge referral table (lib/realtime-provider.tsx).
 *
 * Separate from the provider, and pure, for the same reason as lib/realtime-topics.ts
 * and lib/realtime-catch-up.ts: vitest runs on bare node — no React, no
 * `next/navigation` — and this is the only thing that a type-check
 * cannot see. A table that broadcasts without having `case` does not raise anything, does not
 * log anything: it simply makes the screen silent in front of the writings of
 * other clients, and no one notices it before opening two
 * windows side by side. This is exactly what happened to `pages` (MIN-346) — the
 * table was born with MIN-266, its four satellites wired their broadcast
 * (activity, trackbacks, comments), and the table itself remained without.
 *
 * Hence the test that accompanies this module: it lists the tables distributed by
 * the triggers of `supabase/migrations` and requires that none arrive here without
 * response.
 */

/** Payload emitted by realtime.broadcast_changes(). */
export interface BroadcastChange {
  operation: "INSERT" | "UPDATE" | "DELETE";
  table: string;
  schema: string;
  record: Record<string, unknown> | null;
  old_record: Record<string, unknown> | null;
}

export type RefetchMode = "active" | "none";

/** A cache to invalidate, and whether a mounted observer should refetch it. */
export interface Invalidation {
  key: QueryKey;
  refetch: RefetchMode;
  /**
   * Set on a project's ticket list and on the aggregate board for a remote
   * ticket change: the provider may read only this ticket instead of the whole
   * list (lib/global-issues-api.ts refreshProjectIssues, refreshBoardIssues).
   */
  issueId?: string;
}

// The aggregates a project event must also reach, or /home, /all,
// /statistics and the palette stay stale (MIN-89). Shared keys come from
// lib/query-keys.ts; the ones only this table names stay below.
const ALL_PULL_REQUESTS_KEY: QueryKey = ["pull-requests", "all"];
const OPEN_PULL_REQUEST_COUNT_KEY: QueryKey = ["pull-requests", "open-count"];
// The state icon of forge links in text — lib/use-pull-request-link.ts.
const PULL_REQUEST_LINKS_KEY: QueryKey = ["pull-requests", "link"];
// The board cards' pull request chips — components/issue-pr-context.tsx.
const ISSUE_PRS_KEY: QueryKey = ["issue-pull-requests"];

/**
 * Views DERIVED from a ticket: their list membership is calculated in SQL,
 * so nothing patches them locally and they refresh even on the echo of our
 * own write (MIN-156). The palette index is marked stale but NOT refetched:
 * it is a 4,000-line snapshot loaded once per tab, which revalidates on
 * opening when stale (lib/use-search-index.ts). The others only reach the
 * server when mounted: `invalidateQueries` sends no request for a query
 * without observers.
 */
const ISSUE_DERIVED_KEYS: Invalidation[] = [
  { key: HOME_SUMMARY_KEY, refetch: "active" },
  { key: ALL_STATS_KEY, refetch: "active" },
  { key: TRIAGE_COUNTS_KEY, refetch: "active" },
  { key: SEARCH_INDEX_KEY, refetch: "none" },
];

/** Everything that a ticket change changes, including the aggregated board. */
const ISSUE_AGGREGATE_KEYS: Invalidation[] = [
  { key: GLOBAL_BOARD_KEY, refetch: "active" },
  ...ISSUE_DERIVED_KEYS,
];

const active = (key: QueryKey): Invalidation => ({ key, refetch: "active" });

/** Metadata triggers can project DELETE's NEW row into a non-null empty record. */
function routingRecord(change: BroadcastChange): Record<string, unknown> | null {
  return change.operation === "DELETE"
    ? change.old_record ?? change.record
    : change.record ?? change.old_record;
}

function issueIdOf(change: BroadcastChange): string | null {
  const issueId = routingRecord(change)?.issue_id;
  return typeof issueId === "string" ? issueId : null;
}

function objectiveIdOf(change: BroadcastChange): string | null {
  const objectiveId = routingRecord(change)?.objective_id;
  return typeof objectiveId === "string" ? objectiveId : null;
}

function feedbackPostIdOf(change: BroadcastChange): string | null {
  const postId = routingRecord(change)?.feedback_post_id;
  return typeof postId === "string" ? postId : null;
}

/** The PAGE of an activity line (MIN-278) — the fourth parent of an event. */
function pageIdOf(change: BroadcastChange): string | null {
  const pageId = routingRecord(change)?.page_id;
  return typeof pageId === "string" ? pageId : null;
}

// What an issue number reservation (next_issue_number) changes on its project:
// the counter, `updated_at` through the set_updated_at trigger, and
// `content_revision`, which guard_project_content increments on every update
// outside encryption maintenance. A content or settings change also rewrites
// another column (encrypted_content, smart_assign_rules…), so it still refetches.
const PROJECT_COUNTER_COLUMNS = new Set(["issue_seq", "updated_at", "content_revision"]);

/**
 * Every issue creation bumps its project's counter, which broadcasts the
 * whole project row to every member. When nothing else differs between the
 * two rows, the list only needs those two values and its order: the fields
 * to patch, or null for any other change (which keeps the full refetch).
 */
export function projectCounterBump(
  change: BroadcastChange
): { id: string; fields: Record<string, unknown> } | null {
  const { record, old_record: previous } = change;
  if (change.table !== "projects" || change.operation !== "UPDATE" || !record || !previous) return null;
  if (typeof record.id !== "string" || record.id !== previous.id || typeof record.updated_at !== "string") return null;
  const fields: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(record), ...Object.keys(previous)])) {
    if (JSON.stringify(record[key]) === JSON.stringify(previous[key])) continue;
    if (!PROJECT_COUNTER_COLUMNS.has(key)) return null;
    fields[key] = record[key];
  }
  return Object.keys(fields).length > 0 ? { id: record.id, fields } : null;
}

/**
 * Patch a counter bump into the cached project list, in the order of
 * GET /api/projects (most recently updated first). Only values the cached
 * row already carries are written: the broadcast row also holds ciphertext
 * and archived columns the client never receives. False when the row is
 * missing from a loaded list, so the caller refetches it.
 */
export function applyProjectCounterBump(client: QueryClient, change: BroadcastChange): boolean {
  const bump = projectCounterBump(change);
  if (!bump) return false;
  const time = (value: unknown) => Date.parse(String(value)) || 0;
  let found = true;
  client.setQueryData<Record<string, unknown>[]>(PROJECTS_KEY, (projects) => {
    if (!projects) return undefined;
    const index = projects.findIndex((project) => project.id === bump.id);
    found = index >= 0;
    const cached = projects[index];
    // A later write (a refetch, a bump delivered earlier) already holds newer values.
    if (!cached || time(cached.updated_at) > time(bump.fields.updated_at ?? cached.updated_at)) return undefined;
    const patched = { ...cached };
    for (const [key, value] of Object.entries(bump.fields)) if (key in cached) patched[key] = value;
    const next = projects.slice();
    next[index] = patched;
    return next.sort((a, b) => time(b.updated_at) - time(a.updated_at));
  });
  return found;
}

export function keysForUserEvent(change: BroadcastChange): Invalidation[] {
  switch (change.table) {
    case "app_tabs":
      return [active(["app-tabs"])];
    case "notifications":
      return [active(["notifications"])];
    // These two tables are exactly what the Smart warning depends on
    // Assign (project setting, list of members): the sidebar brand
    // and the welcome banner are erased as soon as the rules are
    // recorded, without waiting for navigation.
    // A project that goes to the trash (or comes back) also changes the
    // PERIMETER of the sidebar numbers: without that, the line would disappear
    // the list — ["projects"] refreshes — but its share of the “Home” badge
    // remained, not having asked for the table again.
    // An issue number reservation is patched in place (applyProjectCounterBump).
    case "projects":
      if (projectCounterBump(change)) return [];
      return [
        active(PROJECTS_KEY),
        active(SMART_ASSIGN_WARNINGS_KEY),
        active(TRIAGE_COUNTS_KEY),
      ];
    // My membership has changed (joined / withdrawn): it's not just
    // one line more or less in the sidebar is the PERIMETER
    // of all my aggregates — the cross-project board, the dashboard and
    // the index of the palette still bears the tickets of a project to which I
    // no longer have access (or not yet theirs).
    case "project_members":
      return [
        active(PROJECTS_KEY),
        active(SMART_ASSIGN_WARNINGS_KEY),
        active(GLOBAL_BOARD_KEY),
        active(HOME_SUMMARY_KEY),
        active(TRIAGE_COUNTS_KEY),
        { key: SEARCH_INDEX_KEY, refetch: "none" },
      ];
    case "project_invitations":
      return [active(["my-invitations"]), active(PROJECTS_KEY)];
    // A personal view comes on its owner's topic, its project's included: the
    // project topic carries only the views every member sees (MIN-1106).
    case "views": {
      const projectId = change.record?.project_id ?? change.old_record?.project_id;
      return typeof projectId === "string"
        ? [active(viewsKey(projectId))]
        : [active(GLOBAL_VIEWS_KEY)];
    }
    case "cycles": // my cycle timeline moved (fill, capture, rollover — MIN-32)
      return [
        active(GLOBAL_BOARD_KEY),
        active(HOME_SUMMARY_KEY),
        active(["me", "cycle"]),
      ];
    case "user_scratchpad": // agent (MCP) or another tab edited my notes
      return [active(["me", "scratchpad"])];
    case "ai_usage": // an AI action has just been counted → header gauge (MIN-72)
      return [active(["billing", "usage"])];
    case "billing_accounts": // sync Stripe / override admin → plan effectif
      return [active(["billing", "status"]), active(["billing", "usage"])];
    // My own conversations nobody else sees come on my topic (MIN-1275), the
    // shared ones on their project's: both move the same lists.
    case "code_sessions":
      return codeSessionKeys(change);
    // A computer of mine came online, left, or its CLIs changed (MIN-1200):
    // whether code conversations can be driven from here, and whose agents'
    // plans to show (MIN-1431).
    case "code_devices":
      return [active(CODE_DEVICES_KEY), active(CODE_MACHINE_USAGE_KEY)];
    // A computer of mine sent a new reading of its agents' plans (MIN-1431).
    // The server broadcasts it, not a trigger: the row's own changes stay
    // apart, since they make every page read the machines again.
    case "code_device_usage":
      return [active(CODE_MACHINE_USAGE_KEY)];
    // Another device of mine sent a command to a session this computer runs.
    // Or an agent running here asked to link a project's folder (MIN-1292).
    case "code_session_commands":
    case "code_machine_requests":
      return [active(CODE_COMMANDS_KEY)];
    default:
      return [];
  }
}

/**
 * The keys a change to one user-topic table feeds, for the first catch-up of a
 * page load (MIN-910). None of these depends on the row, so the table alone
 * is enough; an unknown table gives none, and the whole scope is re-read.
 */
export function userCatchUpKeysForTable(table: string): QueryKey[] {
  return keysForUserEvent({ operation: "UPDATE", table, schema: "public", record: null, old_record: null })
    .map((invalidation) => invalidation.key);
}

/**
 * Is this echo that of a write that we have just done (MIN-156)?
 *
 * It decides TWO things, which go together: not to refresh caches which
 * already carry the server line, and not to rewrite the distributed line
 * there. over a subsequent edition that has already left (adoptRemoteRow). Events
 * from other clients — Numo, the MCP, a teammate — do not match any local writes
 * and therefore go through both paths.
 */
export function isOwnEcho(change: BroadcastChange): boolean {
  const id = (change.record ?? change.old_record)?.id;
  switch (change.table) {
    case "issues":
      return issueWrites.wasJustWritten(id, change.record);
    // The TICKET line: it is `issue_id` on the link table.
    case "issue_categories":
      return issueWrites.wasJustWritten(issueIdOf(change), change.record);
    case "objectives":
      return objectiveWrites.wasJustWritten(id, change.record);
    default:
      return false;
  }
}

/**
 * The echo of our own page PATCH, decided when the coalesced invalidation
 * fires rather than on arrival: the broadcast leaves at commit and usually
 * lands just before the acknowledgement. Only an accepted write with the
 * same stamps qualifies, so another window, device, teammate, Numo or the MCP
 * still refetches. Undefined means the invalidation always applies.
 */
export function ownPageEchoCheck(
  change: BroadcastChange,
  { key }: Invalidation
): ((client: QueryClient) => boolean) | undefined {
  if (change.table !== "pages" || change.operation !== "UPDATE" || !change.record) return undefined;
  const record = change.record;
  if ((key[0] === "page" && key[1] === record.id) || key[0] === "pages") {
    return (client) => isAcceptedPageEcho(client, record, false);
  }
  if (key[0] === "app-tab-metadata") return (client) => isAcceptedPageEcho(client, record, true);
  return undefined;
}

/**
 * The echo of our own relation write, decided when the coalesced
 * invalidation fires: the broadcast usually lands before the POST or DELETE
 * acknowledgement. The aggregate board already holds that relation slice, so
 * only its refetch is skipped; the small project relation list still reloads.
 */
function ownRelationEchoCheck(
  change: BroadcastChange,
  { key }: Invalidation
): ((client: QueryClient) => boolean) | undefined {
  if (change.table !== "issue_relations" || !sameQueryKey(key, GLOBAL_BOARD_KEY)) return undefined;
  return (client) => isOwnRelationEcho(client, change);
}

/** Every deferred own-echo check; undefined means the invalidation always applies. */
export function ownEchoCheck(
  change: BroadcastChange,
  invalidation: Invalidation
): ((client: QueryClient) => boolean) | undefined {
  return ownPageEchoCheck(change, invalidation) ?? ownRelationEchoCheck(change, invalidation);
}

const CODE_SESSION_LIST_COLUMNS = ["status", "model", "effort", "issue_id", "pull_request_id", "archived_at"];

/**
 * Whether a session's change shows outside its own conversation. Its owner
 * saves new events every few seconds while the agent works, which moves only
 * `updated_at`. An agent heard from again after a silence counts: the boards
 * had dropped it.
 */
function codeSessionListsMoved({ operation, record, old_record: before }: BroadcastChange): boolean {
  if (operation !== "UPDATE" || !record || !before) return true;
  // Its title is encrypted: the record only says it changed (MIN-1197).
  if (record.title_changed === true) return true;
  if (CODE_SESSION_LIST_COLUMNS.some((column) => (record[column] ?? null) !== (before[column] ?? null))) return true;
  const time = (value: unknown) => Date.parse(String(value ?? "")) || 0;
  // Sent for what the record does not carry: another pull request of its work (MIN-1307), its auto-fix.
  if (["updated_at", "heartbeat_at"].every((column) => column in record && record[column] === before[column])) return true;
  return record.heartbeat_at !== before.heartbeat_at &&
    time(record.heartbeat_at) - time(before.heartbeat_at) >= CODE_AGENT_FRESH_MS;
}

function codeSessionKeys(change: BroadcastChange): Invalidation[] {
  const sessionId = routingRecord(change)?.id;
  return [
    ...(typeof sessionId === "string" ? [active(["code-session", sessionId])] : []),
    ...(codeSessionListsMoved(change) ? [active(CODE_SESSION_LISTS_KEY)] : []),
    // Deleted: the computer that ran it, if this is the one, deletes its CLI's session (MIN-1361).
    ...(routingRecord(change)?.archived_at ? [active(CODE_COMMANDS_KEY)] : []),
  ];
}

export function keysForProjectEvent(
  change: BroadcastChange,
  projectId: string
): Invalidation[] {
  switch (change.table) {
    // Issue-shaped changes also move every cross-project aggregate: the
    // dashboard counters, the /all board, the statistics page and the palette
    // index all derive from issues (MIN-89). Plan progress on the cards and in
    // the side panel rides the same ["issues", projectId] cache.
    case "issues":
    case "issue_categories": { // issues are cached hydrated with category_ids
      // The echo of OUR own writing (MIN-156): the two ticket caches
      // already carry the server line, merged when the PATCH returns. THE
      // refresh could not learn anything — but would open the window
      // race that we have just closed. Events from other clients (Numo,
      // MCP, teammates) do not match any local writing and therefore pass
      // unchanged, like derived views that are not patched.
      if (isOwnEcho(change)) return ISSUE_DERIVED_KEYS;
      // Protected broadcasts carry metadata only, so the changed ticket is
      // read back once and patched into both lists; the project list and the
      // board are refetched whole only when that cannot work (MIN-910).
      const issueId = change.table === "issues" ? routingRecord(change)?.id : issueIdOf(change);
      return typeof issueId === "string" && issueId
        ? [
            { key: issuesKey(projectId), refetch: "active", issueId },
            { key: GLOBAL_BOARD_KEY, refetch: "active", issueId },
            ...ISSUE_DERIVED_KEYS,
          ]
        : [active(issuesKey(projectId)), ...ISSUE_AGGREGATE_KEYS];
    }
    case "issue_relations":
      return [active(issueRelationsKey(projectId)), active(GLOBAL_BOARD_KEY)];
    // An objective is copied into TWO caches: that of its project and the
    // `objectives` slice of the cross-project board (card chips, facet
    // “Objective”, ticket panel selector). The echo of our own
    // writing has nothing to teach them — both already carry the line
    // server (MIN-156); that of another client (teammate, Numo, MCP), or
    // of a creation / deletion, must achieve both, otherwise `/all`
    // kept a renamed objective under its old name.
    case "objectives":
      return isOwnEcho(change)
        ? [{ key: SEARCH_INDEX_KEY, refetch: "none" }]
        : [
            active(objectivesKey(projectId)),
            active(["app-tab-metadata"]),
            active(GLOBAL_BOARD_KEY),
            { key: SEARCH_INDEX_KEY, refetch: "none" },
          ];
    // The PAGES of the project — the wiki (MIN-266), silent until MIN-346.
    //
    // The cache is UNIQUE and it is FLAT: `["pages", projectId]` carries all
    // the living pages of the project, without their body (lib/use-pages-query.ts).
    // It is he who reads the tree of the secondary bar, the Ariadne's thread, the
    // subpage block and the palette — so a single invalidation resets them all
    // plumb, create, rename, move, pin and trash
    // compris.
    //
    // No direct writing of the broadcast line (`adoptRemoteRow`) as for
    // a ticket: the list is a TREE sorted by `position` within a
    // siblings, and inserting a line by hand would do the work here
    // `buildPageTree` already done — to save the time of a GET on a single
    // indexed query, without body. The relationship is not the same as for
    // `/api/me/board`, which is what justified the adoption on the ticket side.
    //
    // The signal contains no body: its only job is to make the page currently
    // open elsewhere refetch its document. The project list still receives the
    // same event because it owns the visible fields.
    case "pages":
      {
        const pageId = (change.record ?? change.old_record)?.id;
        // A page open in a live session (MIN-688) receives its body and title
        // as steps; refetching the whole document on every typing batch would
        // only download what the session already has. Trash and restore still
        // refetch it: the surface must learn the page left.
        const liveSession = typeof pageId === "string" && hasLivePageSession(pageId) &&
          change.operation === "UPDATE" &&
          (change.record?.deleted_at ?? null) === (change.old_record?.deleted_at ?? null);
        const openPage = typeof pageId === "string" && !liveSession ? [active(["page", pageId])] : [];
        // A write that only advanced the materialized BODY revision (a
        // materialization of typing, an agent's body edit) changes nothing the
        // list shows — title, icon, tree position, pin and trash state are
        // other fields. Without this, every member with the project open would
        // reload the whole page list each time someone's typing is written.
        const record = change.record;
        const old = change.old_record;
        const bodyOnly = change.operation === "UPDATE" && !!record && !!old &&
          typeof record.body_revision === "number" &&
          record.body_revision !== old.body_revision &&
          record.title_revision === old.title_revision &&
          ["parent_id", "position", "favorite", "favorite_position", "deleted_at", "deleted_root_id",
            "parent_block_removed", "database_revision", "page_is_database"]
            .every((field) => (record[field] ?? null) === (old[field] ?? null));
        if (bodyOnly) return [...openPage, { key: HOME_SUMMARY_KEY, refetch: "none" as const }];
      return [
        active(["pages", projectId]),
        active(["app-tab-metadata"]),
        ...openPage,
        // Home lists the pages the reader edited last (MIN-1354): read again
        // on the way back to it, not on every write of a teammate.
        { key: HOME_SUMMARY_KEY, refetch: "none" },
        // The title of a page is in the palette index
        // (app/api/me/search-index/route.ts): stale, not reloaded — it's a
        // snapshot that revalidates itself when opened.
        { key: SEARCH_INDEX_KEY, refetch: "none" },
        // Recycle bin and restore via a `deleted_at` on
        // this same table: /trash must move in whoever looks at it
        // (lib/use-trash-query.ts). “active” only costs a request if the
        // recycle bin is open at this time.
        active(["me", "trash"]),
      ];
      }
    // A stream head moved (MIN-688): typing that is journaled, not yet in the
    // page row. A live session reads the steps itself; an open page without
    // one refetches. A title also changes what the list, the tabs and the
    // palette show; the list reads pending title steps.
    case "page_collaboration_heads": {
      const pageId = change.record?.page_id;
      if (typeof pageId !== "string") return [];
      const openPage = hasLivePageSession(pageId) ? [] : [active(["page", pageId])];
      if (change.record?.field !== "title") return openPage;
      return [
        active(["pages", projectId]),
        active(["app-tab-metadata"]),
        ...openPage,
        { key: SEARCH_INDEX_KEY, refetch: "none" },
      ];
    }
    case "categories": // renames/deletes also affect chips on cached issues
      return [
        active(categoriesKey(projectId)),
        active(issuesKey(projectId)),
        // A category is copied into the cross-project board, like a
        // objective: without that, the one that a teammate (or Numo, or the addition
        // quick from another tab) just created did not exist on `/all`.
        active(GLOBAL_BOARD_KEY),
        { key: SEARCH_INDEX_KEY, refetch: "none" },
      ];
    case "views":
      return [active(viewsKey(projectId))];
    // A membership that changes does not only move the Members tab: the list of
    // members is COPIED into two aggregate caches — the `members` map of the
    // cross-project board (filter and assignee selector, ticket panel,
    // mentionable people from Numo — lib/use-numo-mentionables.ts) and the index
    // from the palette. Without invalidating them here, someone who has just been removed
    // remained offered everywhere else until the next outdated edit, five
    // minutes later — and a reload didn't change anything, the cache being
    // rehydrated from disk (lib/query-provider.tsx).
    case "project_members":
      return [
        active(membersKey(projectId)),
        active(GLOBAL_BOARD_KEY),
        { key: SEARCH_INDEX_KEY, refetch: "none" },
        // The team changes size → the Smart Assign warning too.
        active(SMART_ASSIGN_WARNINGS_KEY),
      ];
    // A pending invitation is not yet a member of anything: only the view
    // Members, who lists both, shows it.
    case "project_invitations":
      return [active(membersKey(projectId))];
    // Feedback (MIN-89): the team board, the open-feedback badge in the sidebar
    // and the home section all move when a post is created, voted or triaged.
    // The dashboard summary is in that list since MIN-104 — the home "to triage"
    // section reads its undecided posts from ["me","summary"], which until then
    // only moved on issue and cycle events.
    case "feedback_posts":
    case "feedback_votes":
    case "feedback_post_categories":
      return [
        active(["feedback", projectId]),
        active(["feedback-detail", projectId]),
        active(["objective-feedback", projectId]),
        active(HOME_SUMMARY_KEY),
        // The project rows and the Feedback tab badge count open feedback:
        // publishing, promoting or merging a post moves them.
        active(TRIAGE_COUNTS_KEY),
      ];
    case "comments": {
      // A comment hangs off an issue OR an objective OR a feedback post — route
      // to the right cache. Feedback comment keys carry the project id.
      const issueId = issueIdOf(change);
      // The board cards flag tickets whose MCP agent has new comments to
      // answer (MIN-801): any ticket comment may start or end that.
      if (issueId) return [active(["comments", issueId]), active(["comment-follow-ups", projectId])];
      const objectiveId = objectiveIdOf(change);
      if (objectiveId) return [active(["objective-comments", objectiveId])];
      const postId = feedbackPostIdOf(change);
      return postId ? [active(["feedback-comments", projectId, postId])] : [];
    }
    case "attachments": {
      // The table keeps its name; the NOTION is a resource (MIN-184). Those on
      // comments ride the comments cache; entity-level ones have their own query.
      //
      // A resource of type `page` (MIN-275) is also one of the two
      // halves of a trackback: attaching or removing it changes the “Cited by”
      // of the targeted page, who is reading it at the moment (MIN-279). She ADDED
      // to the branches below and is not one: a resource hangs
      // always have a ticket, an objective or a return
      // (`attachments_parent_ck`), so a branch placed after them would not
      // jamais atteinte.
      const backlinks = pageIdOf(change);
      const cited: Invalidation[] = backlinks
        ? [active(["page-backlinks", backlinks])]
        : [];
      const issueId = issueIdOf(change);
      if (issueId) {
        return [
          active(["comments", issueId]),
          active(["issue-resources", issueId]),
          ...cited,
        ];
      }
      const objectiveId = objectiveIdOf(change);
      if (objectiveId) {
        return [
          active(["objective-comments", objectiveId]),
          active(["objective-resources", objectiveId]),
          ...cited,
        ];
      }
      const postId = feedbackPostIdOf(change);
      if (postId) {
        return [active(["feedback-comments", projectId, postId]), ...cited];
      }
      return cited;
    }
    // The thread of a PAGE (MIN-282). The table carries its `page_id` in plain text, so
    // nothing to look for: a teammate's comment appears under the
    // document without reloading, and the border of its block with it.
    case "page_comments": {
      const pageId = pageIdOf(change);
      return pageId ? [active(["page-comments", pageId])] : [];
    }
    // The other half of the trackback: the DERIVED table of mentions (MIN-279).
    // It is rewritten after the response, so the echo arrives a moment later
    // writing the ticket that cites — that's exactly what the bridge is for
    // catch up, and that's what makes the line appear without reloading.
    case "page_links": {
      const record = change.record ?? change.old_record;
      const pageId = typeof record?.page_id === "string" ? record.page_id : null;
      return pageId ? [active(["page-backlinks", pageId])] : [];
    }
    // The saved views of a database page (MIN-764): Numo, the MCP or a
    // teammate may change them. The event carries ids only (the view may be
    // sealed), so the open database refetches its views. Our own writes come
    // back too; the refetch returns what the client already holds.
    case "page_database_views": {
      const pageId = pageIdOf(change);
      return pageId ? [active(["page-database-views", projectId, pageId])] : [];
    }
    // Routine writes may come from Numo, MCP, another tab, or a teammate. The
    // broadcast deliberately carries identifiers only, so refetch the shared
    // list that feeds both the sidebar and the open routine detail.
    case "agent_routines":
      return [active(["routines"]), active(["app-tab-metadata"])];
    // A workflow an agent, another tab or a teammate changed (MIN-1284). Ids
    // only, like a routine: the project's collection is read again.
    case "project_workflows":
      return [active(projectWorkflowsKey(projectId))];
    // A code agent session (MIN-1132): its row moves when its owner saves
    // events or changes its status. The broadcast carries no content; an open
    // conversation reads the events after the last one it holds. The boards'
    // working agents and the issue's list follow what they show.
    // A teammate's runner shared with this project came online, went away or
    // stopped being shared (MIN-1215): the machine list re-reads it.
    case "code_devices":
      return [active(CODE_DEVICES_KEY)];
    case "code_sessions":
      return codeSessionKeys(change);
    // Pull requests (MIN-161). The trigger only broadcasts the VISIBLE columns
    // (state, title, url, head, ticket, merge — see migration): a scan
    // which restamps `synced_at` on an entire repository remains silent.
    //
    // Several caches, and they are not the same readers: the LIST (Pull page
    // Requests, sidebar counter), the board chips, the HEADER of a panel whose
    // PR is not the one this reader is looking at — the topic `pull-request:{id}`
    // does not reach it, he is not subscribed to it —, and the TICKET panel, which
    // reads its PR in `["issue-pull-request",id]` (`useIssuePullRequestQuery`).
    case "pull_requests": {
      const record = change.record ?? change.old_record;
      const prId = typeof record?.id === "string" ? record.id : null;
      const issueId = issueIdOf(change);
      return [
        active(ISSUE_PRS_KEY),
        active(ALL_PULL_REQUESTS_KEY),
        active(OPEN_PULL_REQUEST_COUNT_KEY),
        active(PULL_REQUEST_LINKS_KEY),
        active(["app-tab-metadata"]),
        // A code conversation names its pull request with its state (MIN-1234).
        active(["code-sessions"]),
        // The readiness caches — the single key AND the batch (prefix, one key
        // per set of rows): a sweep write moves the checks state of the rows,
        // and the batch polls every 60 s only — without these invalidations a
        // row that just settled stayed "checks running" up to its next tick.
        active(["pull-request-readiness"]),
        ...(prId ? [active(["pull-request", prId])] : []),
        ...(issueId ? [active(["issue-pull-request", issueId])] : []),
      ];
    }
    // Commits and branches tracked for an issue (MIN-1037). The broadcast
    // carries the issue alone: its open panel reads the rows again.
    case "issue_commits":
    case "issue_branches": {
      const issueId = issueIdOf(change);
      return issueId ? [active(["issue-code-work", issueId])] : [];
    }
    case "issue_events": {
      const issueId = issueIdOf(change);
      if (issueId) return [active(["events", issueId])];
      const objectiveId = objectiveIdOf(change);
      if (objectiveId) return [active(["objective-events", objectiveId])];
      const postId = feedbackPostIdOf(change);
      if (postId) return [active(["feedback-events", projectId, postId])];
      // The activity of a PAGE (MIN-278): the open panel at a teammate's house
      // must see “X modified the page” arrive without closing it.
      const pageId = pageIdOf(change);
      return pageId ? [active(["page-events", pageId])] : [];
    }
    default:
      return [];
  }
}

// Everything a scope can feed, for the catch-up refetch after a dropped
// connection (events missed while offline). Prefix keys: ["comments"] matches
// every ["comments", issueId] query.
export const USER_SCOPE_KEYS: QueryKey[] = [
  ["app-tabs"],
  ["notifications"],
  PROJECTS_KEY,
  ["my-invitations"],
  GLOBAL_VIEWS_KEY,
  GLOBAL_BOARD_KEY,
  ["me", "cycle"],
  ["me", "scratchpad"],
  TRIAGE_COUNTS_KEY,
  ["billing"],
  CODE_DEVICES_KEY,
  CODE_MACHINE_USAGE_KEY,
  CODE_COMMANDS_KEY,
  ISSUE_PRS_KEY,
  ALL_PULL_REQUESTS_KEY,
  OPEN_PULL_REQUEST_COUNT_KEY,
  PULL_REQUEST_LINKS_KEY,
];

export const projectScopeKeys = (projectId: string): QueryKey[] => [
  ["app-tab-metadata"],
  issuesKey(projectId),
  issueRelationsKey(projectId),
  objectivesKey(projectId),
  categoriesKey(projectId),
  viewsKey(projectId),
  membersKey(projectId),
  ["comments"],
  ["comment-follow-ups", projectId],
  ["events"],
  ["issue-resources"],
  ["objective-comments"],
  ["objective-events"],
  ["objective-resources"],
  ["objective-feedback", projectId],
  ["feedback", projectId],
  ["feedback-detail", projectId],
  ["feedback-comments", projectId],
  ["feedback-events", projectId],
  ["issue-pull-request"],
  ["issue-code-work"],
  // An open code agent conversation reads on from the last event it holds.
  ["code-session"],
  CODE_SESSION_LISTS_KEY,
  ISSUE_PRS_KEY,
  // Routines can be edited while this tab is asleep. Their project broadcast
  // is ephemeral, so the persisted list needs the same resume catch-up.
  ["routines"],
  projectWorkflowsKey(projectId),
  // The panel of a PR, its four surfaces (MIN-161). As a prefix, and the
  // four: messages in the `pull-request:{id}` topic are EPHEMERAL — one
  // sleeping tab doesn't replay them, it just didn't get them. It is therefore
  // this catch-up which brings the thread, commits and comments up to date
  // return to the foreground, and nothing else. Only MOUNTED queries
  // repartent au serveur (cf. `catchUp`), soit un panneau au plus.
  ["pull-request"],
  ["pull-request-readiness"],
  ["pr-comments"],
  ["pr-commits"],
  ["pr-review-comments"],
  // THE TREE of pages (MIN-266). It is persisted on disk
  // (lib/query-provider.tsx) and its `staleTime` is five minutes: one
  // window remained open on the Pages tab during a shutdown does not ask again
  // NOTHING about herself. It is this catch-up that puts the tree back into phase.
  ["pages", projectId],
  // A newer tree cannot restore a missed document body. Page IDs are account
  // query keys, so catch-up refetches active bodies and invalidates inactive ones.
  ["page"],
  // The activity of a page (MIN-278), prefixed like ticket events:
  // a panel left open during an outage must make up for the gestures it
  // n'a pas vus passer.
  ["page-events"],
  // One-page trackbacks (MIN-279), prefixed for the same reason: they
  // arise from writings made ELSEWHERE, therefore from events that a tab
  // asleep has not received.
  ["page-backlinks"],
  // The thread of a page (MIN-282), prefixed like the ticket comments:
  // a page left open during a cut must find the objections
  // written in the meantime, not those before.
  ["page-comments"],
  // The saved views of the databases of this project (lib/use-page-database-views.ts).
  ["page-database-views", projectId],
  // The aggregates this project feeds — missed events while offline would
  // otherwise leave the dashboard and /all stale until their staleTime.
  GLOBAL_BOARD_KEY,
  HOME_SUMMARY_KEY,
  ALL_STATS_KEY,
  TRIAGE_COUNTS_KEY,
  ALL_PULL_REQUESTS_KEY,
  OPEN_PULL_REQUEST_COUNT_KEY,
  PULL_REQUEST_LINKS_KEY,
];
