"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { desktopBridgePlatform, getDesktopBridge } from "@/lib/desktop/bridge";
import {
  CODE_MACHINE_PLATFORMS, canRunCodeProject, canRunCodeWithoutFolder, isCodeMachineAvailable, type CodeDevice,
  type CodeMachinePlatform,
} from "./remote";
import { useCodeBridge, useCodeDeviceId } from "./use-code-desktop";
import { useCodeMachines } from "./use-code-machines";

/** The machine last chosen for each project, on this device (MIN-1212). */
const STORAGE_KEY = "minddy:code-machine";
/** Where the choice for conversations without a project is kept (MIN-1308). */
const NO_PROJECT = "none";

type Choices = Record<string, string>;

const listeners = new Set<() => void>();
let cache: { raw: string | null; choices: Choices } = { raw: null, choices: {} };

function readChoices(): Choices {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage refused (private mode): nothing remembered.
  }
  if (raw === cache.raw) return cache.choices;
  let choices: Choices = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      choices = Object.fromEntries(Object.entries(parsed).filter(([, value]) => typeof value === "string")) as Choices;
    }
  } catch {
    // A damaged value is forgotten.
  }
  cache = { raw, choices };
  return choices;
}

/** Remembers the machine for a project's next conversation, as the picker does (Build, MIN-1212). */
export function chooseCodeMachine(projectId: string, deviceId: string): void {
  writeChoice(projectId, deviceId);
}

function writeChoice(projectId: string, deviceId: string): void {
  const next = { ...readChoices(), [projectId]: deviceId };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Kept for this page only.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const NO_CHOICES: Choices = {};

/** This installation as the list shows it until its own report comes back. */
function thisComputer(id: string): CodeDevice {
  const desktop = getDesktopBridge();
  const platform = desktop ? desktopBridgePlatform(desktop, navigator.platform) : null;
  return {
    id, kind: "desktop", name: null, icon: null, version: null, clis: [], capabilities: {},
    platform: platform && (CODE_MACHINE_PLATFORMS as readonly string[]).includes(platform)
      ? platform as CodeMachinePlatform : null,
    repoProjects: [], repoFolders: {}, repoPaths: {}, clones: false, seenAt: new Date().toISOString(), offlineAt: null,
    owner: null, sharedProjectIds: [],
  };
}

export interface CodeMachineChoice {
  /** Every machine of the account, online first; this computer's installation among them once it reported. */
  machines: CodeDevice[];
  /** The machine a new conversation starts on; null while none can. */
  chosenId: string | null;
  /** That machine, as it last reported. */
  device: CodeDevice | null;
  /** It is this computer: the conversation starts through the desktop app. */
  local: boolean;
  /** This computer's installation id, when this is the desktop app. */
  localId: string | null;
  loaded: boolean;
  choose(deviceId: string): void;
}

/**
 * The machine a new code conversation starts on (MIN-1212), on any device:
 * the one last chosen for the project while it is online, else this computer
 * when this is the desktop app, else the first online machine with a CLI,
 * preferring one that has the project's repository or clones it. A runner a
 * teammate shared (MIN-1215) is offered in the projects it serves only, so
 * never for a conversation without a project (`projectId` null, MIN-1308).
 */
export function useCodeMachineChoice(projectId: string | null): CodeMachineChoice {
  const bridge = useCodeBridge();
  const localId = useCodeDeviceId();
  const { all, devices, loaded } = useCodeMachines({ precise: true, projectId });
  const choices = useSyncExternalStore(subscribe, readChoices, () => NO_CHOICES);
  const key = projectId ?? NO_PROJECT;
  const stored = choices[key] ?? null;

  const chosenId = useMemo(() => {
    const now = Date.now();
    const usable = (id: string | null) => id !== null && (id === localId
      || devices.some((device) => device.id === id && isCodeMachineAvailable(device, now)));
    if (usable(stored)) return stored;
    if (bridge && localId) return localId;
    const available = devices.filter((device) => isCodeMachineAvailable(device, now));
    const fits = (device: CodeDevice) => (projectId === null
      ? canRunCodeWithoutFolder(device) : canRunCodeProject(device, projectId));
    return (available.find(fits) ?? available[0])?.id ?? null;
  }, [stored, localId, bridge, devices, projectId]);

  const choose = useCallback((deviceId: string) => writeChoice(key, deviceId), [key]);
  // This computer is listed from the start, before its first report reaches the server.
  const machines = useMemo(() => (localId && !all.some((candidate) => candidate.id === localId)
    ? [thisComputer(localId), ...all] : all), [all, localId]);
  const device = chosenId ? machines.find((candidate) => candidate.id === chosenId) ?? null : null;
  return {
    machines,
    chosenId,
    device,
    local: bridge !== null && chosenId !== null && chosenId === localId,
    localId,
    loaded: loaded && (!bridge || localId !== null),
    choose,
  };
}

export interface CodeAgentMachines {
  /** A machine can start a conversation now: this computer's app, or one online with a CLI. */
  available: boolean;
  /** Those machines, this computer first. */
  machines: CodeDevice[];
  localId: string | null;
  /** The one last chosen for the project, else the first of them. */
  chosenId: string | null;
}

/**
 * The machines a conversation can start on now (MIN-1212), for the entry
 * points that offer the agent (Build): this computer when it is the desktop
 * app, then every machine online with a CLI ready; with `projectId`, a runner
 * a teammate shared only when it serves that project (MIN-1215). Read
 * loosely: the composer checks again when it opens.
 */
export function useCodeAgentMachines({ enabled = true, projectId }: {
  enabled?: boolean;
  projectId?: string | null;
} = {}): CodeAgentMachines {
  const bridge = useCodeBridge();
  const localId = useCodeDeviceId();
  const { devices, available } = useCodeMachines({ enabled, projectId });
  const stored = useSyncExternalStore(subscribe, readChoices, () => NO_CHOICES)[projectId ?? NO_PROJECT] ?? null;
  return useMemo(() => {
    const now = Date.now();
    const remote = devices.filter((device) => device.id !== localId && isCodeMachineAvailable(device, now));
    const local = bridge && localId ? devices.find((device) => device.id === localId) ?? thisComputer(localId) : null;
    const machines = local ? [local, ...remote] : remote;
    const chosen = machines.find((device) => device.id === stored) ?? machines[0];
    return { available: bridge !== null || available, machines, localId, chosenId: chosen?.id ?? null };
  }, [bridge, localId, devices, available, stored]);
}
