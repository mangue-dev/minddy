"use client";

import { memo, type ReactNode } from "react";
import { ReasoningBlock, ThinkingStep } from "@/components/agent/reasoning-block";
import { ToolCallPresenterProvider, type ToolCallPresenter } from "@/components/assistant/tool-call-presenter";
import { TurnLayout, WorkAccordion } from "@/components/assistant/work-accordion";
import { WorkEvents } from "@/components/assistant/work-events";
import { assistantMessageReasoning } from "@/lib/assistant-reasoning";
import { answerKeepsWorkHeader, type AssistantTurn } from "@/lib/assistant-turns";
import type { AssistantMessage, AssistantToolCall } from "@/lib/assistant-types";
import { CODE_APPROVAL_TOOL, codeNotesOf } from "@/lib/code-agent/to-assistant-messages";
import { toolCallItemsOf } from "@/lib/tool-call-view";
import { thinkingPlace, type WorkEvent } from "@/lib/work-event-groups";
import { CodeBackgroundCommand } from "./code-background-command";
import { CodeCloningStep } from "./code-cloning-step";
import { CodeSubagent } from "./code-subagent";
import { CodeTestRun } from "./code-test-run";
import { ResultCard } from "@/components/workflows/result-card";
import { publishedResult } from "@/components/workflows/result-of-call";
import { CodeThreadProvider, useCodeThread, type CodeThread } from "./code-thread-context";

const NONE: ReadonlySet<string> = new Set();

/** What a turn reads of the thread around it: its own calls' entries, and what every line shares. */
export function codeTurnReads(block: AssistantTurn, thread: CodeThread): unknown[] {
  const { results, subagents, images, tests, commands, ...shared } = thread;
  const reads: unknown[] = [block, ...Object.values(shared)];
  for (const message of block.summary ? [...block.work, block.summary] : block.work) {
    for (const { id } of message.tool_calls ?? []) {
      reads.push(results.get(id), subagents.get(id), images.get(id), tests.get(id), commands.get(id));
    }
  }
  return reads;
}

/**
 * A turn of the main thread, drawn again only when one of its `reads` changed.
 * Every event of a running turn changes the thread, and drew all the turns
 * before it again: in a long conversation, a message sent or an action that
 * ended took several frames from the animations around it (MIN-1383).
 *
 * It gives the thread to its lines itself: read from above, the context would
 * draw them again whatever this decides. `reads` is all it compares, so it
 * must hold everything `children` depends on.
 */
export const SettledCodeTurn = memo(function SettledCodeTurn({ thread, presenter, children }: {
  reads: readonly unknown[];
  thread: CodeThread;
  presenter: ToolCallPresenter;
  children: ReactNode;
}) {
  return (
    <CodeThreadProvider value={thread}>
      <ToolCallPresenterProvider value={presenter}>{children}</ToolCallPresenterProvider>
    </CodeThreadProvider>
  );
}, (before, after) => before.reads.length === after.reads.length
  && before.reads.every((value, index) => Object.is(value, after.reads[index])));

/**
 * One turn of a code agent, or of one of its sub-agents: its work under
 * "Worked for", then its answer. A sub-agent it launched stands on its own
 * row at that point of the work, outside the folded actions (MIN-1324), and so
 * do tests (MIN-1380) and a command it left in the background (MIN-1334). A
 * sub-agent or a command still running once the turn ended moves between the
 * work and the answer, or it would be folded away with the rest.
 */
export function CodeTurn({ block, renderMessage, hiddenMessageIds = NONE, openQuestionMessageId = null, waitsForPerson = false, cloning = false }: {
  block: AssistantTurn;
  renderMessage: (message: AssistantMessage) => ReactNode;
  /** Messages shown elsewhere, such as the answer to a question. */
  hiddenMessageIds?: ReadonlySet<string>;
  /** The message whose question is in the composer's place. */
  openQuestionMessageId?: string | null;
  /** A question or an approval is open: the agent is not thinking. */
  waitsForPerson?: boolean;
  /** The turn waits for the project's repository to be cloned: the agent is not thinking either. */
  cloning?: boolean;
}) {
  const { results, subagents, commands, tests } = useCodeThread();
  const work: WorkEvent<ReactNode>[] = [];
  const awaited: ReactNode[] = [];
  // What a workflow ended with (MIN-1284) stands under the work, never folded in it.
  const published: ReactNode[] = [];

  const addReasoning = (key: string, message: AssistantMessage | null) => {
    const reasoning = assistantMessageReasoning(message);
    if (reasoning) {
      work.push({
        key,
        kind: "action",
        content: <ReasoningBlock key={key} active={false} durationMs={reasoning.durationMs} text={reasoning.text} />,
      });
    }
  };
  const addActions = (message: AssistantMessage, calls: AssistantToolCall[]) => {
    if (calls.length === 0) return;
    const toolCalls = toolCallItemsOf(calls, results);
    work.push({
      key: `${calls[0].id}-actions`,
      kind: "action",
      count: calls.length,
      active: toolCalls.some((call) => call.status === "running" && call.name !== CODE_APPROVAL_TOOL),
      toolCalls,
      content: renderMessage(!message.content && calls.length === message.tool_calls?.length
        ? message : { ...message, content: null, tool_calls: calls }),
    });
  };

  for (const message of block.work) {
    if (hiddenMessageIds.has(message.id)) continue;
    // Sent while the agent worked: a step of the same work.
    if (message.role === "user") {
      work.push({ key: message.id, kind: "text", content: renderMessage(message) });
      continue;
    }
    addReasoning(`${message.id}-reasoning`, message);
    const { sent, received } = codeNotesOf(message);
    if (message.content?.trim() || sent.length > 0 || received.length > 0) {
      work.push({
        key: `${message.id}-text`,
        kind: "text",
        content: renderMessage(message.tool_calls?.length ? { ...message, tool_calls: [] } : message),
      });
    }
    let actions: AssistantToolCall[] = [];
    for (const call of message.tool_calls ?? []) {
      if (call.function.name === "ask_user" && message.id === openQuestionMessageId) continue;
      const command = commands.get(call.id);
      const view = subagents.get(call.id);
      const run = tests.get(call.id);
      if (!command && !view && !run) {
        const result = publishedResult(toolCallItemsOf([call], results)[0]);
        if (result) published.push(<ResultCard key={call.id} callId={call.id} result={result} />);
        else actions.push(call);
        continue;
      }
      addActions(message, actions);
      actions = [];
      if (command) {
        const row = <CodeBackgroundCommand key={call.id} callId={call.id} view={command} />;
        if (command.state === "running" && !block.active) awaited.push(row);
        // Never `active`: the agent does not wait for it.
        else work.push({ key: call.id, kind: "block", content: row });
        continue;
      }
      const [item] = toolCallItemsOf([call], results);
      const active = item.status === "running";
      if (!view) {
        if (run) work.push({ key: call.id, kind: "block", active, content: <CodeTestRun key={call.id} item={item} run={run} /> });
        continue;
      }
      const row = <CodeSubagent key={call.id} item={item} view={view} />;
      if (active && !block.active) awaited.push(row);
      else work.push({ key: call.id, kind: "block", active, content: row });
    }
    addActions(message, actions);
  }
  addReasoning(`${block.summary?.id ?? block.key}-reasoning`, block.summary);
  const thinking = thinkingPlace(work, { working: block.active && !waitsForPerson, answering: block.summary !== null });
  const waiting = cloning ? <CodeCloningStep /> : <ThinkingStep />;
  if (thinking === "step") {
    work.push({ key: "thinking", kind: "action", active: true, content: waiting });
  }
  return (
    <TurnLayout
      work={work.length > 0 || awaited.length > 0 || block.active || answerKeepsWorkHeader(block.summary) ? (
        <WorkAccordion startedAt={block.startedAt} endedAt={block.endedAt} active={block.active} empty={work.length === 0}>
          <WorkEvents events={work} active={block.active} />
        </WorkAccordion>
      ) : null}
    >
      {published}
      {awaited}
      {block.summary ? renderMessage(block.summary) : null}
      {thinking === "line" ? waiting : null}
    </TurnLayout>
  );
}
