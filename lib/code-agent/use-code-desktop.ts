"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { getDesktopBridge, type DesktopCodeBridge } from "@/lib/desktop/bridge";
import { readCodePreferences, serverCodePreferences, subscribeCodePreferences, type CodePreferences } from "./cli-preference";
import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";
import type { CodeCliStatus, CodeRepoChoice, CodeRepoState } from "./desktop";

/**
 * The code agent's half of the desktop bridge (MIN-1132), and the device
 * state it exposes: the CLIs on this computer and each project's repository
 * folder. Null on the web and in shells that predate the code agent; read
 * after mount, so the server render and the first client render agree.
 */
let readFrom: { root: unknown; code: DesktopCodeBridge | null } | null = null;
/** One object per shell bridge, as `useSyncExternalStore` needs. */
function readBridge(): DesktopCodeBridge | null {
  const root = getDesktopBridge();
  if (readFrom?.root !== root) readFrom = { root, code: root?.code ?? null };
  return readFrom.code;
}
const noBridge = () => null;
const bridgeNeverChanges = () => () => {};

export function useCodeBridge(): DesktopCodeBridge | null {
  // The server render and hydration see none; a view mounted later has it at once.
  return useSyncExternalStore(bridgeNeverChanges, readBridge, noBridge);
}

/**
 * What the desktop last answered, kept for the page's life: a view opened
 * again shows it at once and reads it again behind.
 */
let lastStatuses: CodeCliStatus[] | null = null;
const lastRepos = new Map<string, CodeRepoState | null>();
const lastCapabilities = new Map<string, CodeAgentCapabilities | null>();
const pendingCapabilities = new Map<string, Promise<CodeAgentCapabilities | null>>();
const capabilityWatchers = new Set<() => void>();

export function useCodeClis(): {
  bridge: DesktopCodeBridge | null;
  statuses: CodeCliStatus[] | null;
  checking: boolean;
  refresh: () => Promise<void>;
} {
  const bridge = useCodeBridge();
  const [statuses, setStatuses] = useState<CodeCliStatus[] | null>(lastStatuses);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async (refresh: boolean) => {
    if (!bridge) return;
    setChecking(true);
    try {
      lastStatuses = await bridge.clis({ refresh });
      setStatuses(lastStatuses);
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
  lastRepos.set(projectId, repo);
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
  // Kept with its project: another project's folder never shows for this one.
  const [read, setRead] = useState<{ projectId: string; repo: CodeRepoState | null } | null>(
    lastRepos.has(projectId) ? { projectId, repo: lastRepos.get(projectId) ?? null } : null,
  );
  const loaded = read?.projectId === projectId;
  const repo = loaded ? read.repo : null;

  useEffect(() => {
    const watcher = (changed: string, next: CodeRepoState | null) => {
      if (changed === projectId) setRead({ projectId, repo: next });
    };
    repoWatchers.add(watcher);
    return () => void repoWatchers.delete(watcher);
  }, [projectId]);

  useEffect(() => {
    if (!bridge) return;
    let current = true;
    if (lastRepos.has(projectId)) setRead({ projectId, repo: lastRepos.get(projectId) ?? null });
    void bridge.repo(projectId).then((state) => {
      lastRepos.set(projectId, state);
      if (current) setRead({ projectId, repo: state });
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

/** This computer's CLI and model picks, kept in step across every composer and window. */
export function useCodePreferences(): CodePreferences {
  return useSyncExternalStore(subscribeCodePreferences, readCodePreferences, serverCodePreferences);
}

function capabilitiesKey(cli: CodeAgentCli, projectId: string | null): string {
  return `${cli}\u0000${projectId ?? ""}`;
}

/** Asks the CLI once at a time per key; every view reading it hears the answer. */
function loadCapabilities(bridge: DesktopCodeBridge, cli: CodeAgentCli, projectId: string | null): void {
  const key = capabilitiesKey(cli, projectId);
  if (pendingCapabilities.has(key)) return;
  const asked = bridge.capabilities(cli, projectId).catch(() => null);
  pendingCapabilities.set(key, asked);
  void asked.then((declared) => {
    pendingCapabilities.delete(key);
    // A failed read keeps what an earlier one found.
    if (!declared && lastCapabilities.get(key)) return;
    lastCapabilities.set(key, declared);
    for (const watcher of capabilityWatchers) watcher();
  });
}

function subscribeCapabilities(watcher: () => void): () => void {
  capabilityWatchers.add(watcher);
  return () => void capabilityWatchers.delete(watcher);
}

/**
 * The models and options a CLI declares on this computer, for a project's
 * folder or (`projectId` null) wherever: the last answer at once, read
 * again in the background each time a view asks. Null until the first one.
 */
export function useCodeCapabilities(cli: CodeAgentCli | null, projectId: string | null): CodeAgentCapabilities | null {
  const bridge = useCodeBridge();
  const key = cli ? capabilitiesKey(cli, projectId) : null;
  const read = useCallback(() => {
    if (!key) return null;
    const own = lastCapabilities.get(key);
    if (own) return own;
    // Another folder's answer stands in until this one's arrives.
    for (const [other, declared] of lastCapabilities) {
      if (declared && other.startsWith(`${cli}\u0000`)) return declared;
    }
    return null;
  }, [key, cli]);
  const capabilities = useSyncExternalStore(subscribeCapabilities, read, noBridge);
  useEffect(() => {
    if (bridge && cli) loadCapabilities(bridge, cli, projectId);
  }, [bridge, cli, projectId]);
  return capabilities;
}

/** Records capabilities a start returned, so the views reading them follow. */
export function rememberCodeCapabilities(cli: CodeAgentCli, projectId: string | null,
  capabilities: CodeAgentCapabilities): void {
  lastCapabilities.set(capabilitiesKey(cli, projectId), capabilities);
  for (const watcher of capabilityWatchers) watcher();
}
