"use client";

import { useCallback, useEffect, useState } from "react";

import { getDesktopBridge, type DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { CodeCliStatus, CodeRepoChoice, CodeRepoState } from "./desktop";

/**
 * The code agent's half of the desktop bridge (MIN-1132), and the device
 * state it exposes: the CLIs on this computer and each project's repository
 * folder. Null on the web and in shells that predate the code agent; read
 * after mount, so the server render and the first client render agree.
 */
export function useCodeBridge(): DesktopCodeBridge | null {
  const [bridge, setBridge] = useState<DesktopCodeBridge | null>(null);
  useEffect(() => {
    setBridge(getDesktopBridge()?.code ?? null);
  }, []);
  return bridge;
}

export function useCodeClis(): {
  bridge: DesktopCodeBridge | null;
  statuses: CodeCliStatus[] | null;
  checking: boolean;
  refresh: () => Promise<void>;
} {
  const bridge = useCodeBridge();
  const [statuses, setStatuses] = useState<CodeCliStatus[] | null>(null);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async (refresh: boolean) => {
    if (!bridge) return;
    setChecking(true);
    try {
      setStatuses(await bridge.clis({ refresh }));
    } finally {
      setChecking(false);
    }
  }, [bridge]);

  useEffect(() => {
    void load(false);
  }, [load]);

  return { bridge, statuses, checking, refresh: () => load(true) };
}

/** Every view of a project's folder follows a choice made in another one. */
const repoWatchers = new Set<(projectId: string, repo: CodeRepoState | null) => void>();

function announceRepo(projectId: string, repo: CodeRepoState | null): void {
  for (const watcher of repoWatchers) watcher(projectId, repo);
}

export function useCodeRepo(projectId: string): {
  bridge: DesktopCodeBridge | null;
  repo: CodeRepoState | null;
  loaded: boolean;
  choose: () => Promise<CodeRepoChoice | null>;
  forget: () => Promise<void>;
} {
  const bridge = useCodeBridge();
  const [repo, setRepo] = useState<CodeRepoState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const watcher = (changed: string, next: CodeRepoState | null) => {
      if (changed === projectId) setRepo(next);
    };
    repoWatchers.add(watcher);
    return () => void repoWatchers.delete(watcher);
  }, [projectId]);

  useEffect(() => {
    if (!bridge) return;
    let current = true;
    void bridge.repo(projectId).then((state) => {
      if (!current) return;
      setRepo(state);
      setLoaded(true);
    });
    return () => {
      current = false;
    };
  }, [bridge, projectId]);

  const choose = useCallback(async () => {
    if (!bridge) return null;
    const choice = await bridge.chooseRepo(projectId);
    if (choice.status === "chosen") announceRepo(projectId, { folderName: choice.folderName });
    return choice;
  }, [bridge, projectId]);

  const forget = useCallback(async () => {
    if (!bridge) return;
    await bridge.forgetRepo(projectId);
    announceRepo(projectId, null);
  }, [bridge, projectId]);

  return { bridge, repo, loaded, choose, forget };
}
