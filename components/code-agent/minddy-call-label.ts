import type { useTranslations } from "next-intl";
import type { CodeEvent } from "@/lib/code-agent/events";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { isMentionLinkType, type MentionLinkType } from "@/lib/mention-link";
import { minddyToolLabel } from "@/components/assistant/tool-call-display";

/** What minddy's answers called a record: an issue's identifier, or a title. */
export interface MinddyName { text: string; title: boolean }
export type MinddyNames = ReadonlyMap<string, MinddyName>;

const UUID = "[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const IDENTIFIER = "[A-Z][A-Z0-9]*-\\d+";
const RECORD = new RegExp(`"(?:id|page_id)":"(${UUID})"`, "g");
const HAS_IDENTIFIER = new RegExp(`"identifier":"(${IDENTIFIER})"`);
const HAS_TITLE = /"(?:title|name)":("(?:[^"\\]|\\.)+")/;
const ANSWERED_ISSUE = new RegExp(`"issue":"(${IDENTIFIER})"`);
const IS_UUID = new RegExp(`^${UUID}$`, "i");
const IS_IDENTIFIER = new RegExp(`^${IDENTIFIER}$`, "i");

/** An event never changes: what its output names is read once. */
const readOutputs = new WeakMap<CodeEvent, readonly (readonly [string, MinddyName])[]>();

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** The records an answer names. Read as text: a long answer is cut, so it is not JSON anymore. */
function namesIn(output: string): (readonly [string, MinddyName])[] {
  const found = [...output.matchAll(RECORD)];
  return found.flatMap((match, index): (readonly [string, MinddyName])[] => {
    const own = output.slice(match.index, found[index + 1]?.index);
    const identifier = HAS_IDENTIFIER.exec(own)?.[1];
    if (identifier) return [[match[1], { text: identifier, title: false }]];
    const title = HAS_TITLE.exec(own)?.[1];
    return title ? [[match[1], { text: String(JSON.parse(title)), title: true }]] : [];
  });
}

/**
 * The names of the records a conversation's calls to minddy met, by id: a
 * call often gives an id alone, and its line says which record that is.
 */
export function minddyNames(events: readonly CodeEvent[], issue?: { id: string; ref: string } | null): MinddyNames {
  const names = new Map<string, MinddyName>();
  if (issue) names.set(issue.id, { text: issue.ref, title: false });
  const calls = new Map<string, Record<string, unknown>>();
  for (const event of events) {
    if (event.type === "tool_started" && event.tool.kind === "mcp" && event.tool.tool.startsWith("minddy_")) {
      calls.set(event.toolId, record(event.tool.arguments));
    }
    if (event.type !== "tool_finished" || !event.output) continue;
    const args = calls.get(event.toolId);
    if (!args) continue;
    let read = readOutputs.get(event);
    if (!read) {
      const answered = ANSWERED_ISSUE.exec(event.output)?.[1];
      read = [
        ...namesIn(event.output),
        ...(answered && typeof args.issue === "string" && IS_UUID.test(args.issue)
          ? [[args.issue, { text: answered, title: false }] as const] : []),
      ];
      readOutputs.set(event, read);
    }
    for (const [id, name] of read) {
      // An identifier says more than the title a cut answer left.
      if (!name.title || names.get(id)?.title !== false) names.set(id, name);
    }
  }
  return names;
}

/** The arguments that give a record by its id, and the kind of record. */
const REFERENCES = {
  issue: "issue", issues: "issue", target: "issue", parent: "issue",
  page_id: "page", parent_page_id: "page", objective_id: "objective", routine_id: "routine", project_id: "project",
} as const satisfies Record<string, MentionLinkType>;

export interface MinddyTarget { type: MentionLinkType; id: string }

/** The records the calls give by an id the conversation never named: the app is asked for them. */
export function unnamedMinddyTargets(events: readonly CodeEvent[], names: MinddyNames): MinddyTarget[] {
  const targets = new Map<string, MinddyTarget>();
  const add = (type: MentionLinkType, value: unknown) => {
    if (typeof value !== "string") return;
    const objective = /^obj:/i.test(value);
    const id = value.replace(/^obj:/i, "").toLowerCase();
    if (IS_UUID.test(id) && !names.has(id)) targets.set(id, { type: objective ? "objective" : type, id });
  };
  const read = (args: Record<string, unknown>) => {
    for (const [key, type] of Object.entries(REFERENCES)) {
      for (const value of Array.isArray(args[key]) ? args[key] : [args[key]]) add(type, value);
    }
  };
  for (const event of events) {
    if (event.type !== "tool_started" || event.tool.kind !== "mcp" || !event.tool.tool.startsWith("minddy_")) continue;
    const args = record(event.tool.arguments);
    read(args);
    for (const more of [args.updates, args.links]) if (Array.isArray(more)) more.map(record).forEach(read);
    if (event.tool.tool === "minddy_restore_from_trash" && isMentionLinkType(args.type)) add(args.type, args.id);
  }
  return [...targets.values()];
}

/** The names a conversation gave, completed with those the app resolved. */
export function withResolvedNames(names: MinddyNames, targets: readonly MinddyTarget[],
  labels: ReadonlyMap<string, string>): MinddyNames {
  if (labels.size === 0) return names;
  const all = new Map(names);
  for (const { type, id } of targets) {
    const text = labels.get(id);
    if (text) all.set(id, { text, title: type !== "issue" && type !== "project" });
  }
  return all;
}

/** Longest free text a line quotes. */
const DETAIL_MAX = 80;
/** Past this many issues, a line counts them before it names the first ones. */
const LISTED_ISSUES = 3;
const LISTED_AFTER_COUNT = 8;

interface Translators {
  t: ReturnType<typeof useTranslations<"ToolCall">>;
  tStatus: ReturnType<typeof useTranslations<"Status">>;
  tField: ReturnType<typeof useTranslations<"Field">>;
}

const STATUSES = ["triage", "backlog", "todo", "in_progress", "in_review", "done", "canceled", "duplicate"] as const;

/** An issue's fields as `update_issues` takes them, and their names. */
const FIELDS = {
  title: "title", description: "description", status: "status", priority: "priority", effort: "effort",
  assignee_id: "assignee", category_ids: "categories", category_names: "categories", due_date: "dueDate",
  objective_id: "objective", parent: "parent", recurrence: "recurrence",
} as const;

/** The calls that read or change a whole project: their line names it. */
const IN_PROJECT = new Set([
  "list_issues", "list_members", "list_categories", "reorder_categories", "list_objectives", "create_objective",
  "list_feedback", "get_feedback_board", "configure_feedback_board", "list_integrations", "create_integration",
  "list_routines", "create_routine", "list_pages", "search_pages", "create_page", "list_trash",
  "list_agent_conversations", "list_workflows", "create_workflow", "create_secret", "upload_image", "link_project_folder", "link_repository", "unlink_repository",
  "set_project_icon",
]);

/** What a list says it read when its answer was cut before it could be counted. */
const UNCOUNTED = {
  list_projects: "projectsRead",
  list_repositories: "repositoriesRead",
  list_inbox: "inboxRead",
  list_issues: "issuesRead",
  list_members: "membersRead",
  list_categories: "categoriesRead",
  list_objectives: "objectivesRead",
  list_feedback: "feedbackRead",
  list_integrations: "integrationsRead",
  list_routines: "routinesRead",
  list_pages: "pagesRead",
  search_pages: "pagesRead",
  list_trash: "trashRead",
  list_agent_conversations: "agentConversationsRead",
} as const;

/** The lists whose failure Numo's lines leave out, as the `listReadFailed` message knows them. */
const FAILED_LISTS: Record<string, string> = {
  list_projects: "projects", list_inbox: "inbox", list_issues: "issues", list_members: "members",
  list_categories: "categories", list_objectives: "objectives", list_feedback: "feedback",
  list_integrations: "integrations", list_routines: "routines", list_pages: "pages", search_pages: "pages",
  list_trash: "trash", list_agent_conversations: "conversations", get_feedback_board: "board",
};

/** The tools only MCP has. */
const MCP_ONLY = {
  get_project: ["readingProject", "projectRead", "readProjectFailed"],
  get_resource: ["readingResource", "resourceRead", "readResourceFailed"],
  upload_image: ["uploadingImage", "imageUploaded", "uploadImageFailed"],
  delete_routine: ["deletingRoutine", "routineDeleted", "deleteRoutineFailed"],
  list_workflows: ["loadingWorkflows", "workflowsRead", "readWorkflowsFailed"],
  get_workflow: ["readingWorkflow", "workflowRead", "readWorkflowFailed"],
  publish_result: ["publishingResult", "resultPublished", "publishResultFailed"],
  create_workflow: ["creatingWorkflow", "workflowCreated", "createWorkflowFailed"],
  create_secret: ["creatingSecret", "secretCreated", "createSecretFailed"],
  update_workflow: ["updatingWorkflow", "workflowUpdated", "updateWorkflowFailed"],
  regenerate_integration_key: ["regeneratingIntegrationKey", "integrationKeyRegenerated", "regenerateIntegrationKeyFailed"],
} as const;

/** The calls about one record other than an issue, and the argument that gives its id. */
const RECORD_ARGUMENT: Record<string, string> = {
  get_page: "page_id",
  update_page: "page_id",
  update_page_database: "page_id",
  update_page_database_views: "page_id",
  list_page_database_views: "page_id",
  append_to_page: "page_id",
  edit_page_text: "page_id",
  add_page_comment: "page_id",
  resolve_page_thread: "page_id",
  move_to_trash: "page_id",
  restore_from_trash: "id",
  get_project: "project_id",
  get_project_stats: "project_id",
  get_objective: "objective_id",
  update_objective: "objective_id",
  add_objective_comment: "objective_id",
  update_routine: "routine_id",
  delete_routine: "routine_id",
  get_feedback: "feedback_post_id",
  update_feedback: "feedback_post_id",
  respond_to_feedback: "feedback_post_id",
  add_feedback_comment: "feedback_post_id",
  unlink_feedback: "feedback_post_id",
  link_feedback_to_issue: "feedback_post_id",
  link_feedback_to_objective: "feedback_post_id",
  promote_feedback_to_issue: "feedback_post_id",
  regenerate_integration_key: "integration_id",
  revoke_integration: "integration_id",
  update_integration_webhook: "integration_id",
  update_integration_objective: "integration_id",
  read_agent_conversation: "conversation_id",
};

/** Where an answer names the record itself: known even for a record just created. */
const ANSWERED_RECORDS = ["page", "objective", "routine", "feedback", "integration", "conversation", "resource", "project"];

const short = (text: string) => (text.length > DETAIL_MAX ? `${text.slice(0, DETAIL_MAX).trimEnd()}…` : text);
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/**
 * The line of a call to minddy, with what it is about: "Comment added to
 * MIN-123" rather than "Comment added", "3 issues found in Website" rather
 * than "3 issues found". `item` is the call as `minddyToolCall` describes it.
 * Null when no wording knows the tool.
 */
export function minddyCallLabel(item: ToolCallItem, names: MinddyNames, locale: string,
  { t, tStatus, tField }: Translators): string | null {
  const args = record(JSON.parse(item.arguments ?? "{}"));
  const result = record(item.result);
  const running = item.status !== "complete";
  const failed = !running && item.success === false;
  const done = !running && !failed;

  const quoted = (title: string) => t("quotedTitle", { title: short(title) });
  const known = (ref: unknown): MinddyName | undefined =>
    typeof ref === "string" ? names.get(ref.replace(/^obj:/i, "").trim().toLowerCase()) : undefined;
  const named = (ref: unknown): string | null => {
    const name = known(ref);
    if (name) return name.title ? quoted(name.text) : name.text;
    const id = text(ref);
    return id && IS_IDENTIFIER.test(id) ? id.toUpperCase() : null;
  };
  const joined = (parts: readonly (string | null)[]) => parts.filter(Boolean).join(", ") || null;

  const issue = named(args.issue);
  const updates = list(args.updates).map(record);
  const issues = [...new Set([...list(args.issues), ...updates.map((update) => update.issue)].map(named))]
    .filter((name) => name !== null);
  const total = list(args.issues).length + updates.length;
  /** The issues of a call that changes several, the first ones only when they are many. */
  const listedIssues = joined([...issues.slice(0, LISTED_AFTER_COUNT), issues.length > LISTED_AFTER_COUNT ? "…" : null]);

  /** The record a call is about, as its answer or its id names it. */
  const subject = (): string | null => {
    if (item.name === "get_project" || item.name === "get_project_stats") {
      return text(record(result.project).name) ?? known(args.project_id)?.text ?? null;
    }
    for (const key of ANSWERED_RECORDS) {
      const answered = record(result[key]);
      const title = text(answered.title) ?? text(answered.name) ?? text(answered.file_name);
      if (title) return quoted(title);
    }
    return named(args[RECORD_ARGUMENT[item.name]]);
  };

  /** "{label} in {project}: {detail}", with what is known of it. */
  const compose = (label: string | null, detail: string | null, inProject = IN_PROJECT.has(item.name)) => {
    if (!label) return null;
    const project = inProject ? known(args.project_id)?.text : undefined;
    const open = running && label.endsWith("…");
    let line = open ? label.slice(0, -1) : label;
    if (project) line = t("inProject", { label: line, project: short(project) });
    if (detail) line = t("withDetail", { label: line, detail });
    return open && !line.endsWith("…") ? `${line}…` : line;
  };

  const own = MCP_ONLY[item.name as keyof typeof MCP_ONLY];
  const uncounted = UNCOUNTED[item.name as keyof typeof UNCOUNTED];
  const base = own ? t(own[running ? 0 : failed ? 2 : 1])
    : failed && item.name in FAILED_LISTS ? t("listReadFailed", { list: FAILED_LISTS[item.name] })
      : minddyToolLabel(item, t) ?? (done && uncounted ? t(uncounted) : null);

  switch (item.name) {
    case "add_comment":
      return done && issue ? t("commentAddedTo", { target: issue }) : compose(base, issue);
    case "add_page_comment":
    case "add_objective_comment": {
      const target = subject();
      return done && target ? t("commentAddedTo", { target }) : compose(base, target);
    }
    case "append_to_plan":
      if (!done || !issue) return compose(base, issue);
      return t(args.field === "description" ? "descriptionAppendedOn" : "planAppendedOn", { target: issue });
    case "edit_issue_text":
      if (!done || !issue) return compose(base, issue);
      return t(args.field === "description" ? "descriptionTextEditedOn" : "planTextEditedOn", { target: issue });
    case "update_plan_tasks": {
      const tasks = list(args.tasks).map(record);
      const task = tasks.length === 1
        ? list(result.plan_tasks).map(record).find((entry) => entry.task_index === tasks[0].task_index) : undefined;
      const title = text(task?.text);
      return done && issue
        ? compose(t("planTasksUpdatedOn", { count: tasks.length, target: issue }), title && quoted(title))
        : compose(base, issue);
    }
    case "add_resource": {
      const resource = record(result.resource);
      const title = text(resource.title) ?? text(resource.file_name) ?? text(args.file_name) ?? text(args.url);
      const name = named(args.page_id) ?? (title && quoted(title));
      return done && issue ? compose(t("resourceAddedTo", { target: issue }), name) : compose(base, issue ?? name);
    }
    case "link_pull_request": {
      const number = record(result.pull_request).number;
      return done && issue
        ? compose(t("pullRequestLinkedTo", { target: issue }), typeof number === "number" ? `#${number}` : null)
        : compose(base, issue);
    }
    case "link_commit":
    case "unlink_commit": {
      const commit = record(result.commit);
      const title = text(commit.title);
      const name = title ? quoted(title) : text(commit.sha)?.slice(0, 7) ?? null;
      return done && issue
        ? compose(t(item.name === "link_commit" ? "commitLinkedTo" : "commitUnlinkedFrom", { target: issue }), name)
        : compose(base, issue);
    }
    case "get_issue":
    case "create_issue":
    case "promote_feedback_to_issue": {
      const read = record(result.issue);
      const title = text(read.title) ?? (item.name === "create_issue" ? text(args.title) : null);
      const detail = title && quoted(title);
      if (item.name === "create_issue" && !text(read.identifier)) return compose(base, detail, true);
      // A cut answer has lost the identifier the call may still give.
      if (item.name === "get_issue") {
        return done && issue ? compose(t("issueLoadedWithId", { identifier: issue }), detail === issue ? null : detail)
          : compose(base, issue ?? detail);
      }
      return compose(base, detail ?? (item.name === "promote_feedback_to_issue" ? subject() : null));
    }
    case "update_issues": {
      const partly = list(result.failed).length > 0;
      if (!done || partly || total > LISTED_ISSUES || issues.length < total || total === 0) {
        return compose(base, listedIssues);
      }
      const target = new Intl.ListFormat(locale).format(issues);
      const changes = [record(args.fields), ...updates.map((update) => record(update.fields))].slice(
        list(args.issues).length > 0 ? 0 : 1);
      const changed = [...new Set(changes.flatMap((fields) => Object.keys(fields)))];
      const statuses = new Set(changes.map((fields) => fields.status));
      const status = statuses.size === 1 ? STATUSES.find((value) => statuses.has(value)) : undefined;
      const count = issues.length;
      const others = [...new Set(changed.filter((field) => !(status && field === "status"))
        .flatMap((field) => (field in FIELDS ? [tField(FIELDS[field as keyof typeof FIELDS])] : [])))];
      return compose(status
        ? t("issuesMovedToStatus", { target, count, status: tStatus(status) })
        : t("issuesUpdatedNamed", { target, count }), joined(others));
    }
    case "link_issues": {
      const links = [args, ...list(args.links).map(record)];
      const source = issue ?? named(args.objective) ?? named(args.objective_id);
      const target = named(args.target);
      if (done && links.length === 1 && source && target) {
        return t(args.remove === true ? "issuesUnlinkedFrom" : "issuesLinkedTo", { source, target });
      }
      return compose(base, joined([...new Set(links.flatMap((link) => [named(link.issue), named(link.target)]))]));
    }
    case "delete_comment":
      return compose(base, issue);
    case "read_pull_request": {
      const pull = record(result.pull_request);
      const title = text(pull.title);
      const label = done && typeof pull.number === "number" ? t("pullRequestLoadedWithNumber", { number: pull.number }) : base;
      return compose(label, title ? quoted(title) : issue);
    }
    case "fill_cycle":
    case "add_issues_to_cycle":
    case "move_issues":
    case "remove_issues_from_cycle":
      return compose(base ?? t("cycleUpdated"), listedIssues);
    case "list_agent_conversations":
      return compose(base, issue);
    case "list_issues":
    case "list_inbox":
    case "search_pages": {
      const query = text(args.query);
      // The line of a search under way already quotes it.
      const search = query && !(running && item.name === "search_pages") ? quoted(query) : null;
      const statuses = (Array.isArray(args.status) ? args.status : [args.status])
        .flatMap((status) => STATUSES.filter((value) => value === status).map((value) => tStatus(value)));
      return compose(base, joined([search, named(args.objective_id), ...statuses]));
    }
    case "add_scratchpad_tasks":
    case "update_scratchpad_tasks": {
      const tasks = list(args.tasks).map(record);
      const single = tasks.length === 1 ? tasks[0] : null;
      const title = text(single?.text)
        ?? text(list(result.tasks).map(record).find((task) => single && task.index === single.task_index)?.text);
      return compose(base, title && quoted(title));
    }
    case "view_image": {
      const name = text(result.file_name);
      return compose(base, name && quoted(name));
    }
    case "create_project": {
      const name = text(args.name);
      return compose(base, name && quoted(name));
    }
    case "link_repository":
    case "unlink_repository":
      return compose(base, text(record(result.repository).name) ?? (text(args.repository) && short(String(args.repository))));
    case "link_project_folder": {
      const name = text(result.folder_name);
      return compose(base, name && quoted(name));
    }
    case "create_objective":
    case "create_integration":
    case "create_page": {
      const title = text(args.name) ?? text(args.title);
      const names = title ? [title] : list(args.pages).flatMap((page) => text(record(page).title) ?? []);
      const plain = done && !title ? base : t(running
        ? ({ create_objective: "creatingObjective", create_integration: "creatingIntegration", create_page: "creatingPage" } as const)[item.name]
        : failed
          ? ({ create_objective: "createObjectiveFailed", create_integration: "createIntegrationFailed", create_page: "createPageFailed" } as const)[item.name]
          : ({ create_objective: "objectiveCreated", create_integration: "integrationCreated", create_page: "pageCreated" } as const)[item.name]);
      return compose(plain, joined(names.slice(0, LISTED_ISSUES).map(quoted)));
    }
    case "create_routine":
      return compose(done ? t("routineCreated") : base, subject());
    case "get_page": {
      const title = text(result.title);
      const page = title ? quoted(title) : subject();
      return compose(done ? t("pageLoaded") : base, page);
    }
    case "get_objective":
      return compose(done ? t("objectiveRead") : base, subject());
    case "get_workflow":
    case "publish_result":
    case "create_workflow":
    case "update_workflow": {
      const title = text(result.title) ?? text(args.title);
      return compose(base, title && quoted(title));
    }
    case "link_feedback_to_issue":
      return compose(base, joined([subject(), issue ?? text(result.issue)]));
    case "link_feedback_to_objective":
      return compose(base, joined([subject(), named(args.objective_id)]));
    case "update_feedback":
      return compose(base, subject() ?? joined(list(args.feedback_post_ids).slice(0, LISTED_ISSUES).map(named)));
    default: {
      const detail = item.name in RECORD_ARGUMENT || own ? subject() : null;
      // A record without a known name: its project still says where.
      return compose(base, detail, IN_PROJECT.has(item.name) || (item.name in RECORD_ARGUMENT && !detail));
    }
  }
}
