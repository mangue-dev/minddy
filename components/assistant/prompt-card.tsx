"use client";

import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, CancelCircleIcon, Comment01Icon, FilterIcon, GitBranchIcon, HierarchyIcon,
} from "@hugeicons/core-free-icons";
import { BUILD_KIND_ICONS } from "@/components/agent/build-kind-icons";
import { BOARD_ICON, MCP_ICON, PULL_REQUEST_ICON, SCRATCHPAD_ICON } from "@/components/feature-icons";
import { Markdown } from "@/components/markdown";
import { TaskCheckbox } from "@/components/scratchpad/task-checkbox";
import { TypedMentionChip } from "@/components/typed-mention-chip";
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
  /** The issue, pull request or page it is about, and a fact beside it. */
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
        title: tPr("cardChecksFailed", { count: prompt.failed }),
        recordChips: PULL_REQUEST_CHIPS,
        record: (
          <>
            <PullRequestRecord reference={prompt.reference} context={context} />
            <span className="text-muted-foreground">{t("autoFixAttempt", { attempt: prompt.attempt, max: prompt.max })}</span>
          </>
        ),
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
        record: <IssueRecord identifier={prompt.identifier} context={context} />,
      };
    }
    case "issue_request":
      return {
        icon: BUILD_KIND_ICONS.custom,
        title: t("customRequest"),
        recordChips: ISSUE_CHIPS,
        record: <IssueRecord identifier={prompt.identifier} context={context} />,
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
        record: prompt.page || prompt.section ? (
          <>
            {prompt.page ? <PagesRecord title={prompt.page} context={context} /> : null}
            {prompt.section ? <PlaceRecord text={prompt.section} /> : null}
          </>
        ) : null,
        details: <Notes notes={prompt.notes} />,
      };
    }
    case "integration": {
      const titles = { board: t("integrationBoard"), api: t("integrationFeedback"), issues: t("integrationIssues") };
      return { icon: MCP_ICON, title: titles[prompt.mode] };
    }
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
        record: <IssueRecord identifier={split.identifier} context={context} />,
      };
    }
    const view = templateValues(["name", "description"], (values) => tBoard("aiBuildViewPrompt", values), text);
    if (view) {
      return {
        icon: BOARD_ICON, title: t("setUpView"),
        recordChips: ["view"],
        record: <PlaceRecord text={view.name} />, details: <Words text={view.description} />,
      };
    }
    const filters = templateValues(["wish"], (values) => tBoard("aiFilterPrompt", values), text);
    if (filters) return { icon: FilterIcon, title: t("updateFilters"), details: <Words text={filters.wish} /> };
    return null;
  }, [text, context, t, tNotebook, tPages, tIssue, tBoard, tCode, tStarters]);
}

/** The issue as a pill, or its identifier alone when the message came without its context. */
function IssueRecord({ identifier, context }: { identifier: string; context: AssistantPageContext | null | undefined }) {
  // Splitting an issue sends it as a board's selection of one.
  const selected = context?.issueIdentifiers?.indexOf(identifier) ?? -1;
  const id = context?.issueId && context.issueIdentifier === identifier ? context.issueId : context?.issueIds?.[selected];
  return id ? <TypedMentionChip type="issue" id={id} /> : <span className="text-muted-foreground">{identifier}</span>;
}

/** The pull request as a pill, or its number and title when the conversation does not know it. */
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
  return id ? <TypedMentionChip type="pull_request" id={id} />
    : <PlaceRecord text={[named.reference ?? `#${number}`, named.title].filter(Boolean).join(" ")} />;
}

/** The pages as pills, or the titles the message gives when it came without them. */
function PagesRecord({ title, context }: { title: string; context: AssistantPageContext | null | undefined }) {
  const ids = context?.pageId ? [context.pageId]
    : context?.selectedItems?.filter((item) => item.kind === "page").map((item) => item.id) ?? [];
  return ids.length > 0 ? ids.map((id) => <TypedMentionChip key={id} type="page" id={id} />) : <PlaceRecord text={title} />;
}

function PlaceRecord({ text }: { text: string }) {
  return <TruncatedText text={text} className="max-w-full truncate text-muted-foreground" />;
}

/** The person's own words, among those minddy wrote around them. */
function Words({ text }: { text: string }) {
  return <Markdown className="text-sm leading-relaxed [overflow-wrap:anywhere]">{text}</Markdown>;
}

function Rows({ rows }: { rows: { icon: Icon; text: string; failed?: boolean }[] }) {
  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {rows.slice(0, ROWS_MAX).map((row, index) => (
        <li key={index} className="flex min-w-0 items-center gap-2">
          <HugeiconsIcon icon={row.icon} aria-hidden
            className={cn("size-3.5 shrink-0", row.failed ? "text-destructive" : "text-muted-foreground")} />
          <TruncatedText text={row.text} className="truncate" />
        </li>
      ))}
      <MoreRows count={rows.length - ROWS_MAX} />
    </ul>
  );
}

function MoreRows({ count }: { count: number }) {
  const t = useTranslations("PromptCard");
  return count > 0 ? <li className="pl-5.5 text-muted-foreground">{t("more", { count })}</li> : null;
}

/** Notes as they were sent: their tasks when they hold some, else their text. */
function Notes({ notes }: { notes: string }) {
  const tCode = useTranslations("CodeAgent");
  const { tasks } = useMemo(() => parsePlan(notes), [notes]);
  if (tasks.length === 0) return <Words text={notes} />;
  return (
    <ul className="flex flex-col gap-1">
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
 * bubble (MIN-1359): what it asks, on what, and the exact text on demand. On
 * the gray of the thread's other cards, not the bubble's tint, which stays
 * the mark of what the person wrote.
 */
export function PromptCard({ content, text }: { content: PromptCardContent; text: string }) {
  const t = useTranslations("PromptCard");
  const [open, setOpen] = useState(false);
  const messageId = useId();
  const { icon, title, failed = false, record, details } = content;
  return (
    <div {...GROUP_SURFACE} data-prompt-card className="chat-selectable w-full max-w-[30rem] min-w-0 rounded-3xl bg-control text-sm">
      <div className="flex items-start gap-3 p-3.5">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl",
          failed ? "bg-destructive-surface text-destructive" : "bg-control-hover text-foreground")}>
          <HugeiconsIcon icon={icon} aria-hidden className="size-4.5" />
        </span>
        <div className={cn("flex min-w-0 flex-1 flex-col gap-1", !record && !details && "self-center")}>
          <p className="font-semibold">{title}</p>
          {record ? <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">{record}</div> : null}
          {details ? <div className="mt-1.5 max-h-72 min-w-0 overflow-y-auto empty:hidden">{details}</div> : null}
        </div>
        <IconButton
          type="button"
          variant="ghost"
          size="sm"
          className="-mt-1 -mr-1 shrink-0 text-muted-foreground"
          aria-label={t(open ? "hideMessage" : "showMessage")}
          aria-expanded={open}
          aria-controls={open ? messageId : undefined}
          onClick={() => setOpen((shown) => !shown)}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden
            className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </IconButton>
      </div>
      <Unfold open={open}>
        <p id={messageId} className="max-h-80 overflow-y-auto border-t border-border px-4 py-3 leading-relaxed whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">
          {text}
        </p>
      </Unfold>
    </div>
  );
}
