import type { WorkflowUse } from "@/lib/workflow-prompt";

import type { CodeAgentCli } from "./capabilities";
import type { CodeCommandFailure } from "./remote";
import type { CodePendingMessage } from "./pending-message";

/**
 * What a surface's code composers keep while its Code mode is hidden
 * (MIN-1132): switching the assistant to Chat unmounts them, and coming back
 * must find each one as it was left. Each composer has a key: `new:free`,
 * `new:pr:<id>` or `session:<id>`.
 *
 * - `drafts`: the unsent text of each composer, as the composer publishes it.
 * - `starting`: the first message of a conversation whose CLI is still
 *   starting. The start goes on while the composer is hidden, and the
 *   composer shows it again on return rather than an empty field. A start
 *   that fails meanwhile leaves its message in the draft and its reason in
 *   `failures`.
 * - `ignoredContext`: the context pills turned off in each new
 *   conversation's composer (MIN-1290), until it starts.
 * - `withoutFolder`: the new conversations asked to start without their
 *   project's folder (MIN-1308), by the project it was asked for.
 * - `workflows`: the workflow attached to a message being written (MIN-1284).
 *
 * It lives in memory with the surface's other state, like Numo's draft: a
 * reload starts over.
 */
export interface CodeComposerMemory {
  drafts: Map<string, string>;
  ignoredContext: Map<string, ReadonlySet<string>>;
  withoutFolder: Map<string, string>;
  workflows: Map<string, WorkflowUse>;
  starting: Map<string, CodeStartingMemory>;
  /** Why a start ended while its composer was hidden, for the composer to say on return. */
  failures: Map<string, { reason: CodeCommandFailure; message?: string }>;
  /** Called when a start in flight ends or waits for a clone: a composer mounted since then shows the outcome. */
  listeners: Set<() => void>;
}

/** A start in flight, with what the composer had fixed for it. */
export interface CodeStartingMemory extends CodePendingMessage {
  cli: CodeAgentCli;
  choice: { model: string | null; effort: string | null; fast?: boolean };
  permissionMode: string | null;
  /** The CLI's account it was sent with; absent or null: its own. */
  accountId?: string | null;
}

export function createCodeComposerMemory(): CodeComposerMemory {
  return {
    drafts: new Map(), ignoredContext: new Map(), withoutFolder: new Map(), workflows: new Map(), starting: new Map(), failures: new Map(),
    listeners: new Set(),
  };
}
