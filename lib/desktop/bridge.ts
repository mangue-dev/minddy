/**
 * The bridge between the page and the desktop app (MIN-291): the whole
 * surface the preload exposes on `window.minddy`.
 *
 * The page is remote code, and a deployed page may run in any installed
 * shell: a member some installed shells lack is optional, and the page checks
 * it exists before calling it. No member returns a Node object, takes
 * a file path or runs anything; each one is a message the main process may
 * refuse. Its channels, sender policies and argument parsing are declared in
 * `ipc-contract.ts`; `desktop/src/preload.ts` implements this type.
 */

import type { DesktopAuthLink } from "@/lib/desktop/auth-link";
import type { DesktopLocalNotificationPayload } from "@/lib/desktop/local-notification";
import type { LinuxBackgroundNotificationState } from "@/lib/desktop/linux-background";
import type { DesktopNotificationCapabilities } from "@/lib/desktop/notification-capabilities";
import type { UpdateAnswer, UpdateDismissal } from "@/lib/desktop/update-choice";
import type { DesktopUpdateStatus } from "@/lib/desktop/update-status";
import type { DesktopWindowMaterialState } from "@/lib/desktop/window-material";
import type {
  InstallMessage,
  LocalInstallProgress,
  LocalPrerequisiteId,
  LocalPrerequisiteResult,
} from "@/lib/desktop/local-installer";
import type { LocalDockerFix } from "@/lib/desktop/ipc-contract";
import type { DesktopServerChoiceState, LocalRuntimeStatus } from "@/lib/desktop/server-choice";
import type { LocalAccountSession } from "@/lib/desktop/local-account";
import type {
  CodeAgentCapabilities,
  CodeAgentCli,
  CodeAttachResult,
  CodeCliStatus,
  CodeEventMessage,
  CodeFolderAnswer,
  CodeLoginResult,
  CodeRepoChoice,
  CodeRepoState,
  CodePermissionModeInput,
  CodeAgentAdded,
  CodeAgentAddition,
  CodeSessionDeletion,
  CodeStopCommandInput, CodeTerminalInput, CodeTerminalOutcome,
  CodePermissionModeOutcome,
  CodeRespondInput,
  CodeSendInput,
  CodeStartInput,
  CodeStartResult,
  CodeWorktreeRemoval,
  CodeWorktreeRemoveInput,
  CodeWorktreeSummary,
} from "@/lib/code-agent/desktop";
import type { CodeCliUsage } from "@/lib/code-agent/usage";

/**
 * The code agent (MIN-1132): the CLIs on this computer, the folder
 * linked to each project, and the sessions this app runs. Absent from shells
 * that predate it.
 */
export interface DesktopCodeBridge {
  /** `all` includes the agents that speak the Agent Client Protocol (MIN-1281), which an older page would not know. */
  clis(options?: { refresh?: boolean; all?: boolean }): Promise<CodeCliStatus[]>;
  /** This installation's id: a session is continued only on the device it runs on. */
  deviceId(): Promise<string | null>;
  capabilities(cli: CodeAgentCli, projectId: string | null, accountId?: string | null): Promise<CodeAgentCapabilities | null>;
  /** Absent in shells that predate it. */
  usage?(cli: CodeAgentCli, accountId?: string | null): Promise<CodeCliUsage | null>;
  /** Null when this computer has no such account. */
  login(cli: CodeAgentCli, accountId?: string | null): Promise<CodeLoginResult | null>;
  /**
   * The accounts added to a CLI (MIN-1280): `add` resolves to the id of the new
   * one, not signed in yet. Absent in shells that would run every
   * conversation with the main account.
   */
  accounts?: {
    add(cli: CodeAgentCli, name: string): Promise<string | null>;
    rename(cli: CodeAgentCli, accountId: string, name: string): Promise<boolean>;
    remove(cli: CodeAgentCli, accountId: string): Promise<boolean>;
  };
  /**
   * Adds an agent by the command that starts it (MIN-1281), once the person
   * accepts that command in the shell's own dialog. It is then renamed and
   * removed as an account of `acp`. Absent in shells that predate it, and on a runner.
   */
  addAgent?(input: CodeAgentAddition): Promise<CodeAgentAdded>;
  repo(projectId: string): Promise<CodeRepoState | null>;
  /** The projects with a folder linked here (MIN-1212). Absent in shells that predate it. */
  repoProjects?(): Promise<string[]>;
  chooseRepo(projectId: string): Promise<CodeRepoChoice>;
  /** A folder's subfolders, for minddy's folder browser (MIN-1212). Absent in shells that predate it. */
  listFolders?(path: string | null): Promise<CodeFolderAnswer>;
  /** Links the repository of a folder opened in the folder browser. Absent in shells that predate it. */
  linkRepo?(projectId: string, path: string): Promise<CodeRepoChoice>;
  forgetRepo(projectId: string): Promise<void>;
  /** The shell gives a conversation a folder of its own (MIN-1308). Absent in shells that would ignore the choice. */
  withoutFolder?: true;
  /** The shell starts a side chat from its main conversation (MIN-1279). Absent in shells that would start it knowing nothing. */
  sideChat?: true;
  /** The shell answers what an unattended conversation's CLI asks (MIN-1362). Absent in shells that would leave it waiting. */
  neverAsks?: true;
  start(input: CodeStartInput): Promise<CodeStartResult>;
  send(input: CodeSendInput): Promise<boolean>;
  interrupt(sessionId: string): Promise<boolean>;
  respond(input: CodeRespondInput): Promise<boolean>;
  /** Changes the permission mode of a running CLI (MIN-1317). Absent in shells that predate it. */
  setPermissionMode?(input: CodePermissionModeInput): Promise<CodePermissionModeOutcome>;
  /** Stops one command the agent left in the background (MIN-1334); false when it no longer runs. Absent in shells that predate it. */
  stopCommand?(input: CodeStopCommandInput): Promise<boolean>;
  /** Opens the system's terminal in a conversation's folder (MIN-1278). Absent in shells that predate it, and on a runner. */
  openTerminal?(input: CodeTerminalInput): Promise<CodeTerminalOutcome>;
  /** The shell reads the page of each local server the agent starts (MIN-1375). Absent in shells whose events never carry one. */
  serverPages?: true;
  /** The sessions whose CLI runs in this app. */
  live(): Promise<string[]>;
  attach(sessionId: string, afterSeq: number): Promise<CodeAttachResult | null>;
  close(sessionId: string): Promise<void>;
  /** Deletes a deleted conversation's session from its CLI (MIN-1361); false when it may still be there. Absent in shells that predate it. */
  deleteSession?(deletion: CodeSessionDeletion): Promise<boolean>;
  /** The worktrees minddy made on this computer; their size on disk takes `size`, which walks every file. */
  worktrees(options?: { size?: boolean }): Promise<CodeWorktreeSummary[]>;
  /** Removes them, branches kept; one with uncommitted changes stays unless `force`. */
  removeWorktrees(input: CodeWorktreeRemoveInput): Promise<CodeWorktreeRemoval[]>;
  onEvent(handler: (message: CodeEventMessage) => void): () => void;
}

/**
 * The self-hosting page's actions (MIN-781). The main process answers them
 * only from the app's own bundled document, `minddy-app://welcome/`. Like every member,
 * they never take a path: the instance lives in the app's own data folder, and
 * an existing installation is chosen in the native dialog.
 */
export interface DesktopServerChoiceBridge {
  state(): Promise<DesktopServerChoiceState | null>;
  useCloud(): Promise<void>;
  connect(origin: string): Promise<{ error?: InstallMessage }>;
  useExistingInstallation(): Promise<{ error?: InstallMessage }>;
  /** Starts the instance the app installed on this computer and shows it (MIN-1163). */
  useLocal(): Promise<{ error?: InstallMessage }>;
  /** Removes the instance the app installed, once its native dialog is accepted (MIN-1297). */
  uninstall(): Promise<{ error?: InstallMessage }>;
  prerequisites(): Promise<LocalPrerequisiteResult[]>;
  install(): Promise<{ error?: InstallMessage }>;
  cancelInstall(): void;
  onInstallProgress(handler: (progress: LocalInstallProgress) => void): () => void;
  /** Starts the local instance again after a failure (MIN-1147). */
  retryRuntime(): Promise<{ error?: InstallMessage }>;
  /** Answers the `confirm-update` status: the instance starts right after (MIN-1368). */
  answerUpdate(answer: UpdateAnswer): void;
  /** Starts, installs, upgrades or opens Docker to the account, then starts the instance again. */
  fixDocker(action: LocalDockerFix): Promise<{ error?: InstallMessage }>;
  onRuntimeStatus(handler: (status: LocalRuntimeStatus | null) => void): () => void;
  openToolDownload(tool: LocalPrerequisiteId): void;
  /** Shows the local instance's logs, where a failure's command output is (MIN-1162). */
  openLog(): void;
  /** Leave the page for the selected server, cancelling an installation in progress. */
  close(): void;
}

export interface DesktopNativePushRegistration {
  transport: "apns" | "wns";
  endpoint: string;
  installationId: string;
}

export interface DesktopComputerUse {
  /** Time without a key press or a pointer move, in any app. */
  idleMs: number;
  /** The session is locked, or the computer is going to sleep. */
  away: boolean;
}

export interface DesktopBridge {
  /** Actual frame mode; older shells do not negotiate this capability. */
  readonly integratedWindowChrome?: boolean;
  /**
   * Match integrated caption controls and the native material's tint to the
   * page theme; absent in older shells. `followsSystem` leaves the app on the
   * system appearance when the page's own setting is "system".
   */
  setWindowChrome?(theme: "light" | "dark", followsSystem?: boolean): void;
  /** The blurred window material when the window was created (MIN-810); absent in older shells. */
  readonly windowMaterial?: DesktopWindowMaterialState;
  /** Saves the device preference and applies it live; resolves with the new state. */
  setWindowMaterialEnabled?(enabled: boolean): Promise<DesktopWindowMaterialState>;
  /** Follows the preference and the system's transparency settings; replays the current state. */
  onWindowMaterialChange?(handler: (state: DesktopWindowMaterialState) => void): () => void;
  /** The version of the shell (`app.getVersion()`), to display it. */
  readonly version: string;
  /**
   * The host platform, used only for platform-specific desktop chrome.
   * Optional because desktop shells released before 0.10.24 do not expose it.
   */
  readonly platform?: NodeJS.Platform;
  /** Open the app's bundled self-hosting page (`minddy-app://welcome/`). */
  openServerPicker?(): void;
  /** Back to minddy Cloud from another server (MIN-1297). Absent in older shells. */
  useCloud?(): void;
  /** Present in shells that let the web page choose the server (MIN-781). */
  serverChoice?: DesktopServerChoiceBridge;
  /**
   * The session of the account the app manages on the minddy it installed on
   * this computer, so that instance needs no sign-in (MIN-781). Null anywhere
   * else: another server, or an installation the app did not create.
   */
  localSession?(): Promise<LocalAccountSession | null>;
  /**
   * Gives the managed local account a password its owner chose, and keeps
   * signing in with it (MIN-857). False when the app does not manage the
   * account of the page's instance, or the change failed.
   */
  setLocalPassword?(password: string): Promise<boolean>;
  /** Run an explicitly requested shell update check. */
  checkForUpdates?(): Promise<void>;
  /** Explicit notification support. Optional only for older installed shells. */
  readonly notificationCapabilities?: DesktopNotificationCapabilities;
  /**
   * Opens a URL in the system browser, where sign-in happens. The main process
   * refuses anything the navigation guard blocks (`nav-guard.ts`).
   */
  openExternal(url: string): void;
  /**
   * Opens a prompt in the user's coding agent app (MIN-951). The main process
   * accepts only the links `isAgentAppLink` names. Absent in older shells,
   * where the page copies the prompt instead.
   */
  openAgentApp?(link: string): void;
  /** Open minddy's immutable Microsoft Store product page on Windows. */
  openWindowsStoreUpdate?(): void;
  /** Follow package update availability reported by Microsoft Store. */
  onWindowsStoreUpdateStatus?(handler: (available: boolean) => void): () => void;
  /**
   * The end of a sign-in in the browser (`minddy://auth?…`); returns the
   * unsubscriber. A link that arrived before the subscription is replayed: a
   * click on an email link can launch the app long before the page exists.
   */
  onAuthLink(handler: (link: DesktopAuthLink) => void): () => void;
  /** The Dock counter. `0` removes the badge. */
  setBadgeCount(count: number): void;
  /** Ask the main process to show one validated native banner. */
  showLocalNotification?(payload: DesktopLocalNotificationPayload): void;
  /** Close a native banner after its inbox row is read or removed. */
  dismissLocalNotification?(id: string): void;
  /**
   * Removes the inbox pushes macOS keeps in Notification Center (MIN-1424).
   * No effect elsewhere. Absent in older shells.
   */
  clearInboxNotifications?(): void;
  /** Read the Linux resident-session and XDG autostart state. */
  getLinuxBackgroundNotifications?(): Promise<LinuxBackgroundNotificationState | null>;
  /** Persist Linux background consent and synchronize its XDG autostart entry. */
  setLinuxBackgroundNotifications?(
    enabled: boolean
  ): Promise<LinuxBackgroundNotificationState | null>;
  /** Follow Linux notification-server failures and recoveries observed by Electron. */
  onLinuxBackgroundNotificationsChanged?(
    handler: (state: LinuxBackgroundNotificationState) => void
  ): () => void;
  /**
   * When the person last used this computer, in any app (MIN-1341). Optional
   * for shells released before it existed, whose open app counts as used.
   */
  computerUse?(): Promise<DesktopComputerUse>;
  /** The computer was locked, unlocked, put to sleep or woken; returns the unsubscriber. */
  onComputerUseChange?(handler: () => void): () => void;
  /** Wake the renderer's realtime connection after the desktop resumes. */
  onNotificationTransportWake?(handler: () => void): () => void;
  /**
   * Registers the packaged app with its native background transport. Optional
   * so that the deployed site remains compatible with the old shells.
   */
  registerForPushNotifications?(
    options?: { activate?: boolean }
  ): Promise<DesktopNativePushRegistration | null>;
  /** Remove this installation's native registration. */
  unregisterForPushNotifications?(): Promise<void>;
  /** Directly opens minddy's Notifications sheet in System Settings. */
  openNotificationSettings?(): void;
  /**
   * Whether the macOS window buttons sit in the page's title area; returns the
   * unsubscriber and replays the current state. Full screen takes them away
   * without the page asking, so the layout follows this, not a guess.
   */
  onWindowButtons(handler: (visible: boolean) => void): () => void;
  /**
   * Brings the window to the front. A click on a notification the page
   * showed reaches the page, which cannot raise its own window.
   */
  focus(): void;
  /**
   * The shell update's progress (MIN-353, `update-status.ts`); returns the
   * unsubscriber and replays the current state, since a page reloaded after
   * the download would otherwise never learn a version is waiting.
   */
  onUpdateStatus(handler: (status: DesktopUpdateStatus) => void): () => void;
  /**
   * Asks to install the downloaded update: the main process reopens its native
   * “Install and Relaunch” / “Later” dialog rather than relaunching under the
   * person's click. No effect when nothing is ready.
   */
  installUpdate(): void;
  /**
   * Puts the announced update off until the next day, or leaves its version
   * out (MIN-1368); Microsoft Store's reminder only knows the first. Absent in
   * older shells, which install the update at the next quit.
   */
  dismissUpdate?(answer: UpdateDismissal): void;
  /**
   * Commits this window's DOM storage to disk now. Chromium otherwise defers
   * localStorage commits by several seconds, so a crash or forced quit right
   * after an acknowledged local save loses it. Optional for compatibility with
   * desktop shells released before it existed.
   */
  flushStorage?(): Promise<void>;
  /**
   * Restarts the local instance this desktop app runs (MIN-847); `false` when
   * the window does not show that instance. Optional for desktop shells
   * released before it existed.
   */
  restartLocalInstance?(): Promise<boolean>;
  /**
   * Whether the app installed the instance the page belongs to (MIN-1297).
   * Optional, like the next one, for shells released before it existed.
   */
  managesLocalInstance?(): Promise<boolean>;
  /** Opens the app's own screen that removes that instance. */
  openLocalRemoval?(): void;
  code?: DesktopCodeBridge;
  /**
   * Shows the local instance's logs folder, from that instance's own pages
   * (MIN-1163). Optional for desktop shells released before it existed.
   */
  openLocalLog?(): void;
}

declare global {
  interface Window {
    minddy?: DesktopBridge;
  }
}

/** The bridge, or `null` in a browser (and during server rendering). */
export function getDesktopBridge(): DesktopBridge | null {
  if (typeof window === "undefined") return null;
  return window.minddy ?? null;
}

/**
 * Resolve the shell platform while the deployed web app is running in an older
 * desktop build. Those builds predate `DesktopBridge.platform`, but Chromium's
 * platform string still distinguishes the three supported desktop families.
 */
export function desktopBridgePlatform(
  bridge: Pick<DesktopBridge, "platform">,
  browserPlatform: string,
): NodeJS.Platform | null {
  if (bridge.platform) return bridge.platform;
  if (/^mac/i.test(browserPlatform)) return "darwin";
  if (/^win/i.test(browserPlatform)) return "win32";
  if (/linux/i.test(browserPlatform)) return "linux";
  return null;
}

/**
 * Are we running in the desktop app?
 *
 * The presence of the bridge, never the user agent: the suffix `minddy-desktop/…` is
 * there for the server logs, and a user agent fakes itself from the page.
 */
export function isDesktop(): boolean {
  return getDesktopBridge() !== null;
}
