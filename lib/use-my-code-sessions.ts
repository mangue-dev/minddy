"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { fetchMyCodeSessions } from "./code-sessions-api";
import { useProjects } from "./projects-context";
import { MY_CODE_SESSIONS_KEY } from "./query-keys";
import { capabilitiesForProject } from "./use-project-capabilities";

/** What the assistant's Code mode shows. */
export type MyCodeView =
  | { kind: "list" }
  | { kind: "new" }
  /** A conversation, by id, or by the short code of a link. */
  | { kind: "chat"; sessionId: string };

/**
 * The assistant's Code mode (MIN-1132): the viewer's own conversations on a
 * pull request or on no record at all, across projects. Those started from an
 * issue stay in that issue. A link also opens another member's conversation
 * here, without listing it.
 *
 * Starting one needs the desktop app and a project the viewer can write to.
 * Elsewhere the mode shows only when there is something to read.
 */
export function useMyCodeSessions({ open }: { open: boolean }) {
  const bridge = useCodeBridge();
  const userId = useAuthOptional()?.user?.id ?? null;
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const [chosen, setView] = useState<MyCodeView | null>(null);

  const query = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY,
    queryFn: fetchMyCodeSessions,
    enabled: open && userId !== null,
  });
  const sessions = query.data;
  const projects = useMemo(
    () => allProjects.filter((project) => capabilitiesForProject(project, userId).canWrite),
    [allProjects, userId],
  );
  const canStart = bridge !== null && projects.length > 0;

  const listed = bridge !== null || (sessions?.length ?? 0) > 0;

  // With nothing to list, the mode opens on the composer.
  const view: MyCodeView = chosen ?? { kind: sessions?.length === 0 && canStart ? "new" : "list" };

  const started = useCallback((sessionId: string) => {
    setView({ kind: "chat", sessionId });
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
  }, [client]);

  return {
    sessions,
    failed: query.isError,
    /** The projects a conversation can start in. */
    projects,
    allProjects,
    canStart,
    /** There is a list to go to; false for someone who only reads a linked conversation. */
    listed,
    visible: listed || chosen?.kind === "chat",
    view,
    setView,
    started,
  };
}

export type MyCodeSessionsState = ReturnType<typeof useMyCodeSessions>;
