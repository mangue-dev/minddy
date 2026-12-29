"use client";

import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, Book02Icon, CancelCircleIcon, Comment01Icon, FilterIcon, GitBranchIcon, HierarchyIcon,
} from "@hugeicons/core-free-icons";
import { BUILD_KIND_ICONS } from "@/components/agent/build-kind-icons";
import { BOARD_ICON, MCP_ICON, PULL_REQUEST_ICON, SCRATCHPAD_ICON } from "@/components/feature-icons";
import { Markdown } from "@/components/markdown";
import { MentionRow, RecordRow } from "@/components/mention-row";
import { TaskCheckbox } from "@/components/scratchpad/task-checkbox";
import { GROUP_SURFACE } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { TruncatedText } from "@/components/ui/truncated-text";
import { Unfold } from "@/components/ui/unfold";
import { SELECTED_ITEMS_CHIP_KEY } from "@/lib/assistant-context";
import type { AssistantPageContext } from "@/lib/assistant-types";
import { readMinddyPrompt, type MinddyPrompt } from "@/lib/minddy-prompt";
import { parsePlan, taskStruck } from "@/lib/plan";
import { templateValues } from "@/lib/template-values";
import { cn } from "@/lib/utils";

type Icon = typeof CancelCircleIcon;

/** The rows of a list the card shows; the full message has the others. */
const ROWS_MAX = 6;
/** Every line of the card, the record's included, keeps the same step. */
const LINES = "flex flex-col gap-2";

/** A pull request the conversation knows, by the reference its forge gives it: `#12` or `!12`. */
export interface PromptPullRequest {
  id: string;
  ref: string;
}

/** The pull requests of the conversation on screen, so a card can link the one its message names. */
export const PromptPullRequestsContext = createContext<readonly PromptPullRequest[]>([]);

const ISSUE_CHIPS = ["project", "issue", "issues"];
const PULL_REQUEST_CHIPS = ["project", "pull_request"];
const PAGE_CHIPS = ["project", "page", SELECTED_ITEMS_CHIP_KEY];

/** What a card says, whatever message it stands for. */
interface PromptCardContent {
  icon: Icon;
  title: string;
  /** Something failed: the card's one color. */
  failed?: boolean;
  /** A fact about the whole request, at the end of the title's line. */
  meta?: string | null;
  /** The issue, pull request or pages it is about, a line each. */
  record?: ReactNode;
  /** The chips of the message's context (lib/assistant-context.ts) that `record` already says. */
  recordChips?: readonly string[];
  /** What the person wrote, or what there is to handle. */
  details?: ReactNode;
}

/**
 * What a message minddy wrote says on its card, or null for any other
 * message, which stays a bubble (MIN-1359).
 */
export function usePromptCard(text: string | null, context: AssistantPageContext | null | undefined): PromptCardContent | null {
  const prompt = useMemo(() => (text ? readMinddyPrompt(text) : null), [text]);
  const written = usePromptContent(prompt, context);
  const asked = useAskedContent(prompt ? null : text, context);
  return written ?? asked;
}

/** The prompts written in English whatever the interface's language (lib/minddy-prompt.ts). */
function usePromptContent(prompt: MinddyPrompt | null, context: AssistantPageContext | null | undefined): PromptCardContent | null {
  const t = useTranslations("PromptCard");
  const tIssue = useTranslations("IssueUI");
  const tDelivery = useTranslations("PromptDelivery");
  const tPr = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  if (!prompt) return null;
  switch (prompt.kind) {
    case "auto_fix":
      return {
        icon: CancelCircleIcon,
        failed: true,
        title: prompt.failed > 0
          ? tPr("cardChecksFailed", { count: prompt.failed }) : tPr("cardSecurityFlagged", { count: prompt.flagged }),
        recordChips: PULL_REQUEST_CHIPS,
        meta: t("autoFixAttempt", { attempt: prompt.attempt, max: prompt.max }),
        details: prompt.failed > 0 && prompt.flagged > 0
          ? <Rows rows={[{ icon: BUILD_KIND_ICONS.security, text: tPr("cardSecurityFlagged", { count: prompt.flagged }) }]} />
          : undefined,
        record: <PullRequestRecord reference={prompt.reference} context={context} />,
      };
    case "issue": {
      const titles = {
        plan: tIssue("actionWritePlan"),
        review_plan: tIssue("actionReviewPlan"),
        implement: tIssue("actionImplement"),
        verify: tIssue("actionVerifyImplementation"),
        comments: tDelivery("actionComments"),
      };
      return {
        icon: BUILD_KIND_ICONS[prompt.action === "review_plan" ? "plan" : prompt.action],
        title: titles[prompt.action],
        recordChips: ISSUE_CHIPS,
        ...issueRecord(prompt.identifier, context),
      };
    }
    case "issue_request":
      return {
        icon: BUILD_KIND_ICONS.custom,
        title: t("customRequest"),
        recordChips: ISSUE_CHIPS,
        ...issueRecord(prompt.identifier, context),
        details: <Words text={prompt.request} />,
      };
    case "pull_request_fix": {
      const rows = [
        ...prompt.checks.map((name) => ({ icon: CancelCircleIcon, text: name, failed: true })),
        ...(prompt.conversations > 0
          ? [{ icon: Comment01Icon, text: t("conversations", { count: prompt.conversations }) }] : []),
        ...(prompt.outOfDate ? [{ icon: GitBranchIcon, text: tPr("readinessBranchOutOfDate") }] : []),
      ];
      return {
        icon: BUILD_KIND_ICONS.fix,
        title: tPr(prompt.numo ? "fixWithNumo" : "cardFix"),
        recordChips: PULL_REQUEST_CHIPS,
        record: <PullRequestRecord {...prompt.pullRequest} context={context} />,
        details: <Rows rows={rows} />,
      };
    }
    case "pull_request_security":
      return {
        icon: BUILD_KIND_ICONS.security,
        title: tPr("securityCheckFindings"),
        recordChips: PULL_REQUEST_CHIPS,
        record: <PullRequestRecord {...prompt.pullRequest} context={context} />,
        details: <Rows rows={prompt.files.map((file) => ({ icon: BUILD_KIND_ICONS.security, text: file }))} />,
      };
    case "pull_request_review":
      return {
        icon: BUILD_KIND_ICONS.review,
        title: tDelivery("actionReviewPullRequest"),
        recordChips: PULL_REQUEST_CHIPS,
        record: <PullRequestRecord {...prompt.pullRequest} context={context} />,
      };
    case "pull_request_feedback":
      return {
        icon: BUILD_KIND_ICONS.comments,
        title: t("reviewComments"),
        recordChips: PULL_REQUEST_CHIPS,
        record: <PullRequestRecord {...prompt.pullRequest} context={context} />,
        details: <Rows rows={prompt.places.map((place) => ({ icon: Comment01Icon, text: place }))} />,
      };
    case "notes": {
      const titles = {
        notebook: tCommon("mentionScratchpad"),
        notebook_section: t("notebookSection"),
        notebook_task: t("notebookTask"),
        page: t("pagePassage"),
        page_task: t("pageTask"),
      };
      const fromPage = prompt.from === "page" || prompt.from === "page_task";
      return {
        icon: SCRATCHPAD_ICON,
        title: titles[prompt.from],
        recordChips: fromPage ? PAGE_CHIPS : undefined,
        meta: prompt.section,
        record: prompt.page ? <PagesRecord title={prompt.page} context={context} /> : null,
        details: <Notes notes={prompt.notes} />,
      };
    }
    case "integration": {
      const titles = { board: t("integrationBoard"), api: t("integrationFeedback"), issues: t("integrationIssues") };
      return { icon: MCP_ICON, title: titles[prompt.mode] };
    }
    // The person's own words, with what they do with them: a bubble (chat-message.tsx).
    case "workflow":
      return null;
  }
}

/**
 * The requests a button writes in the interface's language. Read in another
 * language, one stays a bubble: its words are all there is to tell it by.
 */
function useAskedContent(text: string | null, context: AssistantPageContext | null | undefined): PromptCardContent | null {
  const t = useTranslations("PromptCard");
  const tNotebook = useTranslations("Scratchpad");
  const tPages = useTranslations("Pages");
  const tIssue = useTranslations("IssueUI");
  const tBoard = useTranslations("Board");
  const tCode = useTranslations("CodeAgent");
  const tStarters = useTranslations("Assistant");
  return useMemo(() => {
    if (!text) return null;
    if (text === tCode("createPullRequestMessage")) return { icon: PULL_REQUEST_ICON, title: tCode("createPullRequest") };
    const note = templateValues(["note"], (values) => tNotebook("promotePrompt", values), text);
    if (note) return { icon: SCRATCHPAD_ICON, title: tPages("promoteToIssue"), details: <Notes notes={note.note} /> };
    const task = templateValues(["page", "note"], (values) => tPages("promotePrompt", values), text);
    if (task) {
      return {
        icon: SCRATCHPAD_ICON, title: tPages("promoteToIssue"),
        recordChips: PAGE_CHIPS,
        record: <PagesRecord title={task.page} context={context} />, details: <Notes notes={task.note} />,
      };
    }
    const page = templateValues(["page"], (values) => tPages("promotePagePrompt", values), text);
    const pages = templateValues(["pages"],
      (values) => tPages("promotePagesPrompt", { ...values, count: context?.selectedItems?.length ?? 1 }), text);
    if (page || pages) {
      return {
        icon: SCRATCHPAD_ICON, title: tPages("promoteToIssue"), recordChips: PAGE_CHIPS,
        record: <PagesRecord title={page?.page ?? pages?.pages ?? ""} context={context} />,
      };
    }
    const split = templateValues(["identifier"], (values) => tIssue("splitWithNumoPrompt", values), text);
    if (split) {
      return {
        icon: HierarchyIcon, title: tStarters("starters.issue.s3.title"),
        recordChips: ISSUE_CHIPS,
        ...issueRecord(split.identifier, context),
      };
    }
    const view = templateValues(["name", "description"], (values) => tBoard("aiBuildViewPrompt", values), text);
    if (view) {
      return {
        icon: BOARD_ICON, title: t("setUpView"),
        recordChips: ["view"],
        meta: view.name, details: <Words text={view.description} />,
      };
    }
    const filters = templateValues(["wish"], (values) => tBoard("aiFilterPrompt", values), text);
    if (filters) return { icon: FilterIcon, title: t("updateFilters"), details: <Words text={filters.wish} /> };
    return null;
  }, [text, context, t, tNotebook, tPages, tIssue, tBoard, tCode, tStarters]);
}

/** The issue on its line, or its identifier beside the title when the message came without its context. */
function issueRecord(
  identifier: string, context: AssistantPageContext | null | undefined,
): Pick<PromptCardContent, "meta" | "record"> {
  // Splitting an issue sends it as a board's selection of one.
  const selected = context?.issueIdentifiers?.indexOf(identifier) ?? -1;
  const id = context?.issueId && context.issueIdentifier === identifier ? context.issueId : context?.issueIds?.[selected];
  return id ? { record: <MentionRow type="issue" id={id} /> } : { meta: identifier };
}

/** The pull request on its line, or its number and title when the conversation does not know it. */
function PullRequestRecord({ context, ...named }: {
  context: AssistantPageContext | null | undefined;
  reference?: string;
  number?: number;
  title?: string | null;
}) {
  const known = useContext(PromptPullRequestsContext);
  const number = named.number ?? Number(named.reference?.slice(1));
  const id = context?.pullRequestId && context.prNumber === number ? context.pullRequestId
    : known.find((pullRequest) => pullRequest.ref.slice(1) === String(number))?.id;
  if (id) return <MentionRow type="pull_request" id={id} />;
  const reference = named.reference ?? `#${number}`;
  return (
    <RecordRow icon={<HugeiconsIcon icon={PULL_REQUEST_ICON} className="size-4" />}
      title={named.title ?? reference} reference={named.title ? reference : null} />
  );
}

/** The pages, a line each, or the titles the message gives when it came without them. */
function PagesRecord({ title, context }: { title: string; context: AssistantPageContext | null | undefined }) {
  const ids = context?.pageId ? [context.pageId]
    : context?.selectedItems?.filter((item) => item.kind === "page").map((item) => item.id) ?? [];
  if (ids.length === 0) return <RecordRow icon={<HugeiconsIcon icon={Book02Icon} className="size-4" />} title={title} />;
  return (
    <ul className={LINES}>
      {ids.slice(0, ROWS_MAX).map((id) => <li key={id}><MentionRow type="page" id={id} /></li>)}
      <MoreRows count={ids.length - ROWS_MAX} />
    </ul>
  );
}

/** The person's own words, among those minddy wrote around them. */
function Words({ text }: { text: string }) {
  return <Markdown className="text-sm leading-relaxed [overflow-wrap:anywhere]">{text}</Markdown>;
}

function Rows({ rows }: { rows: { icon: Icon; text: string; failed?: boolean }[] }) {
  if (rows.length === 0) return null;
  return (
    <ul className={LINES}>
      {rows.slice(0, ROWS_MAX).map((row, index) => (
        <li key={index} className="flex min-w-0 items-center gap-2">
          <HugeiconsIcon icon={row.icon} aria-hidden
            className={cn("size-4 shrink-0", row.failed ? "text-destructive" : "text-muted-foreground")} />
          <TruncatedText text={row.text} className="truncate text-muted-foreground" />
        </li>
      ))}
      <MoreRows count={rows.length - ROWS_MAX} />
    </ul>
  );
}

function MoreRows({ count }: { count: number }) {
  const t = useTranslations("PromptCard");
  return count > 0 ? <li className="pl-6 text-muted-foreground">{t("more", { count })}</li> : null;
}

/** Notes as they were sent: their tasks when they hold some, else their text. */
function Notes({ notes }: { notes: string }) {
  const tCode = useTranslations("CodeAgent");
  const { tasks } = useMemo(() => parsePlan(notes), [notes]);
  if (tasks.length === 0) return <Words text={notes} />;
  return (
    <ul className={LINES}>
      {tasks.slice(0, ROWS_MAX).map((task) => (
        <li key={task.line} className="flex min-w-0 items-start gap-2" style={{ paddingInlineStart: `${task.depth * 1.25}rem` }}>
          <span aria-hidden className="flex h-[1lh] shrink-0 items-center">
            <TaskCheckbox state={task.state} label={task.text} onToggle={() => {}} disabled />
          </span>
          <span className={cn("min-w-0", taskStruck(task.state) && "text-muted-foreground line-through")}>
            <span className="sr-only">{tCode("todoState", { state: task.state })} </span>
            <Markdown className="text-sm [&_p]:m-0 [overflow-wrap:anywhere]">{task.text}</Markdown>
          </span>
        </li>
      ))}
      <MoreRows count={tasks.length - ROWS_MAX} />
    </ul>
  );
}

/**
 * A message minddy wrote for an agent or for Numo, in place of the person's
 * bubble (MIN-1359): a gray shell with what it asks, and set in it, on the
 * page's background, what it is about and the exact text on demand. The
 * bubble's tint stays the mark of what the person wrote.
 */
export function PromptCard({ content, text }: { content: PromptCardContent; text: string }) {
  const t = useTranslations("PromptCard");
  const [open, setOpen] = useState(false);
  const messageId = useId();
  const { icon, title, failed = false, meta, record, details } = content;
  const filled = Boolean(record || details);
  return (
    <div {...GROUP_SURFACE} data-prompt-card
      className="chat-selectable w-full max-w-[27.5rem] min-w-0 rounded-[calc(var(--radius-md)+4px)] bg-control p-1 text-sm">
      <div className="flex min-h-8 items-center gap-2 pl-3 text-md">
        <HugeiconsIcon icon={icon} aria-hidden className={cn("size-4 shrink-0", failed && "text-destructive")} />
        <p className={cn("min-w-0 flex-1 py-1.5 leading-tight font-medium", failed && "text-destructive")}>{title}</p>
        {meta ? <TruncatedText text={meta} className="-mr-2 max-w-1/2 shrink-0 truncate text-muted-foreground" /> : null}
        <IconButton
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 text-muted-foreground"
          aria-label={t(open ? "hideMessage" : "showMessage")}
          aria-expanded={open}
          aria-controls={open ? messageId : undefined}
          onClick={() => setOpen((shown) => !shown)}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden
            className={cn("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </IconButton>
      </div>
      <div className="overflow-hidden rounded-md bg-background empty:hidden shadow-sm">
        {filled ? (
          <div className={cn(LINES, "max-h-80 overflow-y-auto px-3 py-2.5")}>
            {record}
            {details}
          </div>
        ) : null}
        <Unfold open={open}>
          <p id={messageId} className={cn(
            "max-h-80 overflow-y-auto p-3 text-md leading-relaxed whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]",
            filled && "border-t border-border",
          )}>
            {text}
          </p>
        </Unfold>
      </div>
    </div>
  );
}
