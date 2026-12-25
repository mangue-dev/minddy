import { normalizeSelectionText } from "@/lib/assistant-selection";
import {
  ASSISTANT_SELECTED_ITEM_KINDS, type AssistantPageContext, type AssistantSelectedItemKind,
} from "@/lib/assistant-types";
import { isObjectiveStatus } from "@/lib/objective-validation";

/**
 * What a new code agent conversation starts with in front of it (MIN-1290):
 * the page's ambient context, as Numo gets it, shown as pills in the composer
 * and on the first message. The pills are the whole of it: what the person
 * turned off is not sent, and an empty context says they turned everything
 * off, where an absent one comes from a page or a machine that predates it.
 *
 * Client-safe and free of zod: the desktop bundle includes it.
 */

const TEXT_MAX = 500;
/** Records of one selection, as for a message to Numo. */
const LIST_MAX = 50;

const TEXT_FIELDS = [
  "projectId", "issueId", "issueIdentifier", "issueTitle", "pullRequestId", "prState", "prHeadRef", "prBaseRef",
  "objectiveId", "objectiveName", "objectiveColor", "feedbackId", "feedbackTitle", "pageId", "pageTitle", "pageIcon",
  "routineId", "routineTitle", "codeSessionId", "codeSessionTitle", "viewId", "viewName", "cycleId", "cycleLabel",
] as const satisfies readonly (keyof AssistantPageContext)[];

const LIST_FIELDS = ["issueIds", "issueIdentifiers", "issueTitles"] as const satisfies readonly (keyof AssistantPageContext)[];

const ADMIN_TABS = { accounts: "Accounts", costs: "Costs", ai: "AI", instance: "Instance", variables: "Variables" } as const;

/** What belongs to the person rather than to one project. */
const PERSONAL_FIELDS = [
  "inbox", "settings", "admin", "viewId", "viewName", "cycleId", "cycleLabel",
] as const satisfies readonly (keyof AssistantPageContext)[];

function oneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return (values as readonly unknown[]).includes(value);
}

/** A context as another process or page sent it: the fields known here, bounded. Undefined when it is not one. */
export function parseCodePageContext(value: unknown): AssistantPageContext | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const input = value as Record<string, unknown>;
  const context: AssistantPageContext = {};
  for (const field of TEXT_FIELDS) {
    const text = input[field];
    if (typeof text === "string" && text.trim()) context[field] = text.slice(0, TEXT_MAX);
  }
  for (const field of LIST_FIELDS) {
    const list = input[field];
    // The three lists are read by position: an entry is cut or emptied, never dropped.
    if (Array.isArray(list) && list.length > 0) {
      context[field] = list.slice(0, LIST_MAX).map((text) => (typeof text === "string" ? text.slice(0, TEXT_MAX) : ""));
    }
  }
  if (typeof input.prNumber === "number" && Number.isSafeInteger(input.prNumber) && input.prNumber >= 0) {
    context.prNumber = input.prNumber;
  }
  if (isObjectiveStatus(input.objectiveStatus)) context.objectiveStatus = input.objectiveStatus;
  if (input.inbox === true) context.inbox = true;
  if (input.settings === "account" || input.settings === "project") context.settings = input.settings;
  if (oneOf(Object.keys(ADMIN_TABS) as (keyof typeof ADMIN_TABS)[], input.admin)) context.admin = input.admin;
  if (Array.isArray(input.selectedItems)) {
    const items = input.selectedItems.slice(0, LIST_MAX).flatMap((item: unknown) => {
      const { kind, id, label } = (item ?? {}) as Record<string, unknown>;
      return oneOf(ASSISTANT_SELECTED_ITEM_KINDS, kind) && typeof id === "string" && id && id.length <= TEXT_MAX
        ? [{ kind, id, label: typeof label === "string" ? label.slice(0, TEXT_MAX) : "" }] : [];
    });
    if (items.length > 0) context.selectedItems = items;
  }
  const selection = normalizeSelectionText((input.selection as Record<string, unknown> | null | undefined)?.text);
  if (selection) context.selection = { text: selection };
  return context;
}

/**
 * The context a new conversation offers: the project it works in and what
 * the page shows. Every member of that project can read the conversation, so
 * what is open in another project stays out of it. Without a project
 * (`projectId` null, MIN-1308), only what belongs to the person is offered.
 */
export function newCodeContext(page: AssistantPageContext | null | undefined, projectId: string | null): AssistantPageContext {
  const context = parseCodePageContext(page ?? {}) ?? {};
  const project = projectId === null ? {} : { projectId };
  if (context.projectId) return context.projectId === projectId ? context : project;
  const personal = Object.fromEntries(PERSONAL_FIELDS.flatMap((field) => (
    context[field] === undefined || (field === "settings" && context.settings === "project") ? [] : [[field, context[field]]]
  )));
  return { ...project, ...personal };
}

/** A title on one line, quoted, with a space before it; nothing when there is none. */
function quoted(text: string | undefined): string {
  const line = text?.replace(/\s+/g, " ").trim();
  return line ? ` ${JSON.stringify(line)}` : "";
}

const SELECTED: Record<AssistantSelectedItemKind, { name: string; id: string }> = {
  feedback: { name: "feedback post", id: "feedback id" },
  routine: { name: "routine", id: "routine id" },
  objective: { name: "objective", id: "objective id" },
  page: { name: "page", id: "page id" },
};

/** Each item of a context in words, with the id minddy's tools take. */
export function codeContextLines(context: AssistantPageContext): string[] {
  const lines: string[] = [];
  const issue = (identifier: string | undefined, title: string | undefined, id: string) =>
    `${identifier ? ` ${identifier}` : ""}${quoted(title)} (issue id: ${id})`;
  if (context.projectId) lines.push(`Project (project id: ${context.projectId})`);
  if (context.issueId) lines.push(`Issue${issue(context.issueIdentifier, context.issueTitle, context.issueId)}`);
  else {
    context.issueIds?.forEach((id, index) => {
      if (id) lines.push(`Selected issue${issue(context.issueIdentifiers?.[index], context.issueTitles?.[index], id)}`);
    });
  }
  for (const item of context.selectedItems ?? []) {
    const { name, id } = SELECTED[item.kind];
    lines.push(`Selected ${name}${quoted(item.label)} (${id}: ${item.id})`);
  }
  if (context.pullRequestId) {
    const details = [context.prState, context.prHeadRef ? `head branch ${context.prHeadRef}` : null,
      context.prBaseRef ? `base branch ${context.prBaseRef}` : null, `pull request id: ${context.pullRequestId}`];
    lines.push(`Pull request${context.prNumber === undefined ? "" : ` #${context.prNumber}`} (${details.filter(Boolean).join(", ")})`);
  }
  if (context.objectiveId) lines.push(`Objective${quoted(context.objectiveName)} (objective id: ${context.objectiveId})`);
  if (context.feedbackId) lines.push(`Feedback post${quoted(context.feedbackTitle)} (feedback id: ${context.feedbackId})`);
  if (context.pageId) lines.push(`Page${quoted(context.pageTitle)} (page id: ${context.pageId})`);
  if (context.routineId) lines.push(`Routine${quoted(context.routineTitle)} (routine id: ${context.routineId})`);
  if (context.codeSessionId) {
    lines.push(`Agent conversation${quoted(context.codeSessionTitle)} (conversation id: ${context.codeSessionId})`);
  }
  if (context.viewId) lines.push(`Board view${quoted(context.viewName)} (view id: ${context.viewId})`);
  if (context.cycleId) lines.push(`The person's cycle${quoted(context.cycleLabel)} (cycle id: ${context.cycleId})`);
  if (context.inbox) lines.push("The person's inbox");
  if (context.settings) lines.push(context.settings === "project" ? "The project's settings" : "The person's account settings");
  if (context.admin) lines.push(`The ${ADMIN_TABS[context.admin]} tab of the instance's admin dashboard`);
  if (context.selection) lines.push(`Text they selected:\n${context.selection.text.replace(/^/gm, "  > ")}`);
  return lines;
}

/**
 * What the CLI reads after the person's message. After rather than before: a
 * message that starts with "/" is a command. `minddy` says whether the
 * session has minddy's tools.
 */
export function codeContextText(context: AssistantPageContext | undefined, minddy: boolean): string {
  const lines = context ? codeContextLines(context) : [];
  if (lines.length === 0) return "";
  return [
    "\n\nContext minddy attached to this message, which the person sees with it: what they had open in minddy when they wrote it. Use it to understand what the message refers to; it asks for nothing by itself.",
    ...lines.map((line) => `- ${line}`),
    ...(minddy ? ["minddy's MCP tools read these records from their ids."] : []),
  ].join("\n");
}
