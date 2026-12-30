import type { ResultRecordType, WorkflowResult } from "./result";

/**
 * The buttons under a result (MIN-1284). minddy chooses them from what the card
 * holds and from what exists now, never the agent: a button leaves once its
 * work is done, whoever did it and wherever.
 */
export type ResultAction =
  | "review_pull_request" | "create_issue" | "save_page" | "try_workflow" | "undo_workflow" | "repeat_monthly";

/** What the card cannot know from its own words. */
export interface ResultSituation {
  /** The reader may write in the conversation's project, or in the one of the workflow the card saved. */
  canWrite: boolean;
  /** The issue or the page this very card created, and still there. */
  created: { issue: boolean; page: boolean };
  /** The project's workflow the card created or changed, as it is now; null when it is gone. */
  workflow: { version: number; undoable: boolean } | null;
  /** The workflow followed makes sense again later, the reader may create a routine, and none follows it yet. */
  canRepeat: boolean;
}

/** The card leaves something to do, which an issue would carry. */
function leavesWork({ blocks }: WorkflowResult): boolean {
  return blocks.some((block) =>
    block.type === "arguments" ? block.items.some(({ sign }) => sign === "proposal")
      : block.type === "findings" ? block.items.some(({ status }) => status?.state === "todo")
      : block.type === "options" ? block.items.some(({ recommended }) => recommended)
      : false);
}

/** In the order they show; the first is the main one. */
export function resultActions(result: WorkflowResult, situation: ResultSituation): ResultAction[] {
  const records = result.records ?? [];
  const has = (type: ResultRecordType) => records.some((record) => record.type === type);
  const actions: ResultAction[] = [];
  if (has("workflow")) {
    const [saved, ...others] = records.filter((record) => record.type === "workflow");
    // A button would act on one of them without saying which: each row opens its own window.
    if (others.length > 0) return [];
    if (situation.workflow) actions.push("try_workflow");
    // Changed again since, the last change is no longer this card's.
    if (situation.canWrite && situation.workflow?.undoable && situation.workflow.version === saved.version) {
      actions.push("undo_workflow");
    }
    return actions;
  }
  if (has("pull_request")) actions.push("review_pull_request");
  else if (situation.canWrite) {
    if (leavesWork(result) && !has("issue") && !situation.created.issue) actions.push("create_issue");
    if (!has("page") && !situation.created.page) actions.push("save_page");
  }
  if (situation.canRepeat) actions.push("repeat_monthly");
  return actions;
}

/** Four 32-bit words of `text` (cyrb128): spread well, and no secret to keep. */
function words(text: string): number[] {
  const hash = [1779033703, 3144134277, 1013904242, 2773480762];
  const factors = [597399067, 2869860233, 951274213, 2716044179];
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    for (let lane = 0; lane < 4; lane += 1) {
      hash[lane] = hash[(lane + 1) % 4] ^ Math.imul(hash[lane] ^ code, factors[lane]);
    }
  }
  return hash.map((word, lane) => Math.imul(word ^ (word >>> (11 + lane * 3)), factors[lane]) >>> 0);
}

/**
 * The id the issue or the page made from a card is created with. It follows
 * from the card, so any reader's screen finds the record again after a reload,
 * and two of them cannot create it twice. `attempt` gives another one when the
 * first record sits in the trash, which keeps its id.
 */
export function resultRecordId(sessionId: string, callId: string, kind: "issue" | "page", attempt = 0): string {
  const hex = words(`${sessionId}\n${callId}\n${kind}\n${attempt}`)
    .map((word) => word.toString(16).padStart(8, "0")).join("");
  // Version 8: an id whose bits its application chose (RFC 9562).
  const variant = ((Number.parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20)}`;
}
