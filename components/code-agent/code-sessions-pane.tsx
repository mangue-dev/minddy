"use client";

import { useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RowsSkeleton, TextLinesSkeleton } from "@/components/loading-skeletons";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { isUuid } from "@/lib/app-urls";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, fetchCodeSessionSince } from "@/lib/code-sessions-api";
import type { MyCodeSessionsState } from "@/lib/use-my-code-sessions";
import { CodeChat } from "./code-chat";
import { CodeComposerMemoryProvider } from "./code-composer-memory";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodeSessionRow } from "./code-session-row";

/**
 * The assistant in Code mode (MIN-1132): the conversation being read, or the
 * composer of a new one, laid out like Numo's chat. The header's
 * conversations popover lists the viewer's own (`CodeSessionList`), and its
 * new-conversation button returns to the composer.
 */
export default function CodeSessionsPane({ state, projectId }: {
  state: MyCodeSessionsState;
  /** The project on screen, offered first for a new conversation. */
  projectId: string | null;
}) {
  return (
    <CodeComposerMemoryProvider value={state.composerMemory}>
      <CodeSessionsView state={state} projectId={projectId} />
    </CodeComposerMemoryProvider>
  );
}

function CodeSessionsView({ state, projectId }: { state: MyCodeSessionsState; projectId: string | null }) {
  const { view, canStart } = state;

  if (view.kind === "chat") {
    if (!isUuid(view.sessionId)) return <LinkedCodeChat key={view.sessionId} code={view.sessionId} />;
    return (
      <CodeChat
        // Build's message for a conversation already shown is written in a fresh composer.
        key={view.draft ? `${view.sessionId}:${view.draft.seed}` : view.sessionId}
        sessionId={view.sessionId}
        pendingMessage={view.pending}
        initialMessage={view.draft?.message}
        className="min-h-0 flex-1"
      />
    );
  }
  const prepared = view.draft;
  if (prepared && prepared.draft.origin !== "free") {
    const { draft, seed, problem } = prepared;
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
        initialProblem={problem}
        memoryKey={`new:${draft.key}`}
        onStarted={state.started}
      />
    );
  }
  if (canStart) {
    return (
      <NewFreeSession
        key={prepared ? prepared.seed : undefined}
        state={state}
        projectId={projectId}
        initialMessage={prepared?.draft.message || undefined}
      />
    );
  }
  // Outside the desktop app, with nothing open: where a conversation starts (MIN-1200).
  return state.machineAvailable ? <StartOnDesktopHint /> : null;
}

function StartOnDesktopHint() {
  const t = useTranslations("CodeAgent");
  return (
    <p className="mx-auto max-w-sm px-6 py-10 text-center text-sm text-muted-foreground">{t("startOnDesktopHint")}</p>
  );
}

/** A conversation on a project's code alone, in a worktree of its own. */
function NewFreeSession({ state, projectId, initialMessage }: {
  state: MyCodeSessionsState;
  projectId: string | null;
  /** What Build wrote in the composer for the person to send (MIN-1206). */
  initialMessage?: string;
}) {
  const { projects, sessions, started, newProjectId, setNewProjectId } = state;
  // The project picked here, else the one on screen, else the latest conversation's.
  const project = [newProjectId, projectId, sessions?.[0]?.projectId]
    .flatMap((id) => projects.find((candidate) => candidate.id === id) ?? [])[0] ?? projects[0];
  if (!project) return null;
  return (
    <CodeNewSession
      className="min-h-0 flex-1"
      projectId={project.id}
      projects={projects}
      onProjectChange={setNewProjectId}
      origin="free"
      initialMessage={initialMessage}
      memoryKey="new:free"
      onStarted={started}
    />
  );
}

/**
 * The viewer's own code conversations, in the assistant header's conversations
 * popover, filtered by its field: on the title, the project and the CLI, what
 * a row shows (MIN-1197).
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
  const shown = useMemo(() => (sessions ?? []).filter((session) => {
    const cli = CODE_AGENT_CLI_LABELS[session.cli];
    const project = allProjects.find((candidate) => candidate.id === session.projectId);
    return matchesFilter(query, [session.title ?? cli, project?.name, cli]);
  }), [sessions, allProjects, query]);
  useEffect(() => {
    onVisibleCountChange?.(shown.length);
  }, [onVisibleCountChange, shown.length]);
  if (!sessions) {
    return state.failed
      ? <div className="p-2"><CodeErrorMessage text={t("listLoadFailed")} /></div>
      : <RowsSkeleton rows={3} leading="avatar-sm" secondLine className="gap-3 p-2" />;
  }
  if (sessions.length === 0) {
    return <p className="px-3 py-6 text-center text-sm text-muted-foreground">{tAssistant("noConversations")}</p>;
  }
  if (shown.length === 0) {
    return <p className="px-3 py-4 text-center text-sm text-muted-foreground">{tc("noFilterMatch")}</p>;
  }
  return (
    <ul className="flex flex-col gap-1.5">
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
function LinkedCodeChat({ code }: { code: string }) {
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
  if (query.data) return <CodeChat sessionId={query.data} className="min-h-0 flex-1" />;
  return (
    <div className="p-4">
      {query.isError ? <CodeErrorMessage text={t("loadFailed")} /> : <TextLinesSkeleton lines={5} />}
    </div>
  );
}
