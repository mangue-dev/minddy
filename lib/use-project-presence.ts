"use client";

// The React half of lib/project-presence.ts (MIN-1089): who else has the
// project open right now.
//
// Any number of surfaces may call it for the same project; they share one
// channel, which outlives a move from one project surface to the next.

import { useEffect, useState } from "react";

import { useAuth } from "./auth-context";
import { openProjectPresence } from "./project-presence";
import { useShare } from "./share-context";

const NOBODY: readonly string[] = [];

/** Long enough to cross a navigation between two project surfaces. */
const LINGER_MS = 2_000;

/**
 * The ids of the OTHER accounts with a visible tab on this project, in arrival
 * order. Never the current account. Always empty for a share guest, who is
 * neither shown to the members nor told who they are.
 */
export function useProjectPresence(projectId: string | null | undefined): readonly string[] {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const guest = !!useShare();
  const [people, setPeople] = useState<readonly string[]>(NOBODY);

  useEffect(() => {
    if (!projectId || !userId || guest) return;
    const presence = openProjectPresence({
      projectId,
      userId,
      onPeople: setPeople,
      lingerMs: LINGER_MS,
    });
    return () => {
      presence.close();
      setPeople(NOBODY);
    };
  }, [projectId, userId, guest]);

  return people;
}
