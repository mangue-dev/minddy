/**
 * Every message between the desktop shell's preload and its main process.
 *
 * The page in the window is remote code, and the preload hands it the
 * `DesktopBridge` (bridge.ts). Each member reaches the main process through
 * one channel declared here, with:
 *
 * - its kind: `invoke` answers, `send` does not, `state` is a main-process
 *   value replayed to each new subscriber, `event` is a plain notification;
 * - its sender policy (`DesktopSenderPolicy`), checked by the main process
 *   before anything else (ipc-main.ts);
 * - its parser, which reduces what the page sent to the handler's arguments
 *   or rejects it, and for `invoke` the answer a rejected call gets.
 *
 * No argument names a file. The only paths a page sends are folders of
 * minddy's folder browser (MIN-1212), listed by their subfolders' names and
 * linked as the top of the git repository holding them.
 *
 * The preload bundles this module, so it stays free of Node APIs.
 */

import type { DesktopAuthLink } from "./auth-link";
import type { DesktopComputerUse, DesktopNativePushRegistration } from "./bridge";
import type { LinuxBackgroundNotificationState } from "./linux-background";
import type { LocalAccountSession } from "./local-account";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy";
import {
  LOCAL_PREREQUISITES,
  installMessage,
  type InstallMessage,
  type LocalInstallProgress,
  type LocalPrerequisiteId,
  type LocalPrerequisiteResult,
} from "./local-installer";
import {
  parseDesktopLocalNotification,
  parseDesktopLocalNotificationId,
  type DesktopLocalNotificationPayload,
} from "./local-notification";
import type { DesktopServerChoiceState, LocalRuntimeStatus } from "./server-choice";
import { normalizeDesktopServerOrigin } from "./server-origin";
import { parseUpdateAnswer, parseUpdateDismissal, type UpdateAnswer, type UpdateDismissal } from "./update-choice";
import type { DesktopUpdateStatus } from "./update-status";
import { isDesktopWindowMaterialState, type DesktopWindowMaterialState } from "./window-material";
import { isAgentAppLink } from "./agent-app-links";
import type { CodeCliUsage } from "@/lib/code-agent/usage";
import {
  isCodeEventMessage,
  parseCodeAccountNaming,
  parseCodeAccountRef,
  parseCodeAgentAddition,
  parseCodeAccountRenaming,
  parseCodeAttachInput,
  parseCodeCliAccount,
  parseCodeFolderPath,
  parseCodePermissionModeInput,
  parseCodeRespondInput,
  parseCodeSendInput,
  parseCodeStartInput,
  parseCodeSessionDeletion,
  parseCodeStopCommandInput, parseCodeTerminalInput, CodeTerminalInput, CodeTerminalOutcome,
  parseCodeUuid,
  parseCodeWorktreeRemoveInput,
  type CodeAccountRef,
  type CodeAgentAdded,
  type CodeAgentAddition,
  type CodeAgentCapabilities,
  type CodeAgentCli,
  type CodeAttachResult,
  type CodeCliStatus,
  type CodeEventMessage,
  type CodeFolderAnswer,
  type CodeLoginResult,
  type CodeRepoChoice,
  type CodeRepoState,
  type CodePermissionModeInput,
  type CodePermissionModeOutcome,
  type CodeRespondInput,
  type CodeSendInput,
  type CodeStartInput,
  type CodeSessionDeletion,
  type CodeStopCommandInput,
  type CodeStartResult,
  type CodeWorktreeRemoval,
  type CodeWorktreeRemoveInput,
  type CodeWorktreeSummary,
} from "@/lib/code-agent/desktop";

/**
 * Which document may use a channel. Every policy first requires the main
 * window's top frame; the bridge exists in no other frame or window.
 *
 * - `window`: any document there, including the bundled
 *   `minddy-app://welcome/` page and the shell's own `data:` pages;
 * - `app`: a page of the selected server;
 * - `code`: the same, unless that server is reached over plain HTTP on the
 *   local network: anyone there could write the page, and these channels run
 *   commands on this computer (MIN-1275);
 * - `local`: a page of the local instance this app installed, while it is the
 *   selected server;
 * - `welcome`: the bundled self-hosting page.
 */
export type DesktopSenderPolicy = "window" | "app" | "code" | "local" | "welcome";

type ServerChoiceAnswer = { error?: InstallMessage };

/** The Docker fixes the page's buttons ask for, from a closed list. */
export const LOCAL_DOCKER_FIXES = ["install", "start", "upgrade", "grant"] as const;
export type LocalDockerFix = (typeof LOCAL_DOCKER_FIXES)[number];

/** Renderer to main, answered: arguments as the handler receives them, and the answer. */
interface InvokeChannels {
  "minddy:push:register": { args: [options: { activate: boolean }]; result: DesktopNativePushRegistration | null };
  "minddy:push:unregister": { args: []; result: void };
  /** When the person last used this computer: a duration and a lock, never what they did. */
  "minddy:computer-use:get": { args: []; result: DesktopComputerUse };
  "minddy:local-account:session": { args: []; result: LocalAccountSession | null };
  /** `null` when the value cannot be a password. */
  "minddy:local-account:set-password": { args: [password: string | null]; result: boolean };
  "minddy:local-runtime:restart": { args: []; result: boolean };
  /** Whether the app installed the instance the page belongs to, and so can remove it (MIN-1297). */
  "minddy:local-runtime:managed": { args: []; result: boolean };
  "minddy:update:check": { args: []; result: void };
  "minddy:linux-background:get": { args: []; result: LinuxBackgroundNotificationState | null };
  "minddy:linux-background:set": { args: [enabled: boolean]; result: LinuxBackgroundNotificationState | null };
  "minddy:window-material:set": { args: [enabled: boolean]; result: DesktopWindowMaterialState };
  "minddy:storage:flush": { args: []; result: void };
  "minddy:server-choice:state": { args: []; result: DesktopServerChoiceState | null };
  "minddy:server-choice:cloud": { args: []; result: void };
  /** `null` when the address is not a valid server origin. */
  "minddy:server-choice:connect": { args: [origin: string | null]; result: ServerChoiceAnswer };
  "minddy:server-choice:existing": { args: []; result: ServerChoiceAnswer };
  /** Starts the instance the app installed and shows it (MIN-1163). */
  "minddy:server-choice:local": { args: []; result: ServerChoiceAnswer };
  "minddy:server-choice:prerequisites": { args: []; result: LocalPrerequisiteResult[] };
  "minddy:server-choice:install": { args: []; result: ServerChoiceAnswer };
  /** Asks in a native dialog, then removes the instance the app installed (MIN-1297). */
  "minddy:server-choice:uninstall": { args: []; result: ServerChoiceAnswer };
  /** Starts the local instance again after a failure (MIN-1147). */
  "minddy:server-choice:runtime-retry": { args: []; result: ServerChoiceAnswer };
  /** `null` when the page asked for an action that is not a Docker fix. */
  "minddy:server-choice:docker-fix": { args: [action: LocalDockerFix | null]; result: ServerChoiceAnswer };
  /**
   * The code agent CLIs on this computer (MIN-1132); `refresh` checks again.
   * `all` is said by a page that knows every one of them: the page comes from
   * the server, and an older one takes the first three only (MIN-1281).
   */
  "minddy:code:clis": { args: [refresh: boolean, all: boolean]; result: CodeCliStatus[] };
  /** This installation's id, stored on the sessions it starts. */
  "minddy:code:device": { args: []; result: string | null };
  /** What a CLI declares, read in the project's repository when one is linked. */
  "minddy:code:capabilities": { args: [cli: CodeAgentCli, projectId: string | null, accountId: string | null]; result: CodeAgentCapabilities | null };
  /** How much of the person's plan a CLI has used, as the CLI reports it. */
  "minddy:code:usage": { args: [cli: CodeAgentCli, accountId: string | null]; result: CodeCliUsage | null };
  "minddy:code:login": { args: [cli: CodeAgentCli, accountId: string | null]; result: CodeLoginResult | null };
  /** Adds an account to a CLI, named and not signed in yet (MIN-1280); resolves to its id. */
  "minddy:code:accounts:add": { args: [input: { cli: CodeAgentCli; name: string }]; result: string | null };
  "minddy:code:accounts:rename": { args: [input: CodeAccountRef & { name: string }]; result: boolean };
  /** Stops its conversations, signs it out and deletes its sign-in from this computer. */
  "minddy:code:accounts:remove": { args: [input: CodeAccountRef]; result: boolean };
  /** Adds an agent by its command (MIN-1281), once the person accepts it in a native dialog that shows it. */
  "minddy:code:agents:add": { args: [input: CodeAgentAddition]; result: CodeAgentAdded };
  "minddy:code:repo:get": { args: [projectId: string]; result: CodeRepoState | null };
  /** The projects with a folder linked on this computer: ids, never a path (MIN-1212). */
  "minddy:code:repo:projects": { args: []; result: string[] };
  /** Opens the native folder dialog; the page only learns the folder's name. */
  "minddy:code:repo:choose": { args: [projectId: string]; result: CodeRepoChoice };
  "minddy:code:repo:forget": { args: [projectId: string]; result: void };
  /**
   * The subfolders of a folder on this computer, for minddy's folder browser
   * (MIN-1212): names only, git repositories marked. Null opens the home folder.
   */
  "minddy:code:folders:list": { args: [path: string | null]; result: CodeFolderAnswer };
  /** Links a folder opened in the folder browser; the page learns its name. */
  "minddy:code:repo:link": { args: [projectId: string, path: string]; result: CodeRepoChoice };
  "minddy:code:start": { args: [input: CodeStartInput]; result: CodeStartResult };
  "minddy:code:send": { args: [input: CodeSendInput]; result: boolean };
  "minddy:code:interrupt": { args: [sessionId: string]; result: boolean };
  "minddy:code:respond": { args: [input: CodeRespondInput]; result: boolean };
  /** Changes the permission mode of a session's CLI, its running turn included where the CLI takes it. */
  "minddy:code:permission-mode": { args: [input: CodePermissionModeInput]; result: CodePermissionModeOutcome };
  /** Stops one command the agent left in the background. */
  "minddy:code:stop-command": { args: [input: CodeStopCommandInput]; result: boolean };
  /** Opens the system's terminal in a conversation's folder, which the page never names (MIN-1278). */
  "minddy:code:terminal": { args: [input: CodeTerminalInput]; result: CodeTerminalOutcome };
  /** The sessions whose CLI runs, for a page that has just loaded. */
  "minddy:code:live": { args: []; result: string[] };
  "minddy:code:attach": { args: [input: { sessionId: string; afterSeq: number }]; result: CodeAttachResult | null };
  "minddy:code:close": { args: [sessionId: string]; result: void };
  /** Deletes a deleted conversation's session from its CLI (MIN-1361); false when it may still be there. */
  "minddy:code:delete-session": { args: [deletion: CodeSessionDeletion]; result: boolean };
  /** The worktrees minddy made on this computer, by their folders' names. */
  "minddy:code:worktrees:list": { args: [input: { size: boolean }]; result: CodeWorktreeSummary[] };
  "minddy:code:worktrees:remove": { args: [input: CodeWorktreeRemoveInput]; result: CodeWorktreeRemoval[] };
}

/** Renderer to main, unanswered. */
interface SendChannels {
  "minddy:window-chrome": [theme: "light" | "dark", followsSystem?: boolean];
  "minddy:server-picker:open": [];
  /** Back to minddy Cloud, from another server's settings (MIN-1297). */
  "minddy:server:use-cloud": [];
  "minddy:open-external": [url: string];
  "minddy:open-agent-app": [link: string];
  "minddy:windows-store:open": [];
  "minddy:set-badge": [count: number];
  "minddy:notification:show": [payload: DesktopLocalNotificationPayload];
  "minddy:notification:dismiss": [id: string];
  "minddy:inbox:clear": [];
  "minddy:push:open-settings": [];
  "minddy:focus": [];
  "minddy:install-update": [];
  /** Puts the announced update of the app off (MIN-1368). */
  "minddy:update:dismiss": [answer: UpdateDismissal];
  /** The person's answer to the update the local instance waits on. */
  "minddy:server-choice:update-answer": [answer: UpdateAnswer];
  "minddy:server-choice:cancel-install": [];
  "minddy:server-choice:tool-download": [tool: LocalPrerequisiteId];
  "minddy:server-choice:open-log": [];
  "minddy:server-choice:close": [];
  "minddy:local-runtime:open-log": [];
  /** Opens the app's own removal screen: the instance's page never removes anything itself. */
  "minddy:local-runtime:remove": [];
}

/**
 * Main to renderer, replayed: a subscriber announces itself on the entry's
 * `ready` channel and the main process answers that subscriber alone with the
 * current value, which existed before the page did.
 */
interface StateChannels {
  "minddy:window-material-state": DesktopWindowMaterialState;
  "minddy:windows-store-update-status": boolean;
  "minddy:auth-link": DesktopAuthLink;
  "minddy:window-buttons-state": boolean;
  "minddy:update-status": DesktopUpdateStatus;
  "minddy:linux-background:changed": LinuxBackgroundNotificationState;
}

/** Main to renderer, not replayed. */
interface EventChannels {
  "minddy:notification:wake": void;
  /** Locked, unlocked, asleep or awake: the page asks for the computer's use again. */
  "minddy:computer-use:changed": void;
  "minddy:server-choice:progress": LocalInstallProgress;
  "minddy:server-choice:runtime": LocalRuntimeStatus | null;
  /** Events of the code agent sessions this app runs, for the main window only. */
  "minddy:code:event": CodeEventMessage;
}

export type DesktopInvokeChannel = keyof InvokeChannels;
export type DesktopSendChannel = keyof SendChannels;
export type DesktopStateChannel = keyof StateChannels;
export type DesktopEventChannel = keyof EventChannels;

export type DesktopInvokeArgs<C extends DesktopInvokeChannel> = InvokeChannels[C]["args"];
export type DesktopInvokeResult<C extends DesktopInvokeChannel> = InvokeChannels[C]["result"];
export type DesktopSendArgs<C extends DesktopSendChannel> = SendChannels[C];
export type DesktopPayload<C extends DesktopStateChannel | DesktopEventChannel> =
  (StateChannels & EventChannels)[C];
/** The payload as a rest tuple, empty for a channel that carries none. */
export type DesktopPayloadArgs<C extends DesktopStateChannel | DesktopEventChannel> =
  [DesktopPayload<C>] extends [void] ? [] : [payload: DesktopPayload<C>];

/** Reduces the arguments the page sent; `null` rejects the call. */
type Parser<A extends unknown[]> = (args: readonly unknown[]) => A | null;

export interface DesktopInvokeEntry<A extends unknown[], R> {
  readonly kind: "invoke";
  readonly policy: DesktopSenderPolicy;
  readonly parse: Parser<A>;
  /** The answer to a call refused by the policy or the parser. */
  readonly refused: R;
}

export interface DesktopSendEntry<A extends unknown[]> {
  readonly kind: "send";
  readonly policy: DesktopSenderPolicy;
  readonly parse: Parser<A>;
}

export interface DesktopStateEntry<P> {
  readonly kind: "state";
  /** Who may subscribe, that is receive the replayed value. */
  readonly policy: DesktopSenderPolicy;
  readonly ready: string;
  /** Sent on unsubscribe, for a value the main process holds until someone takes it. */
  readonly notReady?: string;
  /** Drops a malformed payload before it reaches the page. */
  readonly valid?: (payload: unknown) => payload is P;
}

export interface DesktopEventEntry<P> {
  readonly kind: "event";
  readonly valid?: (payload: unknown) => payload is P;
}

type Contract = { [C in DesktopInvokeChannel]: DesktopInvokeEntry<DesktopInvokeArgs<C>, DesktopInvokeResult<C>> } & {
  [C in DesktopSendChannel]: DesktopSendEntry<DesktopSendArgs<C>>;
} & { [C in DesktopStateChannel]: DesktopStateEntry<StateChannels[C]> } & {
  [C in DesktopEventChannel]: DesktopEventEntry<EventChannels[C]>;
};

const noArgs = (): [] => [];
const flag = ([value]: readonly unknown[]): [boolean] | null => (typeof value === "boolean" ? [value] : null);
const SERVER_CHOICE_REFUSED: ServerChoiceAnswer = { error: installMessage("localStartFailed") };

function invoke<A extends unknown[], R>(
  policy: DesktopSenderPolicy,
  refused: R,
  parse: Parser<A>,
): DesktopInvokeEntry<A, R> {
  return { kind: "invoke", policy, parse, refused };
}

function send<A extends unknown[]>(policy: DesktopSenderPolicy, parse: Parser<A>): DesktopSendEntry<A> {
  return { kind: "send", policy, parse };
}

/** One argument reduced by `parse`, the call refused when it returns null. */
const one = <T>(parse: (value: unknown) => T | null): Parser<[T]> => ([value]) => {
  const parsed = parse(value);
  return parsed === null ? null : [parsed];
};
const CODE_START_REFUSED: CodeStartResult = { ok: false, reason: "failed" };

export const DESKTOP_IPC: Contract = {
  "minddy:push:register": invoke("app", null, ([options]) => [
    { activate: typeof options === "object" && options !== null && (options as { activate?: unknown }).activate === true },
  ]),
  "minddy:push:unregister": invoke("app", undefined, noArgs),
  // A refused page learns nothing: the computer reads as in use.
  "minddy:computer-use:get": invoke("app", { idleMs: 0, away: false }, noArgs),
  "minddy:local-account:session": invoke("local", null, noArgs),
  "minddy:local-account:set-password": invoke("local", false, ([raw]) => [
    typeof raw === "string" && raw.length >= MIN_PASSWORD_LENGTH && raw.length <= 1024 ? raw : null,
  ]),
  "minddy:local-runtime:restart": invoke("local", false, noArgs),
  "minddy:local-runtime:managed": invoke("local", false, noArgs),
  "minddy:update:check": invoke("app", undefined, noArgs),
  "minddy:linux-background:get": invoke("app", null, noArgs),
  "minddy:linux-background:set": invoke("app", null, flag),
  "minddy:window-material:set": invoke(
    "app",
    { supported: false, enabled: false, reducedTransparency: false, kind: "none" },
    flag,
  ),
  "minddy:storage:flush": invoke("window", undefined, noArgs),
  "minddy:server-choice:state": invoke("welcome", null, noArgs),
  "minddy:server-choice:cloud": invoke("welcome", undefined, noArgs),
  "minddy:server-choice:connect": invoke("welcome", SERVER_CHOICE_REFUSED, ([raw]) => {
    try {
      // The server choice page confirms an unencrypted private address first.
      return [normalizeDesktopServerOrigin(raw, { allowPrivateHttp: true })];
    } catch {
      return [null];
    }
  }),
  "minddy:server-choice:existing": invoke("welcome", SERVER_CHOICE_REFUSED, noArgs),
  "minddy:server-choice:local": invoke("welcome", SERVER_CHOICE_REFUSED, noArgs),
  // `welcome`, not `local`: a page the instance serves must not be able to
  // delete anything from this computer.
  "minddy:server-choice:uninstall": invoke("welcome", SERVER_CHOICE_REFUSED, noArgs),
  "minddy:server-choice:prerequisites": invoke("welcome", [], noArgs),
  "minddy:server-choice:install": invoke("welcome", SERVER_CHOICE_REFUSED, noArgs),
  "minddy:server-choice:runtime-retry": invoke("welcome", SERVER_CHOICE_REFUSED, noArgs),
  "minddy:server-choice:docker-fix": invoke("welcome", SERVER_CHOICE_REFUSED, ([action]) => [
    LOCAL_DOCKER_FIXES.includes(action as LocalDockerFix) ? (action as LocalDockerFix) : null,
  ]),
  "minddy:code:clis": invoke("code", [], ([refresh, all]) => [refresh === true, all === true]),
  "minddy:code:device": invoke("code", null, noArgs),
  "minddy:code:capabilities": invoke("code", null, ([cli, projectId, accountId]) => {
    const parsed = parseCodeCliAccount([cli, accountId]);
    const parsedProject = projectId === null || projectId === undefined ? null : parseCodeUuid(projectId);
    return parsed && (parsedProject || projectId == null) ? [parsed[0], parsedProject, parsed[1]] : null;
  }),
  "minddy:code:usage": invoke("code", null, parseCodeCliAccount),
  "minddy:code:login": invoke("code", null, parseCodeCliAccount),
  "minddy:code:accounts:add": invoke("code", null, one(parseCodeAccountNaming)),
  "minddy:code:accounts:rename": invoke("code", false, one(parseCodeAccountRenaming)),
  "minddy:code:accounts:remove": invoke("code", false, one(parseCodeAccountRef)),
  "minddy:code:agents:add": invoke("code", { status: "failed", reason: "failed" }, one(parseCodeAgentAddition)),
  "minddy:code:repo:get": invoke("code", null, one(parseCodeUuid)),
  "minddy:code:repo:projects": invoke("code", [], noArgs),
  "minddy:code:repo:choose": invoke("code", { status: "cancelled" }, one(parseCodeUuid)),
  "minddy:code:repo:forget": invoke("code", undefined, one(parseCodeUuid)),
  "minddy:code:folders:list": invoke("code", { status: "failed", reason: "failed" }, ([path]) => {
    const parsed = parseCodeFolderPath(path);
    return parsed === undefined ? null : [parsed];
  }),
  "minddy:code:repo:link": invoke("code", { status: "cancelled" }, ([projectId, path]) => {
    const parsedProject = parseCodeUuid(projectId);
    const parsedPath = parseCodeFolderPath(path);
    return parsedProject && parsedPath ? [parsedProject, parsedPath] : null;
  }),
  "minddy:code:start": invoke("code", CODE_START_REFUSED, one(parseCodeStartInput)),
  "minddy:code:send": invoke("code", false, one(parseCodeSendInput)),
  "minddy:code:interrupt": invoke("code", false, one(parseCodeUuid)),
  "minddy:code:respond": invoke("code", false, one(parseCodeRespondInput)),
  "minddy:code:permission-mode": invoke("code", "refused", one(parseCodePermissionModeInput)),
  "minddy:code:stop-command": invoke("code", false, one(parseCodeStopCommandInput)),
  "minddy:code:terminal": invoke("code", "failed", one(parseCodeTerminalInput)),
  "minddy:code:live": invoke("code", [], noArgs),
  "minddy:code:attach": invoke("code", null, one(parseCodeAttachInput)),
  "minddy:code:close": invoke("code", undefined, one(parseCodeUuid)),
  "minddy:code:delete-session": invoke("code", false, one(parseCodeSessionDeletion)),
  "minddy:code:worktrees:list": invoke("code", [], ([input]) => [{ size: (input as { size?: unknown } | null)?.size === true }]),
  "minddy:code:worktrees:remove": invoke("code", [], one(parseCodeWorktreeRemoveInput)),

  "minddy:window-chrome": send("window", ([theme, followsSystem]) =>
    theme === "light" || theme === "dark"
      ? [theme, typeof followsSystem === "boolean" ? followsSystem : undefined]
      : null,
  ),
  "minddy:server-picker:open": send("window", noArgs),
  "minddy:server:use-cloud": send("app", noArgs),
  "minddy:open-external": send("window", ([url]) => (typeof url === "string" ? [url] : null)),
  "minddy:open-agent-app": send("app", ([link]) => (isAgentAppLink(link) ? [link] : null)),
  "minddy:windows-store:open": send("app", noArgs),
  // Anything but a finite count clears the badge.
  "minddy:set-badge": send("app", ([count]) => [
    typeof count === "number" && Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0,
  ]),
  "minddy:notification:show": send("app", ([input]) => {
    const payload = parseDesktopLocalNotification(input);
    return payload ? [payload] : null;
  }),
  "minddy:notification:dismiss": send("app", ([input]) => {
    const id = parseDesktopLocalNotificationId(input);
    return id ? [id] : null;
  }),
  "minddy:inbox:clear": send("app", noArgs),
  "minddy:push:open-settings": send("app", noArgs),
  "minddy:focus": send("window", noArgs),
  "minddy:install-update": send("app", noArgs),
  "minddy:update:dismiss": send("app", one(parseUpdateDismissal)),
  "minddy:server-choice:update-answer": send("welcome", one(parseUpdateAnswer)),
  "minddy:server-choice:cancel-install": send("welcome", noArgs),
  // An id from a closed list, never a URL from the page.
  "minddy:server-choice:tool-download": send("welcome", ([tool]) =>
    LOCAL_PREREQUISITES.includes(tool as LocalPrerequisiteId) ? [tool as LocalPrerequisiteId] : null,
  ),
  // The local instance's own logs folder, never a path from the page.
  "minddy:server-choice:open-log": send("welcome", noArgs),
  "minddy:server-choice:close": send("welcome", noArgs),
  // The same folder, for the local instance's own sign-in page (MIN-1163).
  "minddy:local-runtime:open-log": send("local", noArgs),
  "minddy:local-runtime:remove": send("local", noArgs),

  "minddy:window-material-state": {
    kind: "state",
    policy: "window",
    ready: "minddy:window-material-ready",
    valid: isDesktopWindowMaterialState,
  },
  "minddy:windows-store-update-status": {
    kind: "state",
    policy: "window",
    ready: "minddy:windows-store-update-status-ready",
  },
  // A sign-in link can launch the app, long before the page subscribes; the
  // main process keeps it until a page of the selected server takes it.
  "minddy:auth-link": {
    kind: "state",
    policy: "app",
    ready: "minddy:auth-link-ready",
    notReady: "minddy:auth-link-not-ready",
  },
  "minddy:window-buttons-state": { kind: "state", policy: "window", ready: "minddy:window-buttons-ready" },
  "minddy:update-status": { kind: "state", policy: "window", ready: "minddy:update-status-ready" },
  "minddy:linux-background:changed": {
    kind: "state",
    policy: "app",
    ready: "minddy:linux-background:ready",
  },

  "minddy:notification:wake": { kind: "event" },
  "minddy:computer-use:changed": { kind: "event" },
  "minddy:server-choice:progress": { kind: "event" },
  "minddy:server-choice:runtime": { kind: "event" },
  "minddy:code:event": { kind: "event", valid: isCodeEventMessage },
};

export type DesktopIpcChannel = keyof Contract;
