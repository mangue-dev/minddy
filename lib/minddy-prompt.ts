import { INTEGRATION_PROMPT_TITLES } from "@/lib/integration-prompt-titles";
import type { IssueBriefAction } from "@/lib/issue-prompt";
import type { WorkflowUse } from "@/lib/workflow-prompt";

/**
 * The messages minddy writes itself, told from their own text (MIN-1359), so a
 * conversation shows what they ask for as a card rather than as a bubble in
 * the person's name (components/assistant/prompt-card.tsx).
 *
 * The text is the only source: it comes back as it was sent, from whatever
 * computer and version ran the agent, and in the conversations saved before
 * the card existed. A prompt is matched from its first words to its last, so
 * one the person edited or added to stays a bubble, and nothing they wrote is
 * folded away. `minddy-prompt.test.ts` reads the real builders' output: a
 * prompt reworded there fails here.
 */
export type MinddyPrompt =
  /** A pull request's CI failed, or its security scan flagged files, while auto-fix is on (lib/code-agent/auto-fix-message.ts). */
  | { kind: "auto_fix"; reference: string; failed: number; flagged: number; attempt: number; max: number }
  /** An issue's Agent action, in the short form minddy's agents get (lib/issue-prompt.ts). */
  | {
    kind: "issue";
    action: Exclude<IssueBriefAction, "custom"> | "review_plan";
    identifier: string;
  }
  /** The person's own request on an issue, with minddy's words around it. */
  | { kind: "issue_request"; identifier: string; request: string }
  /** What stands between a pull request and its merge (lib/pr-fix-prompt.ts). */
  | {
    kind: "pull_request_fix";
    pullRequest: PromptPullRequestFacts;
    /** Sent to Numo, which never writes code. */
    numo: boolean;
    checks: string[];
    conversations: number;
    outOfDate: boolean;
  }
  /** Files the security scan flagged, to check (lib/pr-fix-prompt.ts). */
  | { kind: "pull_request_security"; pullRequest: PromptPullRequestFacts; files: string[] }
  /** lib/pr-review-prompt.ts */
  | { kind: "pull_request_review"; pullRequest: PromptPullRequestFacts }
  /** Review conversations to address, each by the line it is on (lib/pr-unresolved-conversations.ts). */
  | { kind: "pull_request_feedback"; pullRequest: PromptPullRequestFacts; places: string[] }
  /** The task notebook, whole or in part (lib/scratchpad-prompt.ts), or a page's tasks (lib/pages-prompt.ts). */
  | {
    kind: "notes";
    from: "notebook" | "notebook_section" | "notebook_task" | "page" | "page_task";
    /** The page's title, when it has one. */
    page: string | null;
    /** The headings a task sits under. */
    section: string | null;
    notes: string;
  }
  /** A workflow to follow, write or change, and what the person wrote with it (lib/workflow-prompt.ts). */
  | { kind: "workflow"; use: WorkflowUse; request: string }
  /** Wiring an app to minddy (lib/server/integration-prompt.ts). */
  | { kind: "integration"; mode: "board" | "api" | "issues" };

export interface PromptPullRequestFacts {
  number: number;
  /** Null when the prompt had only its number to give. */
  title: string | null;
}

const AUTO_FIX = new RegExp(
  "^(?:The CI of pull request (\\S+) finished on commit [0-9a-f]+: (\\d+) checks? failed\\. (?:minddy's security scan flagged (\\d+) files?\\. )?|" +
  "minddy's security scan of pull request (\\S+) on commit [0-9a-f]+ flagged (\\d+) files?\\. )" +
  "[^\\n]*\\(fix (\\d+) of (\\d+) in a row\\)\\.\\n[\\s\\S]*\\nEnd with the cause and what you changed\\.$",
);

function autoFix(text: string): MinddyPrompt | null {
  const match = AUTO_FIX.exec(text);
  if (!match) return null;
  const [, withCi, failed = "0", flaggedToo = "0", scanned, flagged = flaggedToo, attempt, max] = match;
  return {
    kind: "auto_fix", reference: withCi ?? scanned, failed: Number(failed), flagged: Number(flagged),
    attempt: Number(attempt), max: Number(max),
  };
}

const ISSUE =
  /^([^\n]+)\n\n(?:<request>\n([\s\S]*)\n<\/request>\n\n)?First call the minddy MCP tool `minddy_get_issue` with issue "([^"\n]+)" and brief "(plan|implement|verify|comments|custom)", then follow the `brief` [^\n]* instead of guessing\.$/;

/** Undoes `escapePromptText`: the request reads as it was written. */
function unescapeRequest(value: string): string {
  return value.replace(/&lt;(?=\/?[a-z_]+(?:[\s/>]|$))/gi, "<");
}

function issue(text: string): MinddyPrompt | null {
  const match = ISSUE.exec(text);
  if (!match) return null;
  const [, opening, request, identifier] = match;
  const action = match[4] as IssueBriefAction;
  if (action === "custom") {
    return request?.trim() ? { kind: "issue_request", identifier, request: unescapeRequest(request) } : null;
  }
  return { kind: "issue", action: action === "plan" && opening.startsWith("Review ") ? "review_plan" : action, identifier };
}

const PULL_REQUEST_LINE = /^Pull request: #(\d+) — (.*)$/m;

function pullRequestFacts(text: string): PromptPullRequestFacts | null {
  const match = PULL_REQUEST_LINE.exec(text);
  if (!match) return null;
  const number = Number(match[1]);
  const title = match[2].trim();
  return { number, title: title && title !== `Pull request #${number}` && title !== `#${number}` ? title : null };
}

/** The bullets under `header`, up to the blank line that ends them. */
function bulletsUnder(text: string, header: string): string[] {
  const start = text.indexOf(`\n${header}\n`);
  if (start < 0) return [];
  const lines = text.slice(start + header.length + 2).split("\n");
  const end = lines.findIndex((line) => !line.startsWith("- "));
  return lines.slice(0, end < 0 ? undefined : end).map((line) => line.slice(2));
}

const FIX = /^Identify what is going wrong on this pull request and fix it\.\n\n[\s\S]*\n\nInvestigate why [^\n]* until they pass\.$/;
const NUMO_FIX = /^Help me get this pull request ready to merge, without changing its code: [^\n]*\n\n[\s\S]*\n\nRead the pull request, [^\n]* action\.$/;
const REVIEW = /^Review this pull request\.\n\n[\s\S]*\n\nReport each finding [^\n]* wait for my instructions\.$/;
const SECURITY = /^Check the possible security problems [^\n]*\n\n[\s\S]*\n\nEnd with each finding, [^\n]* what you changed\.$/;
const FEEDBACK = /^Address the (?:(\d+) )?unresolved review conversations? below on this pull request\.\n\n/;
const FEEDBACK_PLACE = /^### Conversation \d+ — (.+?)(?: \(outdated code context\))?$/gm;

function pullRequest(text: string): MinddyPrompt | null {
  const facts = pullRequestFacts(text);
  if (!facts) return null;
  const numo = NUMO_FIX.test(text);
  if (numo || FIX.test(text)) {
    return {
      kind: "pull_request_fix", pullRequest: facts, numo,
      // A check's own description comes after its name.
      checks: bulletsUnder(text, "The following checks are failing:").map((line) => line.split(" — ")[0]),
      conversations: bulletsUnder(text, numo
        ? "The following review conversations are still unresolved:"
        : "The following review conversations are still unresolved and must be addressed:").length,
      outOfDate: text.includes("\n\nThe head branch is behind its base branch"),
    };
  }
  if (REVIEW.test(text)) return { kind: "pull_request_review", pullRequest: facts };
  if (SECURITY.test(text)) {
    const files = bulletsUnder(text, "The flagged files:").map((line) => /^("(?:[^"\\]|\\.)*")/.exec(line)?.[1]);
    return {
      kind: "pull_request_security", pullRequest: facts,
      files: files.flatMap((file) => (file ? [JSON.parse(file) as string] : [])),
    };
  }
  const feedback = FEEDBACK.exec(text);
  if (!feedback) return null;
  // A comment can quote such a heading: the prompt says how many there are.
  const places = [...text.matchAll(FEEDBACK_PLACE)].map((match) => match[1]).slice(0, Number(feedback[1] ?? 1));
  return { kind: "pull_request_feedback", pullRequest: facts, places };
}

const NOTES =
  /^Work through (.+)\.\n\n<notes>\n([\s\S]*)\n<\/notes>\n(?:\nThis task is (?:from the section named|under the heading) "(.*)"(?: of that page)?\.\n)?\n(?:These are rough, personal|This comes from a project page)[\s\S]*just work from the (?:notes|section|task) above(?:, and don't claim the notes were updated)?\.$/;
const NOTEBOOK_TARGETS = {
  "my working notes below": "notebook",
  "the following section of my working notes": "notebook_section",
  "the following task from my working notes": "notebook_task",
} as const;
const PAGE_TARGET = /^the following (task|excerpt) from (?:the page “(.*)”|a page) of my project$/;

function notes(text: string): MinddyPrompt | null {
  const match = NOTES.exec(text);
  if (!match) return null;
  const [, target, body, section = null] = match;
  if (Object.hasOwn(NOTEBOOK_TARGETS, target)) {
    return {
      kind: "notes", from: NOTEBOOK_TARGETS[target as keyof typeof NOTEBOOK_TARGETS], page: null, section,
      notes: body.replace(/&lt;(?=\/?notes(?:[\s/>]|$))/gi, "<"),
    };
  }
  const page = PAGE_TARGET.exec(target);
  return page && {
    kind: "notes", from: page[1] === "task" ? "page_task" : "page", page: page[2] ?? null, section, notes: body,
  };
}

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const WORKFLOW = new RegExp(
  `^(?:Follow the minddy workflow "([^\\n]*)"|Create a minddy workflow in the project (${UUID})|` +
  `Change the minddy workflow "([^\\n]*)" \\((${UUID})\\) of the project (${UUID}))\\.\\n\\n` +
  "(?:<request>\\n([\\s\\S]*)\\n</request>\\n\\n)?" +
  'First call the minddy MCP tool `minddy_get_workflow` with workflow "([^"\\n]+)"(?: and routine "([^"\\n]+)")?, then follow the `brief` [^\\n]* instead of guessing\\.$',
);

function workflow(text: string): MinddyPrompt | null {
  const match = WORKFLOW.exec(text);
  if (!match) return null;
  const [, followed, createdIn, changed, changedId, changedIn, request = "", id, routineId] = match;
  const use: WorkflowUse = createdIn !== undefined ? { kind: "create", projectId: createdIn }
    : changed !== undefined ? { kind: "edit", projectId: changedIn, id: changedId, title: changed }
    : { kind: "follow", id, title: followed, ...(routineId ? { routineId } : {}) };
  return { kind: "workflow", use, request: unescapeRequest(request) };
}

const INTEGRATION_MODES = new Map<string, "board" | "api" | "issues">(Object.values(INTEGRATION_PROMPT_TITLES).flatMap((titles) => (
  (Object.keys(titles) as (keyof typeof titles)[]).map((mode) => [`# ${titles[mode]}`, mode] as const)
)));

function integration(text: string): MinddyPrompt | null {
  const mode = INTEGRATION_MODES.get(text.split("\n", 1)[0]);
  return mode && text.includes("\n\n## ") ? { kind: "integration", mode } : null;
}

const READERS = [autoFix, issue, workflow, pullRequest, notes, integration];

/** What a message minddy wrote asks for, or null for any other message. */
export function readMinddyPrompt(text: string): MinddyPrompt | null {
  const trimmed = text.trim();
  for (const read of READERS) {
    const prompt = read(trimmed);
    if (prompt) return prompt;
  }
  return null;
}

/**
 * A message with a workflow, taken apart as its composer holds it: the pill,
 * and what the person wrote. Any other message is all theirs.
 */
export function openWorkflowMessage(text: string): { use: WorkflowUse | null; request: string } {
  const prompt = workflow(text.trim());
  return prompt?.kind === "workflow" ? { use: prompt.use, request: prompt.request } : { use: null, request: text };
}
