import "server-only";

import { categoryStore } from "@/lib/server/category-store";
import { ISSUE_SELECT, mapIssueRow } from "@/lib/server/issue-mapper";
import { listIssueRelations } from "@/lib/server/issue-relations";
import { issueStore } from "@/lib/server/issue-store";
import { objectiveStore } from "@/lib/server/objective-store";
import type { MentionRef, ResolvedMention } from "@/lib/server/mention-access";
import { projectMembersForGuest } from "@/lib/server/share-members";
import type { ViewShareGuest } from "@/lib/server/view-share-actor";
import { getServiceClient } from "@/lib/supabase-service";
import { issueIdentifier } from "@/lib/issue-constants";
import { boardBlockingContext } from "@/lib/cycle";
import { boardComparatorFactory } from "@/lib/smart-triage";
import { withoutMentionLabels } from "@/lib/mention-link";
import { filterIssues } from "@/lib/view-filter";
import type { Category, Issue, IssueEvent, IssueRelation, Objective, ViewConfig } from "@/lib/types";

/**
 * What the guest of a shared board view reads (MIN-1060).
 *
 * The guest uses the routes and the board a member uses, so the answers have
 * a member's shapes. What differs is decided here, in one place:
 *
 * - WHICH issues: the ones the shared view's filters keep, evaluated on the
 *   server against the whole project, minus `triage` (incoming requests the
 *   team has not accepted yet) and the trash. An issue outside that set does
 *   not exist for the guest: no route names it, counts it or links to it;
 * - WHAT of each: `toGuestIssue`, a closed list. A new column on `issues`
 *   does not reach a guest until someone adds it there.
 *
 * Reads go through the service client: a guest has no account for RLS to
 * key on. The caller has resolved the guest on a live, unlocked share
 * (lib/server/view-share-actor.ts).
 */

const BATCH_SIZE = 1000;

/** The visible set is computed once per request, whatever asks for it. */
const visibleByGuest = new WeakMap<ViewShareGuest, Promise<Issue[]>>();

async function readVisibleIssues(guest: ViewShareGuest): Promise<Issue[]> {
  const service = getServiceClient();
  const rows: Record<string, unknown>[] = [];
  for (let after: string | null = null; ;) {
    let query = issueStore(service).select(ISSUE_SELECT)
      .eq("project_id", guest.projectId).is("deleted_at", null)
      .order("id", { ascending: true }).limit(BATCH_SIZE);
    if (after) query = query.gt("id", after);
    const { data, error } = await query;
    if (error) throw new Error("Unable to read the shared view's issues");
    const batch = (data ?? []) as Record<string, unknown>[];
    rows.push(...batch);
    if (batch.length < BATCH_SIZE) break;
    after = batch[batch.length - 1].id as string;
  }
  const issues = rows.map(mapIssueRow) as unknown as Issue[];
  const visible = filterIssues(issues, guest.config, { myUserId: guest.myUserId })
    .filter((issue) => issue.status !== "triage");
  return inViewOrder(guest, issues, visible);
}

/**
 * The visible issues in the order the view's own board gives each column.
 *
 * The order is decided here, not in the guest's browser: the "smart" sort
 * reads what blocks what across the WHOLE project (a blocker the view hides,
 * an objective that blocks an issue), and a guest receives neither. The
 * comparator is the board's own (`boardComparatorFactory`), fed like the
 * project page feeds it, so the link and the application agree.
 */
async function inViewOrder(guest: ViewShareGuest, all: Issue[], visible: Issue[]): Promise<Issue[]> {
  const service = getServiceClient();
  const [relations, objectives] = await Promise.all([
    listIssueRelations(service, guest.projectId),
    objectiveStore(service).select("id, status").eq("project_id", guest.projectId).is("deleted_at", null),
  ]);
  if ("error" in relations || objectives.error) throw new Error("Unable to order the shared view's issues");
  const objectiveStatuses = new Map(
    ((objectives.data ?? []) as unknown as Pick<Objective, "id" | "status">[]).map((o) => [o.id, o.status]),
  );
  const context = boardBlockingContext(all, relations.relations as unknown as IssueRelation[], objectiveStatuses);
  const makeComparator = boardComparatorFactory(
    guest.config.sort,
    {
      relations: context.knownRelations,
      statusById: context.statusById,
      objectiveByIssue: context.objectiveByIssue,
    },
    guest.config.display.sortDirection ?? "asc",
  );
  const columns = new Map<string, Issue[]>();
  for (const issue of visible) {
    const column = columns.get(issue.status);
    if (column) column.push(issue);
    else columns.set(issue.status, [issue]);
  }
  // Same starting order as the board's columns before their comparator runs.
  const byPosition = (a: Issue, b: Issue) => a.position - b.position || a.number - b.number || a.id.localeCompare(b.id);
  return [...columns.values()].flatMap((column) => {
    const ordered = [...column].sort(byPosition);
    return ordered.sort(makeComparator(ordered));
  });
}

/** The full rows of the issues the view shows. Never sent as they are. */
function visibleIssues(guest: ViewShareGuest): Promise<Issue[]> {
  let read = visibleByGuest.get(guest);
  if (!read) {
    read = readVisibleIssues(guest);
    visibleByGuest.set(guest, read);
  }
  return read;
}

/**
 * An issue as a view guest receives it.
 *
 * Kept: what the card and the open ticket show a visitor (title,
 * description, status, priority, effort, due date, categories, objective,
 * who created it and who it is assigned to, the remote issue it mirrors).
 *
 * Withheld: the implementation plan, the personal cycle, the
 * recurrence series, the duplicate link, and the number of attachments.
 * `parent_id` only survives when the parent is in the view too, and a
 * mention travels without the label an old one stored, which may name a
 * target the view hides.
 */
export function toGuestIssue(issue: Issue, visibleIds: ReadonlySet<string>): Issue {
  return {
    id: issue.id,
    project_id: issue.project_id,
    number: issue.number,
    title: issue.title,
    description: withoutMentionLabels(issue.description),
    plan: null,
    status: issue.status,
    priority: issue.priority,
    effort: issue.effort,
    assignee_id: issue.assignee_id,
    objective_id: issue.objective_id,
    parent_id: issue.parent_id && visibleIds.has(issue.parent_id) ? issue.parent_id : null,
    duplicate_of_id: null,
    due_date: issue.due_date,
    recurrence: issue.recurrence,
    recurrence_interval: issue.recurrence_interval ?? 1,
    recurrence_series_id: null,
    position: issue.position,
    created_by: issue.created_by,
    integration_id: null,
    remote_provider: issue.remote_provider ?? null,
    remote_repo_id: null,
    remote_number: issue.remote_number ?? null,
    remote_url: issue.remote_url ?? null,
    created_at: issue.created_at,
    updated_at: issue.updated_at,
    completed_at: issue.completed_at,
    cycle_id: null,
    category_ids: issue.category_ids,
    resource_count: 0,
  };
}

/** The issues of the shared view, in board order. */
export async function listGuestIssues(guest: ViewShareGuest): Promise<Issue[]> {
  const issues = await visibleIssues(guest);
  const ids = new Set(issues.map((issue) => issue.id));
  return issues.map((issue) => toGuestIssue(issue, ids));
}

/** One issue of the shared view, or null when the view does not show it. */
export async function getGuestIssue(guest: ViewShareGuest, issueId: string): Promise<Issue | null> {
  const issues = await visibleIssues(guest);
  const issue = issues.find((candidate) => candidate.id === issueId);
  if (!issue) return null;
  return toGuestIssue(issue, new Set(issues.map((candidate) => candidate.id)));
}

/** Whether the shared view shows `issueId`. */
export async function guestSeesIssue(guest: ViewShareGuest, issueId: string): Promise<boolean> {
  return (await visibleIssues(guest)).some((issue) => issue.id === issueId);
}

/**
 * The relations between two issues the view shows. A relation whose other
 * end is hidden, or is not an issue (an objective), is left out: it would
 * name something the guest cannot open.
 */
export async function listGuestRelations(guest: ViewShareGuest): Promise<IssueRelation[]> {
  const [issues, result] = await Promise.all([
    visibleIssues(guest),
    listIssueRelations(getServiceClient(), guest.projectId),
  ]);
  if ("error" in result) throw new Error("Unable to read the shared view's relations");
  const ids = new Set(issues.map((issue) => issue.id));
  return (result.relations as unknown as (IssueRelation & {
    source_type?: string | null; target_type?: string | null;
  })[]).filter((relation) =>
    (relation.source_type ?? "issue") === "issue" && (relation.target_type ?? "issue") === "issue"
    && ids.has(relation.source_id) && ids.has(relation.target_id));
}

/** The categories a visible issue carries: name and color, like the card. */
export async function listGuestCategories(guest: ViewShareGuest): Promise<Category[]> {
  const issues = await visibleIssues(guest);
  const cited = new Set(issues.flatMap((issue) => issue.category_ids));
  if (cited.size === 0) return [];
  const { data, error } = await categoryStore(getServiceClient()).select("*")
    .eq("project_id", guest.projectId);
  if (error) throw new Error("Unable to read the shared view's categories");
  return ((data ?? []) as unknown as Category[])
    .filter((category) => cited.has(category.id))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((category) => ({
      id: category.id,
      project_id: category.project_id,
      name: category.name,
      color: category.color,
      position: category.position,
      created_at: category.created_at,
    }));
}

/**
 * The objectives a visible issue belongs to: their name, color and status,
 * like the card's badge. Their description, target date and lead stay inside
 * the project.
 */
export async function listGuestObjectives(guest: ViewShareGuest): Promise<Objective[]> {
  const issues = await visibleIssues(guest);
  const cited = new Set(issues.map((issue) => issue.objective_id).filter((id): id is string => !!id));
  if (cited.size === 0) return [];
  const { data, error } = await objectiveStore(getServiceClient()).select("*")
    .eq("project_id", guest.projectId).is("deleted_at", null);
  if (error) throw new Error("Unable to read the shared view's objectives");
  return ((data ?? []) as unknown as Objective[])
    .filter((objective) => cited.has(objective.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((objective) => guestObjective(objective));
}

function guestObjective(objective: Objective): Objective {
  return {
    id: objective.id,
    project_id: objective.project_id,
    name: objective.name,
    description: null,
    status: objective.status,
    lead_user_id: null,
    target_date: null,
    color: objective.color,
    created_at: objective.created_at,
    updated_at: objective.updated_at,
  };
}

/**
 * What the guest's board needs of the view: its columns, its order and its
 * display options. The other filters (members, categories, objectives,
 * integrations) name records of the project and are applied on the server,
 * so they stay there. Triage is never a guest's column.
 */
export function guestBoardConfig(config: ViewConfig): ViewConfig {
  const status = config.filters.status?.filter((value) => value !== "triage");
  return { filters: status ? { status } : {}, sort: config.sort, display: config.display };
}

/** The fields whose change a guest's activity log tells, old and new value included. */
const GUEST_EVENT_VALUE_FIELDS = new Set([
  "status", "priority", "effort", "assignee_id", "due_date", "recurrence",
]);
/** A change of text is told without the text: a log would bring back what was removed. */
const GUEST_EVENT_TEXT_FIELDS = new Set(["title", "description"]);
const GUEST_EVENT_TYPES = new Set(["created", "imported", "category_added", "category_removed"]);

/**
 * One line of an issue's activity as a view guest reads it, or null when the
 * line is not theirs to read.
 *
 * Kept: the creation, and the changes of what the guest sees on the issue,
 * with who made them (members are named to a guest by the members route).
 * Left out: the plan and its tasks, the personal cycle, the objective, parents,
 * sub-issues and relations (they name records the view may hide), pull
 * requests, commits and Numo's work.
 */
export function toGuestEvent(event: IssueEvent): IssueEvent | null {
  const update = event.type === "updated" && !!event.field
    && (GUEST_EVENT_VALUE_FIELDS.has(event.field) || GUEST_EVENT_TEXT_FIELDS.has(event.field));
  if (!update && !GUEST_EVENT_TYPES.has(event.type)) return null;
  const values = event.type !== "updated" || GUEST_EVENT_VALUE_FIELDS.has(event.field ?? "");
  return {
    id: event.id,
    issue_id: event.issue_id,
    actor_id: event.actor_id,
    type: event.type,
    field: event.field,
    from_value: values ? event.from_value : null,
    to_value: values ? event.to_value : null,
    via_assistant: event.via_assistant,
    via_mcp: event.via_mcp,
    api_key_name: event.api_key_name ?? null,
    api_key_agent: event.api_key_agent ?? null,
    integration_name: event.integration_name ?? null,
    // What the timeline reads to name an automatic author.
    via_smart_assign: event.via_smart_assign,
    smart_assign_ai: event.smart_assign_ai,
    via_smart_fill: event.via_smart_fill,
    via_automation: event.via_automation,
    forge_sync: event.forge_sync ?? null,
    created_at: event.created_at,
  };
}

/**
 * What a view guest may see of the mentions a text makes: the issues of the
 * view, the objectives those issues belong to, and the project's members by
 * name and portrait. Every other target (an issue the view hides, a page, a
 * pull request, another project) answers as unavailable, exactly like a
 * target that does not exist.
 */
export async function resolvedMentionsForViewGuest(
  guest: ViewShareGuest,
  refs: readonly MentionRef[],
): Promise<ResolvedMention[]> {
  const wants = (type: MentionRef["type"]) => refs.some((ref) => ref.type === type);
  const service = getServiceClient();
  const [issues, objectives, membersView, project] = await Promise.all([
    wants("issue") ? visibleIssues(guest) : [],
    wants("objective") ? listGuestObjectives(guest) : [],
    wants("member") ? projectMembersForGuest(guest.projectId) : null,
    wants("issue")
      ? service.from("projects").select("key").eq("id", guest.projectId).maybeSingle()
      : null,
  ]);
  if (project?.error) throw new Error("Unable to read the shared view's project");
  const key = typeof project?.data?.key === "string" ? project.data.key : null;
  const issueById = new Map(issues.map((issue) => [issue.id, issue]));
  const objectiveById = new Map(objectives.map((objective) => [objective.id, objective]));
  const memberById = new Map((membersView?.members ?? []).map((member) => [member.user_id, member]));
  return refs.map((ref): ResolvedMention => {
    const unavailable: ResolvedMention = { type: ref.type, id: ref.id, label: null };
    if (ref.type === "issue") {
      const issue = issueById.get(ref.id);
      return issue && key
        ? { type: ref.type, id: ref.id, label: issueIdentifier(key, issue.number),
            issueStatus: issue.status, projectId: guest.projectId }
        : unavailable;
    }
    if (ref.type === "objective") {
      const objective = objectiveById.get(ref.id);
      return objective
        ? { type: ref.type, id: ref.id, label: objective.name, status: objective.status,
            projectId: guest.projectId }
        : unavailable;
    }
    if (ref.type === "member") {
      const member = memberById.get(ref.id);
      return member?.full_name
        ? { type: ref.type, id: ref.id, label: member.full_name, seed: member.avatar_seed }
        : unavailable;
    }
    return unavailable;
  });
}
