"use client";

import { useTranslations } from "next-intl";
import { CodeErrorMessage } from "@/components/code-agent/code-messages";
import { CodeSessionRow } from "@/components/code-agent/code-session-row";
import { AgentsListSkeleton } from "@/components/code-agent/agents-loading-skeleton";
import { agentSessionHref } from "@/lib/app-urls";
import { groupCodeSessions, type CodeSessionGroupKey } from "@/lib/code-agent/session-groups";
import type { CodeSession } from "@/lib/code-agent/sessions";
import type { MessageKey } from "@/lib/i18n-keys";
import type { Project } from "@/lib/types";
import { useLiveNow } from "@/lib/use-live-now";

const GROUP_LABELS: Record<CodeSessionGroupKey, MessageKey<"AgentsPage">> = {
  waiting: "groupWaiting",
  running: "groupRunning",
  earlier: "groupEarlier",
};

/**
 * The conversations of the Agents page's sidebar (MIN-1234): those waiting
 * for the person, those at work, then the others, latest first.
 */
export function AgentsSessionList({ sessions, failed, filtered, projects, activeId, onOpen }: {
  /** The conversations the filter kept; undefined while they load. */
  sessions: readonly CodeSession[] | undefined;
  failed: boolean;
  /** A text narrows the list. */
  filtered: boolean;
  projects: readonly Project[];
  activeId: string | null;
  onOpen: (sessionId: string) => void;
}) {
  const t = useTranslations("AgentsPage");
  const tCode = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const tc = useTranslations("Common");
  const now = useLiveNow();
  if (!sessions) {
    return failed ? <div className="p-2"><CodeErrorMessage text={tCode("listLoadFailed")} /></div> : <AgentsListSkeleton />;
  }
  if (sessions.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-sm text-muted-foreground">
        {filtered ? tc("noFilterMatch") : tAssistant("noConversations")}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4 pt-2 pb-4">
      {groupCodeSessions(sessions, now.getTime()).map((group) => (
        <section key={group.key} aria-labelledby={`agents-group-${group.key}`}>
          <h2 id={`agents-group-${group.key}`} className="px-2.5 pb-1 text-xs font-medium text-muted-foreground">
            {t(GROUP_LABELS[group.key])}
          </h2>
          <ul className="flex flex-col gap-0.5">
            {group.sessions.map((session) => (
              <li key={session.id}>
                <CodeSessionRow
                  session={session}
                  project={projects.find((project) => project.id === session.projectId) ?? null}
                  active={session.id === activeId}
                  href={agentSessionHref(session.id)}
                  onOpen={() => onOpen(session.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
