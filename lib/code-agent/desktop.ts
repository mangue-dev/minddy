/**
 * What the page and the desktop shell exchange about the code agent
 * (MIN-1132): the shapes of the `minddy:code:*` channels and their parsers.
 *
 * The preload bundles this module through the IPC contract, and the shell's
 * bundle has a size ceiling: no zod here, and only type imports from the
 * event format. Every value from the page is bounded; none names a path.
 */

import { CODE_AGENT_CLIS, type CodeAgentCapabilities, type CodeAgentCli } from "./capabilities";
import type { CodeEvent } from "./events";

export type { CodeAgentCapabilities, CodeAgentCli };

/** What the shell found of one CLI on this computer. */
export interface CodeCliStatus {
  cli: CodeAgentCli;
  installed: boolean;
  version: string | null;
  /** `null` when the CLI's own check could not say. */
  signedIn: boolean | null;
}

/** The repository folder linked to a project on this computer: its name only, never its path. */
export interface CodeRepoState {
  folderName: string;
}

export type CodeRepoChoice =
  | { status: "chosen"; folderName: string }
  | { status: "cancelled" }
  /** The folder is not inside a git repository. */
  | { status: "not_git" };

export interface CodeLoginResult {
  /** A terminal window opened on the CLI's sign-in. */
  opened: boolean;
  /** The command to run by hand when no terminal could be opened. */
  command: string;
}

export interface CodeStartInput {
  sessionId: string;
  projectId: string;
  cli: CodeAgentCli;
  model: string | null;
  effort: string | null;
  /** The CLI's own session to continue, from the saved conversation. */
  resumeId: string | null;
  /** The `seq` the next event takes: one past the last persisted event. */
  nextSeq: number;
}

export type CodeStartFailure = "no_repo" | "cli_missing" | "unsupported" | "invalid_model" | "failed";

export type CodeStartResult =
  | { ok: true; capabilities: CodeAgentCapabilities }
  | { ok: false; reason: CodeStartFailure; message?: string };

export interface CodeSendInput {
  sessionId: string;
  text: string;
  model: string | null;
  effort: string | null;
}

export type CodeAnswer =
  | { kind: "question"; answers: Array<{ question: string; answer: string }> }
  | { kind: "approval"; decision: "allow" | "deny" };

export interface CodeRespondInput {
  sessionId: string;
  requestId: string;
  answer: CodeAnswer;
}

export interface CodeAttachResult {
  /** The CLI still runs for this session in this app. */
  running: boolean;
  /** Events this app holds after the requested `seq`. */
  events: CodeEvent[];
}

/** One message of the `minddy:code:event` channel. */
export interface CodeEventMessage {
  sessionId: string;
  events: CodeEvent[];
  /** The CLI's process ended, for whatever reason. */
  ended?: boolean;
}

/** Characters of a message the page may send to a CLI. */
export const CODE_MESSAGE_MAX_CHARS = 200_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCodeUuid(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null;
}

export function parseCodeCli(value: unknown): CodeAgentCli | null {
  return typeof value === "string" && (CODE_AGENT_CLIS as readonly string[]).includes(value)
    ? (value as CodeAgentCli)
    : null;
}

function label(value: unknown, max: number): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length <= max ? trimmed : undefined;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function parseCodeStartInput(value: unknown): CodeStartInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const projectId = parseCodeUuid(input.projectId);
  const cli = parseCodeCli(input.cli);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const resumeId = label(input.resumeId, 200);
  const nextSeq = input.nextSeq;
  if (!sessionId || !projectId || !cli || model === undefined || effort === undefined ||
    resumeId === undefined || typeof nextSeq !== "number" || !Number.isSafeInteger(nextSeq) || nextSeq < 0) {
    return null;
  }
  return { sessionId, projectId, cli, model, effort, resumeId, nextSeq };
}

export function parseCodeSendInput(value: unknown): CodeSendInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const text = input.text;
  if (!sessionId || model === undefined || effort === undefined || typeof text !== "string" ||
    !text.trim() || text.length > CODE_MESSAGE_MAX_CHARS) {
    return null;
  }
  return { sessionId, text, model, effort };
}

function parseAnswer(value: unknown): CodeAnswer | null {
  const answer = record(value);
  if (answer?.kind === "approval") {
    return answer.decision === "allow" || answer.decision === "deny"
      ? { kind: "approval", decision: answer.decision }
      : null;
  }
  if (answer?.kind === "question" && Array.isArray(answer.answers) && answer.answers.length <= 4) {
    const answers: Array<{ question: string; answer: string }> = [];
    for (const item of answer.answers) {
      const entry = record(item);
      if (typeof entry?.question !== "string" || typeof entry.answer !== "string" ||
        entry.question.length > 4_000 || entry.answer.length > 10_000) {
        return null;
      }
      answers.push({ question: entry.question, answer: entry.answer });
    }
    return { kind: "question", answers };
  }
  return null;
}

export function parseCodeRespondInput(value: unknown): CodeRespondInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const requestId = label(input.requestId, 200);
  const answer = parseAnswer(input.answer);
  return sessionId && requestId && answer ? { sessionId, requestId, answer } : null;
}

export function parseCodeAttachInput(value: unknown): { sessionId: string; afterSeq: number } | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const afterSeq = input?.afterSeq;
  return sessionId && typeof afterSeq === "number" && Number.isSafeInteger(afterSeq) && afterSeq >= -1
    ? { sessionId, afterSeq }
    : null;
}

export function isCodeEventMessage(value: unknown): value is CodeEventMessage {
  const message = record(value);
  return !!message && typeof message.sessionId === "string" && Array.isArray(message.events);
}
