"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { projectIdFromPath } from "./project-id-from-path";
import { retainedAppViewKind } from "./retained-app-views";

/**
 * The issue board this device last showed, which Home offers to go back to.
 * Only the project's id is kept: Home reads its name, and its right to be
 * listed, from the projects of the account.
 */
export interface LastBoard {
  /** Null for My issues. */
  projectId: string | null;
  at: number;
}

const KEY = "minddy-last-board";
/** Past this, the board is no longer what the reader was doing. */
export const LAST_BOARD_MS = 7 * 86_400_000;
/** The visit goes on while the board stays open: its time is written again this often. */
const REFRESH_MS = 60_000;

const listeners = new Set<() => void>();

export function parseLastBoard(raw: string | null, now: number): LastBoard | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<LastBoard> | null;
    if (typeof value?.at !== "number" || now - value.at > LAST_BOARD_MS) return null;
    if (value.projectId !== null && typeof value.projectId !== "string") return null;
    return { projectId: value.projectId, at: value.at };
  } catch {
    return null;
  }
}

function read(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

function record(projectId: string | null) {
  try { localStorage.setItem(KEY, JSON.stringify({ projectId, at: Date.now() })); } catch { /* Private mode: nothing to go back to. */ }
  for (const listener of listeners) listener();
}

/** Notes the board on screen, for as long as it is. `ready` once the projects are known, which an address names by a short code. */
export function useRecordLastBoard(ready: boolean): void {
  const pathname = usePathname();
  useEffect(() => {
    if (!ready) return;
    const kind = retainedAppViewKind(pathname);
    if (kind !== "global-board" && kind !== "project-board") return;
    const projectId = kind === "project-board" ? projectIdFromPath(pathname) : null;
    if (kind === "project-board" && !projectId) return;
    const note = () => { if (document.visibilityState === "visible") record(projectId); };
    note();
    const timer = setInterval(note, REFRESH_MS);
    return () => clearInterval(timer);
  }, [pathname, ready]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useLastBoard(now: number): LastBoard | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseLastBoard(raw, now), [raw, now]);
}
