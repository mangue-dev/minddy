"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { CodeSessionOrigin } from "@/lib/code-agent/sessions";

/** What the person settled in the launch dialog, besides the settings this device remembers. */
export interface CodeLaunchChoice {
  /** Null for a conversation without a project (MIN-1308). */
  projectId: string | null;
  /** The agent works without the project's folder. */
  withoutFolder: boolean;
  /** What they asked for, when the request wanted instructions; empty otherwise. */
  instructions: string;
}

/** An agent about to be launched, from anywhere in the app (MIN-1331). */
export interface CodeLaunchRequest {
  projectId: string | null;
  /**
   * The project can still be changed: work that belongs to none, such as a
   * task of the notebook. An issue or a pull request keeps its own.
   */
  chooseProject?: boolean;
  origin: CodeSessionOrigin;
  /** The pull request's head is in a fork: a worktree cannot hold it. */
  fromFork?: boolean;
  /** What it is asked to do ("Implement the issue"), under the dialog's title. */
  action?: string;
  /** What it will work on, under the action. */
  subject?: string;
  /** The dialog asks what to do (Custom). */
  asksInstructions?: boolean;
  /** Runs once the person confirms: nothing has started, moved or been written before. */
  launch: (choice: CodeLaunchChoice) => void | Promise<void>;
}

type RequestCodeLaunch = (request: CodeLaunchRequest) => void;

const RequestContext = createContext<RequestCodeLaunch | null>(null);
const PendingContext = createContext<{
  request: CodeLaunchRequest | null;
  /** Tells two requests apart: each one opens on a fresh form. */
  round: number;
  close: () => void;
} | null>(null);

/**
 * Holds the one launch dialog of the app, above every surface that offers the
 * agent: a card, a menu or a form can be gone by the time it is confirmed.
 */
export function CodeLaunchProvider({ children }: { children: ReactNode }) {
  const [{ request, round }, setPending] = useState<{ request: CodeLaunchRequest | null; round: number }>(
    { request: null, round: 0 });
  const open = useCallback((next: CodeLaunchRequest) => {
    setPending((current) => ({ request: next, round: current.round + 1 }));
  }, []);
  const close = useCallback(() => setPending((current) => ({ ...current, request: null })), []);
  const pending = useMemo(() => ({ request, round, close }), [request, round, close]);
  return (
    <RequestContext.Provider value={open}>
      <PendingContext.Provider value={pending}>{children}</PendingContext.Provider>
    </RequestContext.Provider>
  );
}

/** Opens the launch dialog; null outside the signed-in app, where no agent can be launched. */
export function useRequestCodeLaunch(): RequestCodeLaunch | null {
  return useContext(RequestContext);
}

/** The launch being settled, for the dialog alone. */
export function usePendingCodeLaunch() {
  const pending = useContext(PendingContext);
  if (!pending) throw new Error("usePendingCodeLaunch must be used within a CodeLaunchProvider");
  return pending;
}
