"use client";

import { useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RowsSkeleton, TextLinesSkeleton } from "@/components/loading-skeletons";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { isUuid } from "@/lib/app-urls";
import type { AssistantPageContext } from "@/lib/assistant-types";
import { useAuthOptional } from "@/lib/auth-context";
import { opensCodeSideChats } from "@/lib/code-agent/acp-profiles";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { splitPinnedCodeSessions } from "@/lib/code-agent/session-groups";
import type { CodeSession, CodeSessionDetail } from "@/lib/code-agent/sessions";
import { withCodeProject } from "@/lib/code-agent/use-code-projects";
import { codeSessionQueryKey, fetchCodeSessionSince } from "@/lib/code-sessions-api";
import { matchesModCombo } from "@/lib/keyboard/mod-combo";
import { SIDE_CHAT_SHORTCUT_KEY } from "@/lib/keyboard/shortcuts";
import { isTerminalShortcut } from "@/lib/keyboard/terminal-shortcut";
import type { Project } from "@/lib/types";
import type { MyCodeSessionsState } from "@/lib/use-my-code-sessions";
import { useStableCallback } from "@/lib/use-stable-callback";
import { isVisibleOverlay } from "@/lib/visible-overlays";
import { CodeChat } from "./code-chat";
import { CodeComposerMemoryProvider } from "./code-composer-memory";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodeSessionRow } from "./code-session-row";
import { CodeSideChatPanel } from "./code-side-chat-panel";
import { useCodeTerminal } from "./use-code-terminal";

/**
 * The assistant in Code mode (MIN-1132): the conversation being read, or the
 * composer of a new one, laid out like Numo's chat. The header's
 * conversations popover lists the viewer's own (`CodeSessionList`), and its
 * new-conversation button returns to the composer.
 */
export default function CodeSessionsPane({ state, projectId, pageContext = null, intro = false }: {
  state: MyCodeSessionsState;
  /** The project on screen, offered first for a new conversation. */
  projectId: string | null;
  /** What is on screen, offered as context for a new conversation (MIN-1290). */
  pageContext?: AssistantPageContext | null;
  /** A new conversation opens on the start screen's sentence (the Agents page, MIN-1234). */
  intro?: boolean;
}) {
  return (
    <CodeComposerMemoryProvider value={state.composerMemory}>
      <CodeSessionsView state={state} projectId={projectId} pageContext={pageContext} intro={intro} />
    </CodeComposerMemoryProvider>
  );
}

function CodeSessionsView({ state, projectId, pageContext, intro }: {
  state: MyCodeSessionsState;
  projectId: string | null;
  pageContext: AssistantPageContext | null;
  intro: boolean;
}) {
  const { view, canStart } = state;

  if (view.kind === "chat") {
    if (!isUuid(view.sessionId)) return <LinkedCodeChat key={view.sessionId} code={view.sessionId} onSideChat={state.openSideChats}
      onStartWorkflow={state.startWorkflow} />;
    return (<>
      <CodeSideChatPanel mainId={view.sessionId} shown={view.sideChats ?? null} onShow={state.openSideChats}
        onClose={state.closeSideChats} />
      <ConversationShortcuts open={Boolean(view.sideChats)} onToggle={() => {
        if (view.sideChats) state.closeSideChats();
        else state.openSideChats(view.sessionId);
      }} sessionId={view.sessionId} />
      <CodeChat
        // Build's message for a conversation already shown is written in a fresh composer.
        key={view.draft ? `${view.sessionId}:${view.draft.seed}` : view.sessionId}
        sessionId={view.sessionId}
        pendingMessage={view.pending}
        initialMessage={view.draft?.message}
        initialTurnKind={view.draft?.turnKind ?? null}
        focusOnOpen={view.focus}
        onSideChat={state.openSideChats}
        onStartWorkflow={state.startWorkflow}
        className="min-h-0 flex-1"
      />
    </>);
  }
  if (view.kind !== "new") return null;
  const prepared = view.draft;
  if (prepared && prepared.draft.origin !== "free") {
    const { draft, seed } = prepared;
    return (
      <CodeNewSession
        key={`${draft.key}:${seed}`}
        className="min-h-0 flex-1"
        projectId={draft.projectId}
        origin={draft.origin}
        pullRequestId={draft.pullRequestId}
        issueId={draft.issueId}
        branch={draft.branch}
        fromFork={draft.fromFork}
        initialMessage={draft.message || undefined}
        initialTurnKind={draft.turnKind}
        autoSend={prepared.autoSend}
        // Nothing to send yet: the person came to write it.
        focusOnOpen={!draft.message.trim()}
        initialAttachments={draft.attachments}
        pageContext={draft.context}
        initialWithoutFolder={draft.withoutFolder}
        memoryKey={`new:${draft.key}`}
        onStarted={(session, pending) => state.started(session, pending, seed)}
        onFailed={(sessionId) => state.startFailed(sessionId, view)}
      />
    );
  }
  if (canStart) {
    return (
      <NewFreeSession
        key={prepared ? prepared.seed : undefined}
        seed={prepared?.seed}
        state={state}
        projectId={projectId}
        // A prompt handed over from elsewhere brings its own: the page behind has no say in it.
        pageContext={prepared?.draft.context ?? pageContext}
        intro={intro}
        initialMessage={prepared?.draft.message || undefined}
        autoSend={prepared?.autoSend}
        initialWithoutFolder={prepared?.draft.withoutFolder}
      />
    );
  }
  return null;
}

/**
 * The keys of the conversation on screen, from its composer too:
 *
 * - ⌘; opens its side chats and closes them;
 * - Ctrl+` opens a terminal in its folder (MIN-1278).
 *
 * Each does nothing where the menu's option is missing or unavailable:
 * someone else's conversation, one whose CLI has not started, or one that
 * runs on another computer.
 */
function ConversationShortcuts({ sessionId, open, onToggle }: { sessionId: string; open: boolean; onToggle: () => void }) {
  const client = useQueryClient();
  const userId = useAuthOptional()?.user?.id ?? null;
  const terminal = useCodeTerminal();
  const anchor = useRef<HTMLSpanElement>(null);
  const onKeyDown = useStableCallback((event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    const sideChats = matchesModCombo(event, SIDE_CHAT_SHORTCUT_KEY);
    if (!sideChats && !isTerminalShortcut(event)) return;
    const pane = anchor.current?.parentElement;
    // Kept hidden behind another tab, or under a dialog that has the keyboard.
    if (!pane || !isVisibleOverlay(pane)) return;
    if (!open && [...document.querySelectorAll('[role="dialog"][data-state="open"]')]
      .some((dialog) => !dialog.contains(pane) && isVisibleOverlay(dialog))) return;
    const session = client.getQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId))?.session;
    if (!session) return;
    if (sideChats) {
      if (session.owner.id !== userId || session.nativeSessionId === null || !opensCodeSideChats(session.cli)) return;
      event.preventDefault();
      onToggle();
    } else if (terminal.available(session)) {
      event.preventDefault();
      void terminal.open(session);
    }
  });
  useEffect(() => {
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);
  return <span ref={anchor} hidden />;
}

/** A conversation on a project's code alone, or on no project (MIN-1308). */
function NewFreeSession({ seed, state, projectId, pageContext, intro, initialMessage, autoSend, initialWithoutFolder }: {
  /** The composer it is, for a conversation prepared elsewhere. */
  seed?: number;
  state: MyCodeSessionsState;
  projectId: string | null;
  pageContext: AssistantPageContext | null;
  intro: boolean;
  /** What Build wrote in the composer for the person to send (MIN-1206). */
  initialMessage?: string;
  /** Send it at once, or once checked (lib/use-my-code-sessions.ts). */
  autoSend?: boolean | "checking";
  /** Opens without the project's folder, as settled in the launch dialog. */
  initialWithoutFolder?: boolean;
}) {
  const { projects: offered, started, setNewProjectId } = state;
  const project = state.projectForNew(projectId);
  return (
    <CodeNewSession
      className="min-h-0 flex-1"
      projectId={project?.id ?? null}
      projects={withCodeProject(offered, project)}
      onProjectChange={setNewProjectId}
      origin="free"
      intro={intro}
      initialMessage={initialMessage}
      autoSend={autoSend}
      initialWithoutFolder={initialWithoutFolder}
      pageContext={pageContext}
      memoryKey="new:free"
      onStarted={(session, pending) => started(session, pending, seed)}
      onFailed={(sessionId) => state.startFailed(sessionId, state.view)}
    />
  );
}

/** The conversations a text matches: by title and project, as their rows show them, and by CLI, issue and any of their pull requests. */
export function filterCodeSessions(sessions: readonly CodeSession[], projects: readonly Project[], query: string): CodeSession[] {
  return sessions.filter((session) => {
    const cli = CODE_AGENT_CLI_LABELS[session.cli];
    const project = projects.find((candidate) => candidate.id === session.projectId);
    return matchesFilter(query, [session.title ?? cli, project?.name, cli, session.issueRef,
      ...session.pullRequests.map((pullRequest) => pullRequest.ref)]);
  });
}

/**
 * The viewer's own code conversations, in the assistant header's conversations
 * popover, the pinned ones first, filtered by its field (MIN-1197).
 */
export function CodeSessionList({ state, onOpen, query = "", onVisibleCountChange }: {
  state: MyCodeSessionsState;
  onOpen: () => void;
  query?: string;
  onVisibleCountChange?: (count: number) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const tc = useTranslations("Common");
  const { sessions, allProjects, view, setView } = state;
  const shown = useMemo(() => {
    const { pinned, others } = splitPinnedCodeSessions(filterCodeSessions(sessions ?? [], allProjects, query));
    return [...pinned, ...others];
  }, [sessions, allProjects, query]);
  useEffect(() => {
    onVisibleCountChange?.(shown.length);
  }, [onVisibleCountChange, shown.length]);
  if (!sessions) {
    return state.failed
      ? <div className="p-2"><CodeErrorMessage text={t("listLoadFailed")} /></div>
      : <RowsSkeleton rows={3} leading="avatar-sm" className="gap-3 p-2" />;
  }
  if (sessions.length === 0) {
    return <p className="px-3 py-6 text-center text-sm text-muted-foreground">{tAssistant("noConversations")}</p>;
  }
  if (shown.length === 0) {
    return <p className="px-3 py-4 text-center text-sm text-muted-foreground">{tc("noFilterMatch")}</p>;
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {shown.map((session) => (
        <li key={session.id}>
          <CodeSessionRow
            session={session}
            project={allProjects.find((project) => project.id === session.projectId) ?? null}
            active={view.kind === "chat" && view.sessionId === session.id}
            onOpen={() => {
              setView({ kind: "chat", sessionId: session.id });
              onOpen();
            }}
          />
        </li>
      ))}
    </ul>
  );
}

/** The conversation a link names by its short code: the chat needs its id. */
function LinkedCodeChat({ code, onSideChat, onStartWorkflow }: {
  code: string;
  onSideChat: MyCodeSessionsState["openSideChats"];
  onStartWorkflow: MyCodeSessionsState["startWorkflow"];
}) {
  const t = useTranslations("CodeAgent");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["code-session", "link", code],
    queryFn: async () => {
      const detail = await fetchCodeSessionSince(code, -1);
      // The chat starts from what was just read.
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(detail.session.id), (held) => held ?? detail);
      return detail.session.id;
    },
    staleTime: Infinity,
  });
  if (query.data) return <CodeChat sessionId={query.data} onSideChat={onSideChat} onStartWorkflow={onStartWorkflow} className="min-h-0 flex-1" />;
  return (
    <div className="p-4">
      {query.isError ? <CodeErrorMessage text={t("loadFailed")} /> : <TextLinesSkeleton lines={5} />}
    </div>
  );
}
