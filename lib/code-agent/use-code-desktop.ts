"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { getDesktopBridge, type DesktopCodeBridge } from "@/lib/desktop/bridge";
import { readCodePreferences, serverCodePreferences, subscribeCodePreferences, type CodePreferences } from "./cli-preference";
import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";
import {
  codeCapabilitiesKey, codeCapabilitiesPrefix, rememberCodeCapabilities, rememberedCodeCapabilities, storeCodeCapabilities, subscribeCodeCapabilities,
} from "./capabilities-memory";
import type { CodeCliStatus, CodeRepoChoice, CodeRepoState } from "./desktop";
import type { CodeMachineRequestAnswer, CodeMachineRequestInput } from "./remote";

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
/** Every view follows the CLIs another one found: one installed or signed in while the app is open. */
const statusWatchers = new Set<(statuses: CodeCliStatus[]) => void>();
const lastRepos = new Map<string, CodeRepoState | null>();
const lastCapabilities = rememberedCodeCapabilities();
const pendingCapabilities = new Map<string, Promise<CodeAgentCapabilities | null>>();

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
      const found = await bridge.clis({ refresh, all: true });
      lastStatuses = found;
      setStatuses(found);
      for (const watcher of statusWatchers) watcher(found);
    } finally {
      setChecking(false);
    }
  }, [bridge]);

  useEffect(() => {
    statusWatchers.add(setStatuses);
    return () => void statusWatchers.delete(setStatuses);
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  return { bridge, statuses, checking, refresh: () => load(true) };
}

function chosenRepo({ folderName, path, git }: CodeRepoState): CodeRepoState {
  return { folderName, path, git };
}

/** Every view of a project's folder follows a choice made in another one. */
const repoWatchers = new Set<(projectId: string, repo: CodeRepoState | null) => void>();

function announceRepo(projectId: string, repo: CodeRepoState | null): void {
  lastRepos.set(projectId, repo);
  for (const watcher of repoWatchers) watcher(projectId, repo);
}

/** Calls `watcher` each time a project's folder is linked or forgotten here; returns what stops it. */
export function watchCodeRepos(watcher: () => void): () => void {
  const own = () => watcher();
  repoWatchers.add(own);
  return () => void repoWatchers.delete(own);
}

/** A project's folder on this computer; without a project (`projectId` null), there is none to read. */
export function useCodeRepo(projectId: string | null): {
  bridge: DesktopCodeBridge | null;
  repo: CodeRepoState | null;
  loaded: boolean;
  choose: () => Promise<CodeRepoChoice | null>;
  /** Links a folder opened in minddy's folder browser; null in shells without it. */
  link: ((path: string) => Promise<CodeRepoChoice>) | null;
  forget: () => Promise<void>;
} {
  const bridge = useCodeBridge();
  // Kept with its project: another project's folder never shows for this one.
  const [read, setRead] = useState<{ projectId: string; repo: CodeRepoState | null } | null>(
    projectId !== null && lastRepos.has(projectId) ? { projectId, repo: lastRepos.get(projectId) ?? null } : null,
  );
  const own = read?.projectId === projectId ? read : null;
  const loaded = projectId === null || own !== null;
  const repo = own?.repo ?? null;

  useEffect(() => {
    if (projectId === null) return;
    const watcher = (changed: string, next: CodeRepoState | null) => {
      if (changed === projectId) setRead({ projectId, repo: next });
    };
    repoWatchers.add(watcher);
    return () => void repoWatchers.delete(watcher);
  }, [projectId]);

  useEffect(() => {
    if (!bridge || projectId === null) return;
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
    if (!bridge || projectId === null) return null;
    const choice = await bridge.chooseRepo(projectId);
    if (choice.status === "chosen") announceRepo(projectId, chosenRepo(choice));
    return choice;
  }, [bridge, projectId]);

  const linkPath = useCallback(async (path: string) => {
    const choice = await bridge!.linkRepo!(projectId!, path);
    if (choice.status === "chosen") announceRepo(projectId!, chosenRepo(choice));
    return choice;
  }, [bridge, projectId]);
  const link = bridge?.linkRepo && projectId !== null ? linkPath : null;

  const forget = useCallback(async () => {
    if (!bridge || projectId === null) return;
    await bridge.forgetRepo(projectId);
    announceRepo(projectId, null);
  }, [bridge, projectId]);

  return { bridge, repo, loaded, choose, link, forget };
}

/** This computer's CLI and model picks, kept in step across every composer and window. */
export function useCodePreferences(): CodePreferences {
  return useSyncExternalStore(subscribeCodePreferences, readCodePreferences, serverCodePreferences);
}

const capabilitiesKey = codeCapabilitiesKey;

/** Asks the CLI once at a time per key; every view reading it hears the answer. */
function loadCapabilities(bridge: DesktopCodeBridge, cli: CodeAgentCli, projectId: string | null, accountId: string | null): void {
  const key = capabilitiesKey(cli, projectId, accountId);
  if (pendingCapabilities.has(key)) return;
  const asked = bridge.capabilities(cli, projectId, accountId).catch(() => null);
  pendingCapabilities.set(key, asked);
  void asked.then((declared) => {
    pendingCapabilities.delete(key);
    // A failed read keeps what an earlier one found.
    if (!declared && lastCapabilities.get(key)) return;
    storeCodeCapabilities(key, declared);
  });
}

const subscribeCapabilities = subscribeCodeCapabilities;

/**
 * The models and options a CLI declares on this computer, for a project's
 * folder or (`projectId` null) wherever: the last answer at once, read
 * again in the background each time a view asks. Null until the first one.
 * An account's plan may change the models: `accountId` names one of those added
 * to the CLI, null its own.
 */
export function useCodeCapabilities(cli: CodeAgentCli | null, projectId: string | null,
  accountId: string | null = null): CodeAgentCapabilities | null {
  const bridge = useCodeBridge();
  const key = cli ? capabilitiesKey(cli, projectId, accountId) : null;
  const read = useCallback(() => {
    if (!key || !cli) return null;
    const own = lastCapabilities.get(key);
    if (own) return own;
    // Another folder's answer stands in until this one's arrives, the same account's first. Each added agent is another program.
    for (const prefix of [codeCapabilitiesPrefix(cli, accountId), ...(cli === "acp" ? [] : [`${cli}\u0000`])]) {
      for (const [other, declared] of lastCapabilities) {
        if (declared && other.startsWith(prefix)) return declared;
      }
    }
    return null;
  }, [key, cli, accountId]);
  const capabilities = useSyncExternalStore(subscribeCapabilities, read, noBridge);
  useEffect(() => {
    if (bridge && cli) loadCapabilities(bridge, cli, projectId, accountId);
  }, [bridge, cli, projectId, accountId]);
  return capabilities;
}

export { rememberCodeCapabilities };

/** This installation's machine id, once the desktop said it; null on the web. */
let lastDeviceId: string | null = null;

export function useCodeDeviceId(): string | null {
  const bridge = useCodeBridge();
  const [deviceId, setDeviceId] = useState<string | null>(lastDeviceId);
  useEffect(() => {
    if (!bridge) return;
    let current = true;
    void bridge.deviceId().then((id) => {
      lastDeviceId = id;
      if (current) setDeviceId(id);
    }, () => {});
    return () => {
      current = false;
    };
  }, [bridge]);
  return bridge ? deviceId : null;
}

/**
 * Links `path` on this computer to a project created after the folder was
 * chosen (the project creation wizard).
 */
export async function linkCodeRepoHere(bridge: DesktopCodeBridge, projectId: string,
  path: string): Promise<CodeRepoChoice> {
  if (!bridge.linkRepo) return { status: "cancelled" };
  const choice = await bridge.linkRepo(projectId, path);
  if (choice.status === "chosen") announceRepo(projectId, chosenRepo(choice));
  return choice;
}

/**
 * Answers a request an agent running on this computer made through minddy's
 * MCP server (MIN-1292): the folder it links to a project. The folders of
 * this computer are never listed to another device.
 */
export async function answerCodeRequestHere(bridge: DesktopCodeBridge,
  request: CodeMachineRequestInput): Promise<CodeMachineRequestAnswer> {
  if (request.kind !== "link_repo" || !bridge.linkRepo) return { status: "failed", reason: "unsupported" };
  const choice = await linkCodeRepoHere(bridge, request.projectId, request.path).catch(() => null);
  if (choice?.status === "chosen") return { status: "done", folderName: choice.folderName };
  // Nothing linked with a path given: there is no such folder.
  return { status: "failed", reason: choice === null ? "failed" : choice.status === "not_git" ? "not_git" : "not_found" };
}

/** This computer's desktop app lists folders for minddy's folder browser (MIN-1212). */
export function canBrowseFoldersHere(bridge: DesktopCodeBridge | null): boolean {
  return typeof bridge?.listFolders === "function" && typeof bridge.linkRepo === "function";
}
