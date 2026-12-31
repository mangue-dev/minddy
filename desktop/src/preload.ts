import { contextBridge, ipcRenderer } from "electron";

import type { DesktopBridge } from "@/lib/desktop/bridge";
import { desktopIpcRenderer } from "@/lib/desktop/ipc-renderer";
import { parseDesktopLaunchState } from "@/lib/desktop/launch-state";
import { isPrivateHttpOrigin } from "@/lib/desktop/server-origin";

/**
 * The `DesktopBridge` (lib/desktop/bridge.ts) the remote page receives. Each
 * member is a message on a channel of lib/desktop/ipc-contract.ts, which the
 * main process checks and may refuse.
 */

const ipc = desktopIpcRenderer(ipcRenderer);
const launch = parseDesktopLaunchState(process.argv);
const capabilities = launch.notificationCapabilities;

const nativePushBridge: Partial<DesktopBridge> =
  capabilities.backgroundTransport !== null
    ? {
        registerForPushNotifications: (options) =>
          ipc.invoke("minddy:push:register", { activate: options?.activate === true }),
        unregisterForPushNotifications: () => ipc.invoke("minddy:push:unregister"),
      }
    : {};

const notificationSettingsBridge: Partial<DesktopBridge> =
  capabilities.settings !== null
    ? { openNotificationSettings: () => ipc.send("minddy:push:open-settings") }
    : {};

/**
 * Absent on a server reached over plain HTTP on the local network, whose code
 * channels the main process refuses: its pages then show Code mode as on the web.
 */
const codeBridge: Pick<DesktopBridge, "code"> = isPrivateHttpOrigin(location.origin) ? {} : {
  code: {
    clis: (options) => ipc.invoke("minddy:code:clis", options?.refresh === true, options?.all === true),
    deviceId: () => ipc.invoke("minddy:code:device"),
    capabilities: (cli, projectId, accountId = null) => ipc.invoke("minddy:code:capabilities", cli, projectId, accountId),
    usage: (cli, accountId = null) => ipc.invoke("minddy:code:usage", cli, accountId),
    login: (cli, accountId = null) => ipc.invoke("minddy:code:login", cli, accountId),
    accounts: {
      add: (cli, name) => ipc.invoke("minddy:code:accounts:add", { cli, name }),
      rename: (cli, accountId, name) => ipc.invoke("minddy:code:accounts:rename", { cli, accountId, name }),
      remove: (cli, accountId) => ipc.invoke("minddy:code:accounts:remove", { cli, accountId }),
    },
    addAgent: (input) => ipc.invoke("minddy:code:agents:add", input),
    repo: (projectId) => ipc.invoke("minddy:code:repo:get", projectId),
    repoProjects: () => ipc.invoke("minddy:code:repo:projects"),
    chooseRepo: (projectId) => ipc.invoke("minddy:code:repo:choose", projectId),
    listFolders: (path) => ipc.invoke("minddy:code:folders:list", path),
    linkRepo: (projectId, path) => ipc.invoke("minddy:code:repo:link", projectId, path),
    forgetRepo: (projectId) => ipc.invoke("minddy:code:repo:forget", projectId),
    withoutFolder: true,
    sideChat: true,
    neverAsks: true,
    serverPages: true,
    start: (input) => ipc.invoke("minddy:code:start", input),
    send: (input) => ipc.invoke("minddy:code:send", input),
    interrupt: (sessionId) => ipc.invoke("minddy:code:interrupt", sessionId),
    respond: (input) => ipc.invoke("minddy:code:respond", input),
    setPermissionMode: (input) => ipc.invoke("minddy:code:permission-mode", input),
    stopCommand: (input) => ipc.invoke("minddy:code:stop-command", input),
    openTerminal: (input) => ipc.invoke("minddy:code:terminal", input),
    live: () => ipc.invoke("minddy:code:live"),
    attach: (sessionId, afterSeq) => ipc.invoke("minddy:code:attach", { sessionId, afterSeq }),
    close: (sessionId) => ipc.invoke("minddy:code:close", sessionId),
    deleteSession: (deletion) => ipc.invoke("minddy:code:delete-session", deletion),
    worktrees: (options) => ipc.invoke("minddy:code:worktrees:list", { size: options?.size === true }),
    removeWorktrees: (input) => ipc.invoke("minddy:code:worktrees:remove", input),
    onEvent: (handler) => ipc.subscribe("minddy:code:event", handler),
  },
};

const bridge: DesktopBridge = {
  version: launch.version,
  platform: process.platform,
  integratedWindowChrome: launch.integratedWindowChrome,
  setWindowChrome: (theme, followsSystem) => ipc.send("minddy:window-chrome", theme, followsSystem),
  // The theme script marks the document with it before the first paint.
  windowMaterial: launch.windowMaterial ?? undefined,
  setWindowMaterialEnabled: (enabled) => ipc.invoke("minddy:window-material:set", enabled === true),
  onWindowMaterialChange: (handler) => ipc.subscribe("minddy:window-material-state", handler),
  notificationCapabilities: capabilities,
  ...nativePushBridge,
  ...notificationSettingsBridge,

  openServerPicker: () => ipc.send("minddy:server-picker:open"),
  useCloud: () => ipc.send("minddy:server:use-cloud"),
  localSession: () => ipc.invoke("minddy:local-account:session"),
  setLocalPassword: (password) =>
    ipc.invoke("minddy:local-account:set-password", typeof password === "string" ? password : null),
  serverChoice: {
    state: () => ipc.invoke("minddy:server-choice:state"),
    useCloud: () => ipc.invoke("minddy:server-choice:cloud"),
    connect: (origin) => ipc.invoke("minddy:server-choice:connect", origin),
    useExistingInstallation: () => ipc.invoke("minddy:server-choice:existing"),
    useLocal: () => ipc.invoke("minddy:server-choice:local"),
    uninstall: () => ipc.invoke("minddy:server-choice:uninstall"),
    prerequisites: () => ipc.invoke("minddy:server-choice:prerequisites"),
    install: () => ipc.invoke("minddy:server-choice:install"),
    cancelInstall: () => ipc.send("minddy:server-choice:cancel-install"),
    onInstallProgress: (handler) => ipc.subscribe("minddy:server-choice:progress", handler),
    retryRuntime: () => ipc.invoke("minddy:server-choice:runtime-retry"),
    answerUpdate: (answer) => ipc.send("minddy:server-choice:update-answer", answer),
    fixDocker: (action) => ipc.invoke("minddy:server-choice:docker-fix", action),
    onRuntimeStatus: (handler) => ipc.subscribe("minddy:server-choice:runtime", handler),
    openToolDownload: (tool) => ipc.send("minddy:server-choice:tool-download", tool),
    openLog: () => ipc.send("minddy:server-choice:open-log"),
    close: () => ipc.send("minddy:server-choice:close"),
  },

  checkForUpdates: () => ipc.invoke("minddy:update:check"),
  openExternal: (url) => ipc.send("minddy:open-external", url),
  openAgentApp: (link) => ipc.send("minddy:open-agent-app", link),
  openWindowsStoreUpdate: () => ipc.send("minddy:windows-store:open"),
  onWindowsStoreUpdateStatus: (handler) => ipc.subscribe("minddy:windows-store-update-status", handler),
  onAuthLink: (handler) => ipc.subscribe("minddy:auth-link", handler),
  setBadgeCount: (count) => ipc.send("minddy:set-badge", count),
  showLocalNotification: (payload) => ipc.send("minddy:notification:show", payload),
  dismissLocalNotification: (id) => ipc.send("minddy:notification:dismiss", id),
  clearInboxNotifications: () => ipc.send("minddy:inbox:clear"),
  getLinuxBackgroundNotifications: () => ipc.invoke("minddy:linux-background:get"),
  setLinuxBackgroundNotifications: (enabled) => ipc.invoke("minddy:linux-background:set", enabled),
  onLinuxBackgroundNotificationsChanged: (handler) => ipc.subscribe("minddy:linux-background:changed", handler),
  computerUse: () => ipc.invoke("minddy:computer-use:get"),
  onComputerUseChange: (handler) => ipc.subscribe("minddy:computer-use:changed", handler),
  onNotificationTransportWake: (handler) => ipc.subscribe("minddy:notification:wake", handler),
  onWindowButtons: (handler) => ipc.subscribe("minddy:window-buttons-state", handler),
  focus: () => ipc.send("minddy:focus"),
  onUpdateStatus: (handler) => ipc.subscribe("minddy:update-status", handler),
  installUpdate: () => ipc.send("minddy:install-update"),
  dismissUpdate: (answer) => ipc.send("minddy:update:dismiss", answer),
  restartLocalInstance: () => ipc.invoke("minddy:local-runtime:restart"),
  managesLocalInstance: () => ipc.invoke("minddy:local-runtime:managed"),
  openLocalRemoval: () => ipc.send("minddy:local-runtime:remove"),
  openLocalLog: () => ipc.send("minddy:local-runtime:open-log"),
  flushStorage: () => ipc.invoke("minddy:storage:flush"),
  ...codeBridge,
};

/**
 * Members of retired features that pages of earlier minddy releases call
 * without checking they exist (self-hosted servers may still run those
 * releases: deploy/self-hosted/compatibility.json). Without them those pages
 * would throw a TypeError. Pages of 0.10.19 to 0.10.30 call the first four:
 * `localRepo` never settles, so their local folder card, shown once it
 * answers, stays hidden; their composer's "My machine" gets `none` and does
 * nothing, as since local runs left the shell (MIN-721). Pages up to 0.30.1
 * call `discoverLocalModels` for an account with a local provider key; it
 * finds nothing, so they keep the server's empty list (MIN-996).
 */
const retiredMembers = {
  setWindowButtonsVisible: () => {},
  localRepo: () => new Promise<never>(() => {}),
  chooseLocalRepo: async () => ({ status: "none" as const }),
  forgetLocalRepo: async () => ({ status: "none" as const }),
  discoverLocalModels: async () => ({ ok: false as const, reason: "invalid_endpoint" as const }),
};

contextBridge.exposeInMainWorld("minddy", { ...retiredMembers, ...bridge });
