"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { ConversationHistory } from "@/components/ai-elements/conversation-history";
import { AskUserCard } from "@/components/assistant/ask-user-card";
import { AssistantContextBar } from "@/components/assistant/assistant-context-bar";
import { ChatInput, type ChatInputContextAttachments, type ChatInputHandle } from "@/components/assistant/chat-input";
import { ChatMessage } from "@/components/assistant/chat-message";
import { PromptPullRequestsContext } from "@/components/assistant/prompt-card";
import { ToolCallPresenterProvider } from "@/components/assistant/tool-call-presenter";
import { TextLinesSkeleton } from "@/components/loading-skeletons";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { MetaList } from "@/components/ui/meta-list";
import { matchAskUserAnswers } from "@/lib/ask-user";
import { buildAssistantBlocks, copyableMessageIds, type AssistantTurn } from "@/lib/assistant-turns";
import type { AssistantMessage } from "@/lib/assistant-types";
import type { AttachmentInput, Project } from "@/lib/types";
import type { MentionOption } from "@/components/mention-suggest";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { codeModelLabel, lastTurnOnModel } from "@/lib/code-agent/model-options";
import type { CodeEvent, CodeImage } from "@/lib/code-agent/events";
import type { CodeSession, CodeTurnKind } from "@/lib/code-agent/sessions";
import { codeCommandOf } from "@/lib/code-agent/commands";
import { codeTestRuns } from "@/lib/code-agent/test-runs";
import { codeContextUsage } from "@/lib/code-agent/context-usage";
import { currentCodeTodos } from "@/lib/code-agent/todos";
import { useSeeCodeSession } from "@/lib/code-agent/code-activity";
import { useNumoMentionables } from "@/lib/use-numo-mentionables";
import { useCitedMentions } from "@/lib/use-cited-mentions";
import { MentionLinksProvider } from "@/components/mention-links";
import {
  queueCodeMessage, queuedCodeMessages, subscribeCodeQueue, unqueueCodeMessage, type QueuedCodeMessage,
} from "@/lib/code-agent/message-queue";
import { codeNextReplies } from "@/lib/code-agent/next-replies";
import {
  codePendingMessage, codeStartMessage, forgetCodeStart, subscribeCodeStarts, type CodePendingMessage,
} from "@/lib/code-agent/pending-message";
import { codeMessageFiles } from "@/lib/code-agent/send-files";
import { codeOpenCallIds, codeTurnsByUserMessage } from "@/lib/code-agent/session-state";
import {
  CodeMessageConverter, codeNotesOf, codeReceiptOf, codeTurnSummaries, isSteeredCodeMessage, waitingCodeNotes,
  type CodeFileChange, type CodeSubagentView, type CodeTurnSummary,
} from "@/lib/code-agent/to-assistant-messages";
import { buildToolCallResultsFromMessages, type ToolCallResult } from "@/lib/tool-call-view";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { useProjects } from "@/lib/projects-context";
import { useCodeSession } from "@/lib/use-code-session";
import { useCodeDeviceId } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachines } from "@/lib/code-agent/use-code-machines";
import { useCodeMachineName } from "./code-machine";
import { CodePlacePicker } from "./code-place-picker";
import { useLingeringCalls, useSteadyResults } from "@/lib/use-steady-actions";
import { useSharedMap, useStructuralSharing } from "@/lib/use-structural-sharing";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/icon";
import { useComposerFocusOnOpen, useShellComposerSlot } from "@/components/assistant/shell-composer-slot";
import { workflowContextItems, useWorkflowUseLabel } from "@/components/workflows/workflow-pill";
import { openWorkflowMessage } from "@/lib/minddy-prompt";
import { buildWorkflowPrompt, type WorkflowUse } from "@/lib/workflow-prompt";
import { useAttachedWorkflow, useKeptCodeDraft } from "./code-composer-memory";
import { CodeApprovalCard } from "./code-approval-card";
import { CodeFileChanges } from "./code-file-changes";
import { CODE_COLUMN, CODE_THREAD_SPACING } from "./code-column";
import { CodeComposerBar, CodeProjectChip, pendingUserMessage, useCodeAttachProps } from "./code-composer";
import { CodeContextMeter } from "./code-context-meter";
import { CodeCreatePullRequest } from "./code-create-pull-request";
import { useComposerCommands } from "./use-composer-commands";
import { CodeTodoList, showsCodeTodos } from "./code-todo-list";
import { askUserRepliesOf, CodeErrorMessage, isCodeError } from "./code-messages";
import { CodeModelPicker } from "./code-model-picker";
import { CodeNextReplies } from "./code-next-replies";
import { CodeStartProblem } from "./code-start-problem";
import { CodeNote, WaitingCodeNotes } from "./code-note";
import { useMainSettings } from "./code-side-chat";
import { CodeSubagentPanel, useSubagentPanel } from "./code-subagent-panel";
import { CodeThreadProvider, type CodeThread } from "./code-thread-context";
import { useCodeToolPresenter } from "./code-tool-presenter";
import { CodeTurn, codeTurnReads, SettledCodeTurn } from "./code-turn";
import { minddyNames, unnamedMinddyTargets, withResolvedNames } from "./minddy-call-label";
import { useResolvedMentionLabels } from "@/lib/mention-resolution";

/**
 * When each message of a conversation was sent from this page, by its rank
 * among the person's messages. The CLI's echo can carry a later time; the
 * turn's timer keeps counting from the send.
 */
const sentTimes = new Map<string, Map<number, number>>();
const NO_QUEUE: readonly QueuedCodeMessage[] = [];
const NO_KEYS: ReadonlySet<string> = new Set();
const CUT_SHORT: ToolCallResult = { status: "complete", result: undefined, success: true };
/** Messages shown before their echo that the CLI has echoed since: a chat opened again shows them as saved. */
const echoedPending = new Set<string>();

function rememberSent(sessionId: string, rank: number, at: string): void {
  const times = sentTimes.get(sessionId) ?? new Map<number, number>();
  times.set(rank, Date.parse(at));
  sentTimes.set(sessionId, times);
}

/** Whether the conversation works in a worktree, as its CLI's last start said. */
function codeWorksInWorktree(events: readonly CodeEvent[]): boolean {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event.type === "session" && event.worktree !== undefined) return event.worktree;
  }
  return false;
}

/** A held message as the person wrote it, or the workflow it is about when it has no words. */
function QueuedText({ text }: { text: string }) {
  const { use, request } = openWorkflowMessage(text);
  const label = useWorkflowUseLabel(use);
  return request.trim() || label;
}

/** Each echoed message dated from its send, once: the converter tells the events it knows by identity. */
const datedEchoes = new WeakMap<CodeEvent, CodeEvent>();

/** The events with each echoed message dated no later than its send. */
function datedFromSend(sessionId: string, events: CodeEvent[]): CodeEvent[] {
  const times = sentTimes.get(sessionId);
  if (!times?.size) return events;
  let rank = -1;
  return events.map((event) => {
    if (event.type !== "user_message" || event.parent) return event;
    rank += 1;
    const sent = times.get(rank);
    if (sent === undefined || sent >= Date.parse(event.at)) return event;
    const at = new Date(sent).toISOString();
    let dated = datedEchoes.get(event);
    if (dated?.at !== at) {
      dated = { ...event, at };
      datedEchoes.set(event, dated);
    }
    return dated;
  });
}

/** Every message of a thread, a sub-agent's own included. */
function allMessages(messages: readonly AssistantMessage[]): AssistantMessage[] {
  const out: AssistantMessage[] = [];
  const visit = (list: readonly AssistantMessage[]) => {
    for (const message of list) {
      out.push(message);
      const subagents = message.metadata?.subagents as Record<string, CodeSubagentView> | undefined;
      if (subagents) for (const view of Object.values(subagents)) visit(view.messages);
    }
  };
  visit(messages);
  return out;
}

/**
 * The outcome of every call, sub-agents' calls included. A call with no
 * result that is not still working (the CLI stopped, the turn was cut)
 * reads as finished rather than running forever.
 */
function codeThreadOf(messages: readonly AssistantMessage[], events: readonly CodeEvent[],
  open: ReadonlySet<string>): Omit<CodeThread, "cli" | "conversation" | "minddyNames" | "openSubagent" | "commands" | "stopCommand" | "runsHere" | "deviceName" | "serverPages"> {
  const every = allMessages(messages);
  const results = buildToolCallResultsFromMessages(every) as Map<string, ToolCallResult>;
  const subagents = new Map<string, CodeSubagentView>();
  for (const message of every) {
    for (const call of message.tool_calls ?? []) {
      if (!results.has(call.id) && !open.has(call.id)) {
        results.set(call.id, CUT_SHORT);
      }
    }
    const linked = message.metadata?.subagents as Record<string, CodeSubagentView> | undefined;
    if (linked) for (const [callId, view] of Object.entries(linked)) {
      subagents.set(callId, view);
      // OpenCode answers the call at once and the sub-agent works on in the background.
      if (view.status === "running" && open.has(callId)) results.delete(callId);
    }
  }
  const images = new Map<string, { images: readonly CodeImage[]; more: number }>();
  for (const event of events) {
    if (event.type === "tool_finished" && (event.images?.length || event.moreImages)) {
      images.set(event.toolId, { images: event.images ?? [], more: event.moreImages ?? 0 });
    }
  }
  return { results, subagents, images, tests: codeTestRuns(events) };
}

/**
 * The files the turns of one exchange changed, in the order of their latest
 * change. A file two turns diffed keeps both patches and adds their lines;
 * otherwise the latest change of a path wins.
 */
function changedFiles(turns: readonly CodeTurnSummary[]): CodeFileChange[] {
  const files = new Map<string, CodeFileChange>();
  for (const turn of turns) {
    for (const change of turn.fileChanges) {
      const earlier = files.get(change.path);
      files.delete(change.path);
      files.set(change.path, earlier?.patches && change.patches ? {
        ...change,
        // A file the exchange created is still new after a later edit.
        change: earlier.change === "added" && change.change !== "deleted" ? "added" : change.change,
        additions: (earlier.additions ?? 0) + (change.additions ?? 0),
        deletions: (earlier.deletions ?? 0) + (change.deletions ?? 0),
        patches: [...earlier.patches, ...change.patches],
      } : change);
    }
  }
  return [...files.values()];
}

/**
 * A code agent conversation (MIN-1132): Numo's chat over the events of a CLI
 * session. Turns fold into "Worked for" with their reasoning, text and tool
 * lines, and with what the person wrote while the agent worked; a command
 * unfolds its output, a sub-agent opens its own conversation. The last exchange ends with
 * the files it changed, and each one says which model and reasoning ran it
 * when they differ from the one before. A question or a permission
 * takes the composer's place. Under the composer, the project and the agent
 * (CLI, model, reasoning, permission mode) stay in view. Its owner writes and
 * stops it from the computer that runs it; everyone else reads along.
 *
 * A message shows as soon as it is sent, with the agent thinking under it,
 * until the CLI echoes it: `pendingMessage` is the one a new conversation
 * was started with.
 */
export function CodeChat({
  sessionId, pendingMessage = null, initialMessage, initialTurnKind = null, focusOnOpen = false, headerStart, main, onSideChat, onStartWorkflow, className,
}: {
  sessionId: string;
  pendingMessage?: CodePendingMessage | null;
  /** What Build wrote in its composer for the person to send (MIN-1206). */
  initialMessage?: string;
  /** What that message asks of the agent (MIN-1216); the person's own messages are work. */
  initialTurnKind?: CodeTurnKind | null;
  /** Opened to write in it: the composer takes the focus. */
  focusOnOpen?: boolean;
  /** What leads back to where the conversation was opened from. */
  headerStart?: ReactNode;
  /** The main conversation, for a side chat (MIN-1279): it runs with that one's settings and shows none. */
  main?: CodeSession;
  /** A link led to a side chat, which only shows in its main conversation's panel. */
  onSideChat?: (mainId: string, sideChatId: string) => void;
  /** Opens a new conversation with a workflow attached, where this surface has one. */
  onStartWorkflow?: (use: WorkflowUse, projectId: string | null) => void;
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const attachProps = useCodeAttachProps();
  const { projects } = useProjects();
  const controller = useCodeSession(sessionId);
  // On screen, its turns end seen: the rail and Numo's launcher stay quiet.
  useSeeCodeSession(sessionId);
  const { session, events: recordedEvents, activity, busy, agentLive, readOnly, capabilities, startProblem } = controller;
  // A runner elsewhere that lacks the project's folder: its owner can choose one from here (MIN-1212).
  const { all: machines } = useCodeMachines({ enabled: controller.remote && startProblem?.reason === "no_repo" });
  const machineName = useCodeMachineName();
  const sessionDevice = machines.find((device) => device.id === session?.deviceId);
  // A runner a teammate shared: its folders stay theirs to choose (MIN-1215).
  const sessionRunner = sessionDevice?.kind === "runner" && !sessionDevice.owner
    ? { deviceId: sessionDevice.id, machineName: machineName(sessionDevice) }
    : null;
  const chatInputRef = useRef<ChatInputHandle>(null);
  // What was being written survives a switch to Chat and back (MIN-1132).
  const keptDraft = useKeptCodeDraft(`session:${sessionId}`, initialMessage);
  // Typed anywhere in the assistant, a burst goes to this composer (MIN-1132).
  useShellComposerSlot(chatInputRef);
  useComposerFocusOnOpen(chatInputRef, focusOnOpen);

  // The message sent, until the CLI echoes it: the number of messages it had echoed then.
  const [pending, setPending] = useState<(CodePendingMessage & { echoed: number; steered?: boolean }) | null>(() => {
    if (!pendingMessage || echoedPending.has(`${sessionId}:${pendingMessage.at}`)) return null;
    rememberSent(sessionId, 0, pendingMessage.at);
    return { ...pendingMessage, echoed: 0 };
  });
  const echoed = useMemo(
    () => recordedEvents.filter((event) => event.type === "user_message" && !event.parent).length,
    [recordedEvents],
  );
  // Started from another composer of this page, its CLI maybe not running yet (MIN-1316).
  const start = useSyncExternalStore(subscribeCodeStarts, () => codeStartMessage(sessionId), () => null);
  useEffect(() => {
    if (!start) return;
    if (echoed > 0) forgetCodeStart(sessionId);
    else rememberSent(sessionId, 0, start.at);
  }, [start, echoed, sessionId]);
  const ownPending = pending && echoed <= pending.echoed ? pending : null;
  const shownPending: (CodePendingMessage & { steered?: boolean }) | null = ownPending ?? (echoed === 0 ? start : null);
  if (pending && !ownPending) echoedPending.add(`${sessionId}:${pending.at}`);
  const events = useMemo(() => datedFromSend(sessionId, recordedEvents), [sessionId, recordedEvents]);
  const working = busy || shownPending !== null;
  const cloning = controller.cloning || shownPending?.cloning === true;

  const converter = useMemo(() => new CodeMessageConverter(sessionId), [sessionId]);
  const converted = useMemo(() => {
    const list = converter.convert(events);
    if (!shownPending) return list;
    const message = pendingUserMessage(shownPending, sessionId);
    if (shownPending.steered) message.metadata.codeSteered = true;
    return [...list, message];
  }, [converter, events, sessionId, shownPending]);
  // An event changes the end of the thread: every other message stays the same
  // object, or each one on screen would be drawn again, its Markdown included.
  const messages = useStructuralSharing(converted);
  const summaries = useMemo(() => codeTurnSummaries(events), [events]);
  const todos = useMemo(() => currentCodeTodos(events), [events]);
  useMainSettings(main, controller);
  const ledTo = main || !session?.sideChatOf || session.sideChatOf.deleted ? null : session.sideChatOf.sessionId;
  useEffect(() => {
    if (ledTo) onSideChat?.(ledTo, sessionId);
  }, [ledTo, onSideChat, sessionId]);
  const waitingNotes = useMemo(() => waitingCodeNotes(events), [events]);
  const nextReplies = useMemo(() => codeNextReplies(events), [events]);
  const worktree = useMemo(() => codeWorksInWorktree(events), [events]);
  const [workflow, attachWorkflow] = useAttachedWorkflow(`session:${sessionId}`);
  const pickWorkflow = useCallback((use: WorkflowUse) => {
    attachWorkflow(use);
    chatInputRef.current?.focus();
  }, [attachWorkflow]);
  const commands = useComposerCommands(capabilities, session?.projectId ?? null, pickWorkflow);
  const sessionModel = session?.model ?? null;
  const context = useMemo(() => codeContextUsage(events, capabilities?.models, sessionModel),
    [events, capabilities?.models, sessionModel]);
  const openCalls = useMemo(() => {
    const open = agentLive ? codeOpenCallIds(events) : new Set<string>();
    if (agentLive) for (const approval of activity.openApprovals) open.add(`approval:${approval.requestId}`);
    return open;
  }, [events, agentLive, activity.openApprovals]);
  const recordedThread = useMemo(() => codeThreadOf(messages, events, openCalls), [messages, events, openCalls]);
  // An action that ends at once stays on screen long enough to be read.
  const results = useSharedMap(useSteadyResults(recordedThread.results, useLingeringCalls([...openCalls], working)));
  // Read again from every event: what did not change stays the same object, and so do the turns that show it.
  const images = useSharedMap(recordedThread.images);
  const tests = useSharedMap(recordedThread.tests);
  const issueId = session?.issueId ?? null;
  const issueRef = session?.issueRef ?? null;
  const spokenNames = useMemo(() => minddyNames(events, issueId && issueRef ? { id: issueId, ref: issueRef } : null),
    [events, issueId, issueRef]);
  const unnamed = useMemo(() => unnamedMinddyTargets(events, spokenNames), [events, spokenNames]);
  const resolvedNames = useResolvedMentionLabels(unnamed);
  const names = useSharedMap(useMemo(() => withResolvedNames(spokenNames, unnamed, resolvedNames), [spokenNames, unnamed, resolvedNames]));
  const subagentPanel = useSubagentPanel();
  const openSubagent = subagentPanel.open;
  const cli = session?.cli ?? "claude";
  const { stopCommand, runsHere, deviceName, serverPages } = controller;
  const backgroundCommands = useSharedMap(controller.backgroundCommands);
  const threadProjectId = session?.projectId ?? null;
  const routineId = session?.routineId ?? null;
  const request = useMemo(() => {
    const asked = events.findLast((event) => event.type === "user_message" && !event.parent && openWorkflowMessage(event.text).use);
    return asked?.type === "user_message" ? openWorkflowMessage(asked.text).request : "";
  }, [events]);
  const conversation = useMemo(() => ({
    sessionId, projectId: threadProjectId, routineId, request, startWorkflow: onStartWorkflow ?? null,
  }), [sessionId, threadProjectId, routineId, request, onStartWorkflow]);
  const thread = useMemo(() => ({
    subagents: recordedThread.subagents, images, tests, conversation, cli, results, minddyNames: names, openSubagent, commands: backgroundCommands, stopCommand, runsHere, deviceName, serverPages,
  }), [recordedThread.subagents, images, tests, conversation, cli, results, names, openSubagent, backgroundCommands, stopCommand, runsHere, deviceName, serverPages]);
  const presenter = useCodeToolPresenter(thread);

  const canAnswer = readOnly === null && agentLive;
  const openQuestion = canAnswer ? activity.openQuestion : null;
  const openApproval = canAnswer ? activity.openApprovals[0] ?? null : null;
  const openQuestionMessageId = useMemo(() => {
    if (!openQuestion) return null;
    const callId = `question:${openQuestion.requestId}`;
    return messages.find((message) => message.tool_calls?.some((call) => call.id === callId))?.id ?? null;
  }, [messages, openQuestion]);

  // An answer to a question rides in the question's line, not in a bubble.
  const askUserReplies = useMemo(() => askUserRepliesOf(messages), [messages]);

  const blocks = useStructuralSharing(useMemo(
    () => buildAssistantBlocks(messages, { active: working, joinsTurn: isSteeredCodeMessage, keepLastTurn: true }),
    [messages, working],
  ));
  const copyIds = useMemo(() => copyableMessageIds(blocks), [blocks]);
  const latestCopyId = useMemo(() => [...copyIds].at(-1), [copyIds]);
  const openers = useMemo(
    () => blocks.flatMap((block) => (block.kind === "message" && block.message.role === "user" ? [block.message] : [])),
    [blocks],
  );
  const lastSentId = useMemo(() => messages.findLast((message) => codeReceiptOf(message) !== null)?.id, [messages]);
  const turnsByExchange = useMemo(
    () => codeTurnsByUserMessage(summaries, openers.map((message) => message.created_at)),
    [summaries, openers],
  );

  const respondQuestion = useCallback(async (text: string | null) => {
    if (!openQuestion) return false;
    const answers = text === null ? [] : matchAskUserAnswers(openQuestion.questions, text)
      .map((entry) => ({ question: entry.question, answer: entry.answer ?? "" }));
    return controller.respond(openQuestion.requestId, { kind: "question", answers });
  }, [controller, openQuestion]);

  const queued = useSyncExternalStore(subscribeCodeQueue, () => queuedCodeMessages(sessionId), () => NO_QUEUE);

  // Build's message is the first one sent from this composer; what follows is the person's own.
  const draftTurnKind = useRef(initialTurnKind);
  const send = useCallback((text: string, attachments: readonly AttachmentInput[] = [],
    options: { afterTurn?: boolean; offered?: boolean } = {}) => {
    if (!text.trim()) return;
    // The card names what the latest message asks, held for the turn's end or not.
    // A message offered as a button is work, and leaves Build's in the composer.
    controller.markTurn((options.offered ? null : draftTurnKind.current) ?? "work");
    if (!options.offered) draftTurnKind.current = null;
    // A command runs as a turn of its own: typed during one, it waits for its end.
    const command = codeCommandOf(text);
    if (working && !options.afterTurn && command && capabilities?.commands?.some((known) => known.name === command.name)) {
      if (!controller.remote) {
        queueCodeMessage(sessionId, text, { attachments });
        return;
      }
      options = { ...options, afterTurn: true };
    }
    // The CLI cannot take a message mid-turn: the turn stops, and the message goes first once it has.
    // From another device, the computer that runs it does this with its own queue.
    if (working && capabilities?.steer !== true && !controller.remote) {
      queueCodeMessage(sessionId, text, { first: true, attachments });
      void controller.interrupt();
      return;
    }
    const sent = codePendingMessage(text, new Date(), attachments);
    rememberSent(sessionId, echoed, sent.at);
    setPending({ ...sent, echoed, steered: busy && capabilities?.steer === true && !options.afterTurn });
    void controller.send(text, attachments, options).then((sent) => {
      if (sent) return;
      setPending(null);
      // What a button sent can be sent again from it; the draft stays as it was.
      if (options.offered) return;
      const { use, request } = openWorkflowMessage(text);
      if (use) attachWorkflow(use);
      chatInputRef.current?.fill(request);
    });
  }, [controller, echoed, sessionId, working, busy, capabilities, attachWorkflow]);

  /** The message with the workflow attached to it, which goes with this one alone. */
  const withWorkflow = (text: string) => {
    if (!workflow) return text;
    attachWorkflow(null);
    return buildWorkflowPrompt(workflow, text);
  };

  /** Holds a message until the running turn ends; with no turn running, sends it. */
  const sendLater = useCallback((text: string, attachments: readonly AttachmentInput[] = []) => {
    if (!text.trim()) return;
    if (working && controller.remote) send(text, attachments, { afterTurn: true });
    else if (working) queueCodeMessage(sessionId, text, { attachments });
    else send(text, attachments);
  }, [working, sessionId, send, controller.remote]);

  // The same "@" as Numo's composer: the CLI reads each mention's id (cli-message.ts).
  const mentions = useNumoMentionables(session?.projectId ?? null);
  // The menu keeps its pull requests a few minutes: one the agent just opened may not be among them yet.
  const { mentionables: catalog } = mentions;
  const sessionPullRequests = session?.pullRequests;
  const offered = useMemo<MentionOption[]>(() => {
    const listed = new Set(catalog.flatMap((option) => (option.type === "pull_request" ? [option.id] : [])));
    const missing = (sessionPullRequests ?? []).filter((pullRequest) => !listed.has(pullRequest.id));
    return missing.length === 0 ? catalog
      : [...catalog, ...missing.map(({ id, ref }) => ({ type: "pull_request" as const, id, label: ref }))];
  }, [catalog, sessionPullRequests]);
  // What the agent cited leads the menu, as what Numo cited does in its own (MIN-1396).
  const mentionables = useCitedMentions(offered, messages, cli);

  const header = headerStart ? (
    <div className={cn(CODE_COLUMN, "flex shrink-0 items-center gap-2 pt-1")}>
      <div className="min-w-0">{headerStart}</div>
    </div>
  ) : null;

  if (controller.error && !session) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        {header}
        <div className={cn(CODE_COLUMN, "py-3")}><CodeErrorMessage text={t("loadFailed")} /></div>
      </div>
    );
  }
  if (!session) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        {header}
        <div className={cn(CODE_COLUMN, "py-3")}><TextLinesSkeleton lines={5} /></div>
      </div>
    );
  }

  const cliName = CODE_AGENT_CLI_LABELS[session.cli];
  // Each message sent moves the thread to it, one that joined the running turn included.
  const userMessages = [...openers, ...messages.filter(isSteeredCodeMessage)];
  const replyCount = userMessages.filter((message) => askUserReplies.hiddenBubbleIds.has(message.id)).length;
  /**
   * Whether the agent has read a message (MIN-1406): said of each one it has
   * not, and of the latest while it works. Its answer says it afterwards.
   */
  const receiptOf = (message: AssistantMessage): string | undefined => {
    const receipt = codeReceiptOf(message);
    if (receipt === "delivered") return t("messageDelivered");
    return receipt === "read" && working && message.id === lastSentId ? t("messageRead") : undefined;
  };
  const renderMessage = (message: AssistantMessage) => {
    if (askUserReplies.hiddenBubbleIds.has(message.id)) return null;
    if (message.role === "assistant" && isCodeError(message) && message.content) {
      const code = message.metadata?.codeErrorCode;
      // Runners said it before a repository's own settings loaded on them too (MIN-1345).
      if (code === "repository_untrusted") return null;
      // On a teammate's shared computer, minddy's reach is explained in its ⓘ, never in the conversation (MIN-1215).
      if (code === "mcp_unavailable" && session.deviceUserId !== session.owner.id) return null;
      const text = code === "resume_failed" ? t("errorResumeFailed", { cli: cliName })
        : code === "mcp_unavailable" ? t("errorMcpUnavailable", { cli: cliName })
        : message.content;
      return <CodeErrorMessage key={message.id} text={text} />;
    }
    const shown = message.content?.trim() || message.tool_calls?.length || message.role === "user" ? (
      <ChatMessage
        key={message.id}
        message={message}
        // They change with each event: a message without calls stays as it is.
        toolCallResults={message.tool_calls?.length ? thread.results : undefined}
        askUserHidden={message.id === openQuestionMessageId}
        askUserAnswer={askUserReplies.byMessageId.get(message.id)}
        showCopyButton={copyIds.has(message.id)}
        pinCopyButton={message.id === latestCopyId}
        receipt={receiptOf(message)}
      />
    ) : null;
    const { sent, received } = codeNotesOf(message);
    if (sent.length === 0 && received.length === 0) return shown;
    return (
      <Fragment key={message.id}>
        {received.map((note, index) => (
          <CodeNote key={`received-${index}`} direction="received" peer={note.peer} text={note.text} />
        ))}
        {shown}
        {sent.map((text, index) => (
          <CodeNote key={`sent-${index}`} direction="sent" peer={session.sideChatOf ? "main" : "side_chat"} text={text} />
        ))}
      </Fragment>
    );
  };

  /**
   * Which model and reasoning ran an exchange, when they differ from the one
   * before. A conversation that never changed them says nothing: the header
   * already does.
   */
  const settingsKey = (turn: CodeTurnSummary) => `${turn.model ?? ""}\u0000${turn.effort ?? ""}`;
  const settingsChanged = new Set(summaries.filter((turn) => turn.model || turn.effort).map(settingsKey)).size > 1;
  let shownSettings: string | null = null;
  const exchangeHeader = (index: number): ReactNode => {
    const first = turnsByExchange.get(index)?.[0];
    if (!settingsChanged || !first || (!first.model && !first.effort)) return null;
    const key = settingsKey(first);
    if (key === shownSettings) return null;
    shownSettings = key;
    return (
      <AppTooltip key={`settings-${index}`} label={t("turnSettingsHint")}>
        <span className="w-fit">
          <MetaList
            className="text-xs text-muted-foreground"
            items={[
              first.model ? codeModelLabel(capabilities, first.model) : null,
              first.effort ? codeEffortLabel(first.effort, tAgent) : null,
            ]}
          />
        </span>
      </AppTooltip>
    );
  };
  // Under the last exchange alone: what the conversation just did, not a
  // history to scroll past.
  const lastExchangeFiles = (index: number): ReactNode => {
    const turns = turnsByExchange.get(index) ?? [];
    // The changed files close the turn: while the agent still works, the
    // edits it reports are steps, not the outcome.
    if (working && turns.at(-1)?.endedAt == null) return null;
    const files = changedFiles(turns);
    return files.length > 0 ? <CodeFileChanges key={`files-${index}`} changes={files} /> : null;
  };

  const waitsForPerson = activity.openQuestion !== null || activity.openApprovals.length > 0;
  // Once a turn changed files, and while the agent is free to be asked (MIN-1319).
  const asksForPullRequest = readOnly === null && !session.withoutFolder
    && summaries.some((turn) => turn.fileChanges.length > 0)
    && !working && !waitsForPerson && queued.length === 0;
  /** What `renderMessage` and `CodeTurn` read besides the thread, for the messages of a turn. */
  const turnReads = (block: AssistantTurn): unknown[] => [
    ...codeTurnReads(block, thread),
    t, tAgent, cliName, openQuestionMessageId, session.sideChatOf !== null, session.deviceUserId === session.owner.id,
    block.active && waitsForPerson, block.active && cloning,
    ...(block.summary ? [...block.work, block.summary] : block.work).flatMap(({ id }) => [
      askUserReplies.byMessageId.get(id), askUserReplies.hiddenBubbleIds.has(id), copyIds.has(id), id === latestCopyId,
      working && id === lastSentId,
    ]),
  ];
  const nodes: ReactNode[] = [exchangeHeader(-1)];
  let exchange = -1;
  for (const block of blocks) {
    if (block.kind === "message" && block.message.role === "user") {
      exchange += 1;
      nodes.push(renderMessage(block.message), exchangeHeader(exchange));
    } else if (block.kind === "message") {
      nodes.push(renderMessage(block.message));
    } else {
      nodes.push(
        <SettledCodeTurn key={block.key} reads={turnReads(block)} thread={thread} presenter={presenter}>
          <CodeTurn
            block={block}
            renderMessage={renderMessage}
            hiddenMessageIds={askUserReplies.hiddenBubbleIds}
            openQuestionMessageId={openQuestionMessageId}
            waitsForPerson={waitsForPerson}
            cloning={cloning && block.active}
          />
        </SettledCodeTurn>,
      );
    }
  }
  nodes.push(lastExchangeFiles(exchange));

  const readOnlyNotice = readOnly === "other_member"
    ? t("readOnlyOtherMember", { name: session.owner.name })
    : readOnly === "device_offline"
      ? t("readOnlyDeviceOffline")
      : null;

  return (
    <MentionLinksProvider value={mentions.links}>
      <PromptPullRequestsContext value={session.pullRequests}>
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        {header}
        {asksForPullRequest ? (
          <CodeCreatePullRequest onSend={(message) => send(message, [], { offered: true })} />
        ) : null}

        <CodeThreadProvider value={thread}>
          <ToolCallPresenterProvider value={presenter}>
            <Conversation
              data-above-dock
              className="min-h-0 flex-1"
              conversationId={sessionId}
              sentCount={userMessages.length - replyCount}
              replyCount={replyCount}
              aria-busy={working}
              aria-live={working ? "off" : "polite"}
            >
              <ConversationContent className={cn(CODE_COLUMN, CODE_THREAD_SPACING)}>
                <ConversationHistory conversationId={sessionId}>{nodes}</ConversationHistory>
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>
            <CodeSubagentPanel panel={subagentPanel} capabilities={capabilities} waitsForPerson={waitsForPerson} />
          </ToolCallPresenterProvider>
        </CodeThreadProvider>

        <div data-keyboard-dock className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4")}>
          {showsCodeTodos(todos, working) ? <CodeTodoList todos={todos} /> : null}
          {controller.checking ? null : readOnlyNotice ? (
            // The composer itself, unavailable, its placeholder saying why. The kept draft
            // stays out of it: it would hide that text, and comes back with the real one.
            <ChatInput
              className="px-0 py-0 pb-0"
              placeholder={readOnlyNotice}
              disabled
              autoFocus={false}
              onSend={() => false}
              {...attachProps}
            />
          ) : (
            <>
              {startProblem ? (
                <CodeStartProblem
                  // What an older minddy lacks here is a folder of the conversation's own, not the CLI (MIN-1308).
                  reason={startProblem.reason !== "unsupported" ? startProblem.reason
                    : session.sideChatOf ? "side_chat_unsupported" : session.withoutFolder ? "folder_required" : startProblem.reason}
                  message={startProblem.message}
                  cli={session.cli}
                  projectId={session.projectId}
                  remote={controller.remote}
                  runner={sessionRunner}
                  onFixed={controller.clearStartProblem}
                />
              ) : null}
              {openApproval ? (
                <CodeApprovalCard
                  key={openApproval.requestId}
                  approval={openApproval}
                  onRespond={(decision) => controller.respond(openApproval.requestId, { kind: "approval", decision })}
                />
              ) : openQuestion ? (
                <AskUserCard
                  key={openQuestion.requestId}
                  questions={openQuestion.questions}
                  onAnswer={(text) => respondQuestion(text)}
                  onSkip={() => respondQuestion(null)}
                />
              ) : null}
              <div className={cn("flex flex-col gap-2", (openApproval || openQuestion) && "hidden")}>
                {queued.length > 0 ? (
                  <ul className="flex flex-col gap-1" aria-label={t("queuedLabel")}>
                    {queued.map((message) => (
                      <li key={message.id} className="flex min-w-0 items-center gap-2 rounded-lg bg-surface-sunken py-1 pr-1 pl-3 text-sm">
                        <span className="shrink-0 text-xs text-muted-foreground">{t("queuedLabel")}</span>
                        <span className="min-w-0 flex-1 truncate"><QueuedText text={message.text} /></span>
                        {message.attachments?.length ? (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {t("queuedFiles", { count: message.attachments.length })}
                          </span>
                        ) : null}
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t("queuedRemove")}
                          onClick={() => unqueueCodeMessage(sessionId, message.id)}
                        >
                          <AppIcon icon={Cancel01Icon} className="size-3.5" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {waitingNotes.length > 0 ? <WaitingCodeNotes notes={waitingNotes} /> : null}
                {nextReplies.length > 0 && !working && queued.length === 0 ? (
                  <CodeNextReplies replies={nextReplies} onPick={(text) => send(text, [], { offered: true })} />
                ) : null}
                <ChatInput
                  ref={chatInputRef}
                  className="px-0 py-0 pb-0"
                  {...keptDraft}
                  placeholder={t("composerPlaceholder", { cli: cliName })}
                  onSend={(text, resources) => send(withWorkflow(text), codeMessageFiles(resources))}
                  allowEmpty={workflow !== null}
                  contextSlot={workflow ? (attachments: ChatInputContextAttachments) => (
                    <AssistantContextBar
                      lead={workflowContextItems(workflow, () => attachWorkflow(null))}
                      chips={[]}
                      resources={attachments.resources}
                      pending={attachments.pending}
                      disabledKeys={NO_KEYS}
                      onToggle={() => {}}
                      onRemove={() => {}}
                      onRemoveResource={attachments.onRemove}
                      onRemovePending={attachments.onRemovePending}
                      scopeProjectId={session.projectId}
                      showAddButton={false}
                    />
                  ) : undefined}
                  {...attachProps}
                  mentionables={mentionables}
                  onMentionQuery={mentions.onMentionQuery}
                  commands={commands}
                  onAbort={capabilities?.interrupt === false ? undefined : () => void controller.interrupt()}
                  isStreaming={working}
                  // Typed during a turn, a message goes into it, or waits for its end from the menu.
                  sendWhileStreaming
                  alternateSends={[{
                    key: "queue", label: t("sendWhenDone"),
                    onSend: (text, resources) => sendLater(withWorkflow(text), codeMessageFiles(resources)),
                  }]}
                streamingSendLabel={capabilities?.steer === true ? t("sendSteer") : t("sendInterrupt")}
                />
              </div>
            </>
          )}
          {main ? null : <CodeComposerBar
            project={(
              <CodeSessionPlace
                project={session.projectId === null ? null
                  : projects.find((candidate) => candidate.id === session.projectId)}
                withoutFolder={session.withoutFolder}
                deviceId={session.deviceId ?? null}
                worktree={worktree}
              />
            )}
            agent={(
              <>
                <CodeModelPicker
                  cli={session.cli}
                  accounts={controller.accounts}
                  accountId={session.accountId}
                  onAccountChange={controller.changeAccount ? (accountId) => void controller.changeAccount?.(accountId) : undefined}
                  capabilities={capabilities}
                  model={session.model}
                  effort={session.effort}
                  lastTurn={lastTurnOnModel(summaries, session.model)}
                  // A routine's agent has full access and never asks (MIN-1362): there is nothing to pick.
                  permissionMode={session.routineId ? null : session.permissionMode}
                  onChange={(model, effort) => void controller.changeModel(model, effort)}
                  fast={session.fastMode}
                  onFastChange={(next) => void controller.changeFast(next)}
                  // Its owner changes the permissions at any time, the other settings between turns.
                  onPermissionModeChange={readOnly === null && !session.routineId
                    ? (mode) => void controller.changePermissionMode(mode) : undefined}
                  permissionModeNote={working && !controller.livePermissionMode ? t("permissionModeNextTurn") : undefined}
                  readOnly={readOnly !== null || working}
                />
                {context ? <CodeContextMeter usage={context} /> : null}
              </>
            )}
          />}
        </div>
      </div>
      </PromptPullRequestsContext>
    </MentionLinksProvider>
  );
}

/**
 * Where a conversation runs once it started (MIN-1212): its project's icon
 * and its computer, which it stays on. The computer shows to its owner,
 * whose machines these are; anyone else reads the project's name.
 */
function CodeSessionPlace({ project, deviceId, worktree, withoutFolder }: {
  /** Null for a conversation without a project (MIN-1308); undefined when it is not known here. */
  project: Project | null | undefined; deviceId: string | null; worktree: boolean; withoutFolder: boolean;
}) {
  const localId = useCodeDeviceId();
  const { all } = useCodeMachines({ enabled: deviceId !== null });
  if (!deviceId || !all.some((device) => device.id === deviceId)) return <CodeProjectChip project={project} />;
  return (
    <CodePlacePicker project={project} machines={all} chosenId={deviceId} localId={localId} local={deviceId === localId}
      worktree={worktree} withoutFolder={withoutFolder} />
  );
}
