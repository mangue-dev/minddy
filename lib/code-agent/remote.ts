import type { CodeReadyAccounts } from "./accounts";
import type { CodeAgentCapabilities, CodeAgentCli } from "./capabilities";
import { CODE_FOLDER_PATH_MAX, type CodeStartFailure } from "./desktop";
import type { CodeCommandInput } from "./remote-schemas";
import { compareVersions } from "./runner-version";
import type { CodeSessionOwner } from "./sessions";

/**
 * Driving a code agent conversation from another device of its owner
 * (MIN-1200). Client-safe and free of zod: the app shell loads it on every
 * page. The routes validate with ./remote-schemas, whose types it re-exports.
 *
 * The CLI runs on the machine that holds the session: a computer with the
 * desktop app open, or a runner (MIN-1212), the same engine running as a
 * service on a Mac mini, a VPS or an old computer. That machine tells the
 * server it is online (a heartbeat) and what its CLIs declare; another device
 * of the same account sends it commands through the server, which the
 * machine claims, runs and reports. A conversation can also start on another
 * machine than the device it was asked from (the `start` command).
 */

/** How often the desktop app says it is online. */
export const CODE_DEVICE_HEARTBEAT_MS = 60_000;
/** A machine silent for longer than this missed a heartbeat: it slept, or lost its connection. */
export const CODE_DEVICE_SILENCE_MS = 75_000;
/** A device silent for longer is offline: two heartbeats and a half. */
export const CODE_DEVICE_FRESH_MS = 150_000;
/** A command no computer took in this time expires: the sender is told, never surprised hours later. */
export const CODE_COMMAND_TTL_MS = 60_000;
/** How often a runner that clones a repository for a command says it still does (MIN-1344). */
export const CODE_CLONE_REPORT_MS = 30_000;

/** A desktop installation, or a runner without a window (MIN-1212). */
export const CODE_MACHINE_KINDS = ["desktop", "runner"] as const;
export type CodeMachineKind = (typeof CODE_MACHINE_KINDS)[number];

export const CODE_MACHINE_PLATFORMS = ["darwin", "linux", "win32"] as const;
export type CodeMachinePlatform = (typeof CODE_MACHINE_PLATFORMS)[number];

/** The icons a person can give a machine. */
export const CODE_MACHINE_ICONS = ["laptop", "desktop", "mac_mini", "server", "tower", "raspberry"] as const;
export type CodeMachineIcon = (typeof CODE_MACHINE_ICONS)[number];

export function isCodeMachineIcon(value: unknown): value is CodeMachineIcon {
  return typeof value === "string" && (CODE_MACHINE_ICONS as readonly string[]).includes(value);
}

/** Characters of a machine's name. */
export const CODE_MACHINE_NAME_MAX = 60;

/**
 * A machine of the caller's account, online or not: every machine that ever
 * reported itself stays listed until its owner removes it.
 */
export interface CodeDevice {
  id: string;
  kind: CodeMachineKind;
  platform: CodeMachinePlatform | null;
  /** What its owner called it; null shows a name from its kind and platform. */
  name: string | null;
  /** Null shows the icon of its kind and platform. */
  icon: CodeMachineIcon | null;
  /** The version of the desktop app or of the runner it runs, as it last said. */
  version: string | null;
  /** The CLIs installed and not signed out. */
  clis: CodeAgentCli[];
  /**
   * The accounts ready for each CLI that has several (MIN-1280); a CLI left
   * out has its own alone. Absent from a machine that takes one account per
   * CLI, and from someone else's: a teammate never sees them.
   */
  accounts?: CodeReadyAccounts;
  /** What each of them declares, for a model picker on a device that does not have them. */
  capabilities: Partial<Record<CodeAgentCli, CodeAgentCapabilities>>;
  /** The projects whose folder is linked on the machine. */
  repoProjects: string[];
  /** The name of each of those projects' folders, as the machine last reported it. */
  repoFolders: Record<string, string>;
  /** The full path of each of those folders, from a machine recent enough to report it (MIN-1234). */
  repoPaths: Record<string, string>;
  /** The machine clones a project's repository itself when it has none. */
  clones: boolean;
  seenAt: string;
  /** When it said it left (the desktop app closed); null while it reports itself. */
  offlineAt: string | null;
  /**
   * Who owns it when someone else shared it with the caller's projects
   * (MIN-1215); null for the caller's own machines. A shared machine carries
   * no name nor folder name: those stay its owner's. It carries the folder
   * paths of the projects it is shared with (MIN-1234).
   */
  owner: CodeSessionOwner | null;
  /**
   * The caller's own machine: the projects it is shared with. A shared one:
   * the caller's projects it serves, the only ones it runs conversations in.
   */
  sharedProjectIds: string[];
}

/**
 * The oldest runner that can be shared (MIN-1215): from it on, a teammate's
 * conversation starts without minddy's tools, which would otherwise act with
 * the owner's access.
 */
export const CODE_SHARING_RUNNER_VERSION = "0.50.1";

/** Whether its owner can share the machine with projects: a runner, recent enough. */
export function canShareCodeMachine(device: Pick<CodeDevice, "kind" | "version">): boolean {
  return device.kind === "runner" && device.version !== null
    && compareVersions(device.version, CODE_SHARING_RUNNER_VERSION) >= 0;
}

/**
 * The oldest machine, desktop app or runner, that gives a conversation a
 * folder of its own (MIN-1308). An older one would work in the project's
 * folder, or refuse a conversation without a project.
 */
export const CODE_WITHOUT_FOLDER_VERSION = "0.60.2";

export function canRunCodeWithoutFolder(device: Pick<CodeDevice, "version">): boolean {
  return device.version !== null && compareVersions(device.version, CODE_WITHOUT_FOLDER_VERSION) >= 0;
}

/**
 * The oldest machine that starts a side chat from its main conversation
 * (MIN-1279). An older one would start an agent that knows nothing of it.
 */
export const CODE_SIDE_CHAT_VERSION = "0.60.2";

export function canRunCodeSideChat(device: Pick<CodeDevice, "version">): boolean {
  return device.version !== null && compareVersions(device.version, CODE_SIDE_CHAT_VERSION) >= 0;
}

/**
 * The oldest machine that runs a routine's agent (MIN-1362): from it on, what
 * the agent asks is answered on the spot. An older one would leave the run
 * waiting for someone.
 */
export const CODE_ROUTINE_VERSION = "0.60.3";

export function canRunCodeRoutine(device: Pick<CodeDevice, "version">): boolean {
  return device.version !== null && compareVersions(device.version, CODE_ROUTINE_VERSION) >= 0;
}

/**
 * The oldest runner that reads its CLIs' plans when asked (MIN-1431). The
 * desktop app needs no version: its page, always current, does it.
 */
export const CODE_USAGE_VERSION = "0.60.3";

export function canReadCodeUsage(device: Pick<CodeDevice, "kind" | "version">): boolean {
  return device.kind === "desktop"
    || (device.version !== null && compareVersions(device.version, CODE_USAGE_VERSION) >= 0);
}

/** Someone else's machine, shared with some of the caller's projects. */
export function isSharedCodeMachine(device: Pick<CodeDevice, "owner">): boolean {
  return device.owner !== null;
}

/** The caller may start conversations of this project on the machine: their own, or shared with it. */
export function isCodeMachineUsableIn(device: Pick<CodeDevice, "owner" | "sharedProjectIds">,
  projectId: string | null | undefined): boolean {
  if (device.owner === null) return true;
  return typeof projectId === "string" && device.sharedProjectIds.includes(projectId);
}

export function isCodeDeviceOnline(device: Pick<CodeDevice, "seenAt"> & { offlineAt?: string | null },
  now = Date.now()): boolean {
  if (device.offlineAt) return false;
  const seen = Date.parse(device.seenAt);
  return Number.isFinite(seen) && now - seen < CODE_DEVICE_FRESH_MS;
}

/** The icon a machine shows when its owner chose none. */
export function defaultCodeMachineIcon(device: Pick<CodeDevice, "kind" | "platform">): CodeMachineIcon {
  if (device.kind === "runner") return device.platform === "darwin" ? "mac_mini" : "server";
  return "laptop";
}

/** The longest folder name a machine reports for a project's repository. */
export const CODE_REPO_FOLDER_NAME_MAX = 255;

/** Characters of all the folder paths a heartbeat carries, so that they fit in their sealed column. */
export const CODE_REPO_PATHS_MAX_CHARS = 40_000;

/**
 * Whether the machine can work on a project: its repository is there, or it
 * clones it, and a shared machine (MIN-1215) serves that project.
 */
export function canRunCodeProject(device: Pick<CodeDevice, "repoProjects" | "clones"> & Partial<Pick<CodeDevice, "owner" | "sharedProjectIds">>,
  projectId: string | null): boolean {
  if (device.owner && !isCodeMachineUsableIn({ owner: device.owner, sharedProjectIds: device.sharedProjectIds ?? [] }, projectId)) {
    return false;
  }
  if (!projectId) return true;
  return device.clones || device.repoProjects.includes(projectId);
}

/**
 * A machine that can run a code agent: a machine of the account online now
 * (a desktop app open, or a runner), with at least one CLI ready. What decides whether the
 * code views show, and whether a conversation of that computer can be driven
 * from elsewhere.
 */
export function isCodeMachineAvailable(device: Pick<CodeDevice, "seenAt" | "clis"> & { offlineAt?: string | null },
  now = Date.now()): boolean {
  return device.clis.length > 0 && isCodeDeviceOnline(device, now);
}

export type { CodeCommandInput, CodeCommandResult, CodeHeartbeat } from "./remote-schemas";

/**
 * A command as the machine that runs the session receives it. An `update`
 * belongs to no session: its `sessionId` is null.
 */
export type CodeCommand = CodeCommandInput & { id: string; sessionId: string; createdAt: string };
export type CodeMachineCommand = CodeCommand | { kind: "update"; id: string; sessionId: null; createdAt: string };

export const CODE_COMMAND_STATUSES = ["pending", "taken", "done", "failed"] as const;
export type CodeCommandStatus = (typeof CODE_COMMAND_STATUSES)[number];

/**
 * Why a command failed, as its sender shows it: the computer went offline or
 * never took it, the CLI could not start (the start failures), or the CLI was
 * no longer there to take an answer.
 */
export type CodeCommandFailure = "device_offline" | "not_running" | "clone_failed" | "busy" | "not_shared" | CodeStartFailure;

const FAILURES: readonly CodeCommandFailure[] = [
  "device_offline", "not_running", "no_repo", "cli_missing", "unsupported", "invalid_model", "failed",
  "worktree_failed", "fork", "clone_failed", "busy", "not_shared", "account_missing",
];

export function isCodeCommandFailure(value: unknown): value is CodeCommandFailure {
  return typeof value === "string" && (FAILURES as readonly string[]).includes(value);
}

/** Where a command stands, for its sender. A pending command past its time reads as failed. */
export interface CodeCommandState {
  id: string;
  status: CodeCommandStatus;
  reason: CodeCommandFailure | null;
  /** The machine took it and clones the project's repository first (MIN-1344), which can take minutes. */
  cloning?: boolean;
}

/**
 * A folder of a runner, as its owner browses it from another device to link
 * a project's repository there (MIN-1212). Paths are the machine's own,
 * absolute; only folders are listed, never files.
 */
export interface CodeFolderListing {
  path: string;
  /** The folder above, or null at the top of a drive or of the file system. */
  parent: string | null;
  /** The folder is in a git repository: linking it links the repository's top. Any other folder is linked as it is. */
  repo: boolean;
  folders: Array<{ name: string; path: string; repo: boolean }>;
  /** More folders than a listing holds: the first ones, by name. */
  truncated: boolean;
  /** Where to start: the home folder, and each drive on Windows. */
  places: Array<{ kind: "home" | "drive"; label: string; path: string }>;
}

/** Folders a listing holds at most. */
export const CODE_FOLDER_LISTING_MAX = 1_000;

/** What the owner asks a runner, through `/api/code-devices/[id]/requests`. */
export type CodeMachineRequestInput =
  | { kind: "browse"; path: string | null }
  | { kind: "link_repo"; projectId: string; path: string };

/**
 * A request as the machine receives it. `usage` comes from the server alone,
 * for a device that shows the plans (MIN-1431): the machine sends its reading
 * to `/api/code-devices/[id]/usage` rather than an answer.
 */
export type CodeMachineRequest = (CodeMachineRequestInput | { kind: "usage" }) & { id: string; createdAt: string };

/**
 * Why a request failed: the machine is offline or never took it, runs a
 * version that does not answer it, the folder is gone or unreadable, or is
 * not in a git repository, which a runner that predates MIN-1291 refuses.
 */
export const CODE_MACHINE_REQUEST_FAILURES = ["device_offline", "unsupported", "not_found", "not_git", "failed"] as const;
export type CodeMachineRequestFailure = (typeof CODE_MACHINE_REQUEST_FAILURES)[number];

/** The runner's answer: a listing, or the name of the folder it linked. */
export type CodeMachineRequestAnswer =
  | { status: "done"; listing: CodeFolderListing }
  | { status: "done"; folderName: string }
  | { status: "failed"; reason: CodeMachineRequestFailure };

/** Where a request stands, for its sender; read once finished, it is gone. */
export type CodeMachineRequestState =
  | { id: string; status: "pending" | "taken" }
  | ({ id: string } & CodeMachineRequestAnswer);

/**
 * The name (MIN-1212) and the full path (MIN-1234) of each linked project's
 * repository folder, for a heartbeat: asked of the machine's own bridge. A
 * path that no longer fits is left out rather than cut.
 */
export async function readCodeRepoFolders(
  repo: (projectId: string) => Promise<{ folderName: string; path?: string } | null>,
  projectIds: readonly string[],
): Promise<{ repoFolders: Record<string, string>; repoPaths: Record<string, string> }> {
  const repoFolders: Record<string, string> = {};
  const repoPaths: Record<string, string> = {};
  let left = CODE_REPO_PATHS_MAX_CHARS;
  for (const projectId of projectIds) {
    const state = await repo(projectId).catch(() => null);
    if (!state?.folderName) continue;
    repoFolders[projectId] = state.folderName.slice(0, CODE_REPO_FOLDER_NAME_MAX);
    if (!state.path || state.path.length > Math.min(left, CODE_FOLDER_PATH_MAX)) continue;
    repoPaths[projectId] = state.path;
    left -= state.path.length;
  }
  return { repoFolders, repoPaths };
}
