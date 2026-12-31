import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { navigationHandlers } from "../../desktop/src/navigation-handlers";
import { localHandlers } from "../../desktop/src/local-handlers";
import { updateHandlers } from "../../desktop/src/update-handlers";
import { notificationHandlers, pushHandlers, type NativeBanner } from "../../desktop/src/notification-handlers";
import { windowHandlers } from "../../desktop/src/window-handlers";
import { serverChoiceHandlers } from "../../desktop/src/server-choice";
import { codeHandlers } from "../../desktop/src/code-handlers";
import type { CodeFolderAnswer } from "@/lib/code-agent/desktop";
import { buildAgentDeepLink } from "@/lib/prompt-delivery";
import { createDesktopAuthLinkDelivery } from "./auth-link-delivery";
import { DESKTOP_IPC, type DesktopIpcChannel } from "./ipc-contract";
import { registerDesktopIpc, type DesktopIpcHandlers, type DesktopSenderContext } from "./ipc-main";
import { WINDOWS_STORE_DEEP_LINK } from "./install-prompt";
import { DesktopLocalNotificationRegistry } from "./local-notification";
import {
  UNSUPPORTED_NOTIFICATION_CAPABILITIES,
  type DesktopNotificationCapabilities,
} from "./notification-capabilities";
import type { DesktopWindowMaterialState } from "./window-material";

vi.mock("../../desktop/node_modules/electron", () => ({
  protocol: { handle: vi.fn(), registerSchemesAsPrivileged: vi.fn() },
}));

interface FakeSender {
  id: number;
  send: Mock<(channel: string, ...args: unknown[]) => void>;
  isDestroyed(): boolean;
  session: { flushStorageData: Mock<() => void> };
}
interface FakeEvent {
  sender: FakeSender;
  senderFrame: { url: string } | null;
}

const CLOUD = "https://www.minddy.app";
const LOCAL = "http://localhost:6463";
const MATERIAL: DesktopWindowMaterialState = { supported: true, enabled: true, reducedTransparency: false, kind: "vibrancy" };

function fakeSender(id: number): FakeSender {
  return { id, send: vi.fn(), isDestroyed: () => false, session: { flushStorageData: vi.fn() } };
}

let capabilities: DesktopNotificationCapabilities;
let context: DesktopSenderContext;
const mainFrame = { url: `${CLOUD}/home` };
const contents = { ...fakeSender(1), mainFrame };
/** The main window's top document, the only one any policy admits. */
const page: FakeEvent = { sender: contents, senderFrame: mainFrame };

function banner(): NativeBanner & { listeners: Map<string, (details?: { reason?: string }) => void>; show: Mock; close: Mock } {
  const listeners = new Map<string, (details?: { reason?: string }) => void>();
  return { listeners, on: (event: string, listener: (details?: { reason?: string }) => void) => listeners.set(event, listener), show: vi.fn(), close: vi.fn() };
}

function setup() {
  const sentLinks: unknown[] = [];
  const authLinks = createDesktopAuthLinkDelivery({ currentRenderer: () => contents.id, send: (link) => sentLinks.push(link) });
  const banners: ReturnType<typeof banner>[] = [];
  const shell = { origin: CLOUD, materialEnabled: true, fullScreen: false, mainWindow: true };
  const window = { isFullScreen: () => shell.fullScreen, setTitleBarOverlay: vi.fn() };
  const deps = {
    navigation: {
      origin: () => shell.origin,
      openExternal: vi.fn(),
      authLinks,
      showServerChoice: vi.fn(),
      useCloud: vi.fn(),
    },
    local: {
      runtimeRoot: vi.fn((): string | null => "/clone"),
      ownsRuntime: vi.fn(() => true),
      accountSession: vi.fn(async () => ({ access_token: "a", refresh_token: "r" }) as never),
      setAccountPassword: vi.fn(async () => true),
      stopRuntime: vi.fn(),
      startRuntime: vi.fn(async () => {}),
      reloadWindow: vi.fn(),
      openLog: vi.fn(),
      managed: vi.fn(() => true),
      showRemoval: vi.fn(),
    },
    update: {
      checkForUpdates: vi.fn(),
      replayUpdateStatus: vi.fn(),
      requestInstall: vi.fn(),
      dismissUpdate: vi.fn(),
      windowsStore: false,
      windowsStoreUpdateAvailable: () => true,
      openExternal: vi.fn(),
    },
    notification: {
      capabilities: () => capabilities,
      bannersSupported: vi.fn(() => true),
      createBanner: vi.fn(() => {
        const created = banner();
        banners.push(created);
        return created;
      }),
      banners: new DesktopLocalNotificationRegistry(),
      clearInbox: vi.fn(),
      origin: () => shell.origin,
      revealTarget: vi.fn(),
      setBannersAvailable: vi.fn(),
      setDockBadge: vi.fn(),
      setWindowsBadge: vi.fn(),
      idleSeconds: vi.fn(() => 42),
      away: vi.fn(() => false),
      linuxBackgroundState: vi.fn(() =>
        capabilities.backgroundSession === "linux"
          ? { enabled: true, autostartInstalled: true, nativeBannersAvailable: true }
          : null,
      ),
      setLinuxBackground: vi.fn(),
    },
    push: {
      capabilities: () => capabilities,
      allowPush: vi.fn(async () => {}),
      pushAllowed: vi.fn(async () => true),
      disablePush: vi.fn(async (unregister: () => unknown) => void (await unregister())),
      installationId: vi.fn(async () => "installation-1"),
      registerApns: vi.fn(async () => "token"),
      unregisterApns: vi.fn(),
      requestWnsChannel: vi.fn(async (): Promise<string | null> => "https://wns.example/channel"),
      unregisterWns: vi.fn(async () => {}),
      openExternal: vi.fn(),
    },
    code: {
      detect: vi.fn(async () => [{ cli: "claude" as const, installed: true, version: "2.1.300", signedIn: true }]),
      deviceId: vi.fn(() => "cccccccc-0000-4000-8000-000000000001"),
      login: vi.fn(async () => ({ opened: true, command: "claude auth login" })),
      addAccount: vi.fn((): string | null => "0123456789ab"),
      agentFound: vi.fn(async () => true),
      confirmAgent: vi.fn(async () => false),
      addAgent: vi.fn((): string | null => "0123456789ab"),
      renameAccount: vi.fn(() => true),
      removeAccount: vi.fn(async () => true),
      repoState: vi.fn(() => ({ folderName: "minddy" })),
      pickFolder: vi.fn(async (): Promise<string | null> => "/work/minddy/src"),
      linkRepo: vi.fn(async () => ({ status: "chosen" as const, folderName: "minddy" })),
      listFolders: vi.fn(async (): Promise<CodeFolderAnswer> => ({ status: "done", listing: {
        path: "/work", parent: "/", repo: false, truncated: false,
        folders: [{ name: "minddy", path: "/work/minddy", repo: true }], places: [],
      } })),
      forgetRepo: vi.fn(),
      repoProjects: vi.fn(() => []),
      capabilities: vi.fn(async () => null),
      usage: vi.fn(async () => null),
      start: vi.fn(async () => ({ ok: false as const, reason: "unsupported" as const })),
      send: vi.fn(async () => true),
      interrupt: vi.fn(async () => true),
      respond: vi.fn(async () => true),
      setPermissionMode: vi.fn(async () => "applied" as const),
      stopCommand: vi.fn(async () => true),
      ownSession: vi.fn((_sessionId: string) => true),
      sessionFolder: vi.fn((): string | null => "/work/minddy"),
      openTerminal: vi.fn(async (_folder: string) => true),
      live: vi.fn(() => ["aaaaaaaa-0000-4000-8000-000000000001"]),
      attach: vi.fn(() => null),
      close: vi.fn(async () => {}),
      deleteSession: vi.fn(async () => true),
      worktrees: vi.fn(async () => []),
      removeWorktrees: vi.fn(async (input: { ids: string[] }) => input.ids.map((id) => ({ id, status: "removed" as const }))),
    },
    window: {
      platform: "win32" as NodeJS.Platform,
      mainWindow: () => (shell.mainWindow ? window : null),
      integratedFrame: () => true,
      nativeTheme: { themeSource: "system" as "system" | "light" | "dark" },
      currentMaterial: () => MATERIAL,
      materialEnabled: () => shell.materialEnabled,
      setMaterialEnabled: vi.fn((enabled: boolean) => void (shell.materialEnabled = enabled)),
      senderFullScreen: vi.fn(() => false),
      windowButtonsVisible: () => true,
      focus: vi.fn(),
    },
  };
  const modules = {
    serverChoice: serverChoiceHandlers<FakeEvent>({
      state: vi.fn(() => null as never),
      useCloud: vi.fn(),
      connect: vi.fn(),
      useExistingInstallation: vi.fn(async () => ({})),
      useLocal: vi.fn(async () => ({})),
      uninstall: vi.fn(async () => ({})),
      prerequisites: vi.fn(async () => []),
      install: vi.fn(async () => ({})),
      retryRuntime: vi.fn(async () => ({})),
      answerUpdate: vi.fn(),
      fixDocker: vi.fn(async () => ({})),
      cancelInstall: vi.fn(),
      openExternal: vi.fn(),
      openLog: vi.fn(),
      close: vi.fn(),
    }),
    navigation: navigationHandlers<FakeEvent>(deps.navigation),
    local: localHandlers<FakeEvent>(deps.local),
    update: updateHandlers<FakeEvent>(deps.update),
    notification: notificationHandlers<FakeEvent>(deps.notification),
    push: pushHandlers<FakeEvent>(deps.push),
    window: windowHandlers<FakeEvent>(deps.window),
    code: codeHandlers<FakeEvent>({ ...deps.code, sessions: deps.code }),
  };

  const listeners = new Map<string, (event: FakeEvent, ...args: unknown[]) => unknown>();
  const register = (name: string, listener: (event: FakeEvent, ...args: unknown[]) => unknown) => {
    listeners.set(name, listener);
  };
  registerDesktopIpc<FakeEvent>(
    { ipcMain: { on: register, handle: register }, mainContents: () => contents, context: () => context },
    Object.assign({}, ...Object.values(modules)) as DesktopIpcHandlers<FakeEvent>,
  );
  /** Calls a channel as the page would; a state channel by its subscribe message. */
  const call = (channel: DesktopIpcChannel, event: FakeEvent = page, ...args: unknown[]) => {
    const entry = DESKTOP_IPC[channel];
    return listeners.get(entry.kind === "state" ? entry.ready : channel)!(event, ...args);
  };
  return { deps, modules, listeners, call, shell, window, banners, authLinks, sentLinks };
}

/** Every fake dependency that records calls, across all modules. */
function recorded(deps: ReturnType<typeof setup>["deps"]): Mock[] {
  return Object.values(deps)
    .flatMap((group) => Object.values(group))
    .filter((value): value is Mock => vi.isMockFunction(value));
}

beforeEach(() => {
  capabilities = { ...UNSUPPORTED_NOTIFICATION_CAPABILITIES };
  context = { origin: CLOUD, localOrigin: LOCAL, customServerOrigin: null };
  mainFrame.url = `${CLOUD}/home`;
  contents.send.mockClear();
  contents.session.flushStorageData.mockClear();
});

describe("the main process's handler modules", () => {
  it("answer every channel of the contract exactly once", () => {
    const { modules } = setup();
    const owned = Object.values(modules).flatMap((map) => Object.keys(map));
    const answered = Object.entries(DESKTOP_IPC)
      .filter(([, entry]) => entry.kind !== "event")
      .map(([name]) => name);
    expect([...owned].sort()).toEqual([...answered].sort());
  });

  it("run nothing for a page outside the main window's top frame or the channel's policy", async () => {
    const { deps, call } = setup();
    const strangers: FakeEvent[] = [
      { sender: fakeSender(2), senderFrame: mainFrame },
      { sender: contents, senderFrame: { url: `${CLOUD}/home` } },
      { sender: contents, senderFrame: null },
    ];
    const channels = Object.keys(DESKTOP_IPC).filter(
      (name) => !name.startsWith("minddy:server-choice:") && DESKTOP_IPC[name as DesktopIpcChannel].kind !== "event",
    ) as DesktopIpcChannel[];
    for (const event of strangers) {
      for (const channel of channels) await call(channel, event, true);
    }
    // The bundled self-hosting page has the bridge, but only `window` channels.
    mainFrame.url = "minddy-app://welcome/";
    for (const channel of channels) {
      const entry = DESKTOP_IPC[channel];
      if (entry.kind !== "event" && entry.policy !== "window") await call(channel, page, true);
    }
    for (const fn of recorded(deps)) expect(fn).not.toHaveBeenCalled();
    expect(contents.send).not.toHaveBeenCalled();
  });

  it("answer a refused call with the contract's refusal", async () => {
    const { call } = setup();
    mainFrame.url = "https://evil.example.com/";
    expect(await call("minddy:local-runtime:restart")).toBe(false);
    expect(await call("minddy:push:register", page, { activate: true })).toBeNull();
    expect(await call("minddy:window-material:set", page, true)).toMatchObject({ supported: false, kind: "none" });
  });
});

describe("navigation", () => {
  it("lets out only what the navigation guard does, from any document in the window", () => {
    const { deps, call } = setup();
    mainFrame.url = "minddy-app://welcome/";
    call("minddy:open-external", page, "file:///etc/passwd");
    call("minddy:open-external", page, "https://github.com/mangue-dev/minddy");
    expect(deps.navigation.openExternal.mock.calls).toEqual([["https://github.com/mangue-dev/minddy"]]);
  });

  it("opens an agent app's new-conversation link and nothing else of that app", () => {
    const { deps, call } = setup();
    const link = buildAgentDeepLink("claude", "Implement MIN-42.")!;
    call("minddy:open-agent-app", page, "claude://claude.ai/settings");
    call("minddy:open-agent-app", page, link);
    expect(deps.navigation.openExternal.mock.calls).toEqual([[link]]);
  });

  it("holds a sign-in link until the current document subscribes, then sends it once (MIN-310)", () => {
    const { authLinks, call, sentLinks } = setup();
    const link = { kind: "code", code: "c", next: "/home" } as const;
    authLinks.receive(link);
    expect(sentLinks).toEqual([]);
    // Another window's document cannot take it.
    call("minddy:auth-link", { sender: fakeSender(2), senderFrame: mainFrame });
    expect(sentLinks).toEqual([]);
    call("minddy:auth-link", page);
    expect(sentLinks).toEqual([link]);
  });

  it("keeps the next link once the document unsubscribes", () => {
    const { authLinks, listeners, call, sentLinks } = setup();
    call("minddy:auth-link", page);
    listeners.get("minddy:auth-link-not-ready")!(page);
    authLinks.receive({ kind: "error", error: "access_denied", reason: "x" });
    expect(sentLinks).toEqual([]);
    call("minddy:auth-link", page);
    expect(sentLinks).toHaveLength(1);
  });
});

describe("the local instance", () => {
  function selectLocal() {
    context = { origin: LOCAL, localOrigin: LOCAL, customServerOrigin: LOCAL };
    mainFrame.url = `${LOCAL}/admin`;
  }

  it("restarts only for the local instance's page while it is the selected server", async () => {
    const { deps, call } = setup();
    mainFrame.url = `${LOCAL}/admin`;
    expect(await call("minddy:local-runtime:restart")).toBe(false);
    selectLocal();
    expect(await call("minddy:local-runtime:restart")).toBe(true);
    expect(deps.local.stopRuntime).toHaveBeenCalledTimes(1);
    expect(deps.local.startRuntime).toHaveBeenCalledWith("/clone");
    expect(deps.local.reloadWindow).toHaveBeenCalledTimes(1);
  });

  it("opens the logs only for the local instance's page while it is the selected server (MIN-1163)", async () => {
    const { deps, call } = setup();
    mainFrame.url = `${LOCAL}/login`;
    await call("minddy:local-runtime:open-log");
    expect(deps.local.openLog).not.toHaveBeenCalled();
    selectLocal();
    await call("minddy:local-runtime:open-log");
    expect(deps.local.openLog).toHaveBeenCalledOnce();
  });

  it("neither restarts nor signs in an instance this app did not start", async () => {
    const { deps, call } = setup();
    selectLocal();
    deps.local.ownsRuntime.mockReturnValue(false);
    expect(await call("minddy:local-runtime:restart")).toBe(false);
    expect(await call("minddy:local-account:session")).toBeNull();
    deps.local.runtimeRoot.mockReturnValue(null);
    expect(await call("minddy:local-account:session")).toBeNull();
    expect(deps.local.stopRuntime).not.toHaveBeenCalled();
    expect(deps.local.accountSession).not.toHaveBeenCalled();
  });

  it("sets the managed account's password only for the instance it started, and only a real one (MIN-857)", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:local-account:set-password", page, "Correct-horse-1")).toBe(false);
    selectLocal();
    expect(await call("minddy:local-account:set-password", page, "short")).toBe(false);
    expect(await call("minddy:local-account:set-password", page, 42)).toBe(false);
    expect(deps.local.setAccountPassword).not.toHaveBeenCalled();
    expect(await call("minddy:local-account:set-password", page, "Correct-horse-1")).toBe(true);
    expect(deps.local.setAccountPassword).toHaveBeenCalledWith("/clone", "Correct-horse-1");
    deps.local.ownsRuntime.mockReturnValue(false);
    expect(await call("minddy:local-account:set-password", page, "Correct-horse-1")).toBe(false);
    expect(deps.local.setAccountPassword).toHaveBeenCalledTimes(1);
  });

  it("returns the managed account's session for the instance it started", async () => {
    const { deps, call } = setup();
    selectLocal();
    expect(await call("minddy:local-account:session")).toEqual({ access_token: "a", refresh_token: "r" });
    expect(deps.local.accountSession).toHaveBeenCalledWith("/clone");
  });
});

describe("updates", () => {
  it("replays the update status and the Store's to the subscribing document only", () => {
    const { deps, call } = setup();
    call("minddy:update-status");
    expect(deps.update.replayUpdateStatus).toHaveBeenCalledWith(contents);
    call("minddy:windows-store-update-status");
    expect(contents.send).toHaveBeenCalledWith("minddy:windows-store-update-status", true);
  });

  it("opens the Store page only in the Store build", () => {
    const { deps, call } = setup();
    call("minddy:windows-store:open");
    expect(deps.update.openExternal).not.toHaveBeenCalled();
    updateHandlers<FakeEvent>({ ...deps.update, windowsStore: true })["minddy:windows-store:open"](page);
    expect(deps.update.openExternal).toHaveBeenCalledWith(WINDOWS_STORE_DEEP_LINK);
  });

  it("checks and installs on the page's request", () => {
    const { deps, call } = setup();
    call("minddy:update:check");
    call("minddy:install-update");
    expect(deps.update.checkForUpdates).toHaveBeenCalledTimes(1);
    expect(deps.update.requestInstall).toHaveBeenCalledTimes(1);
  });

  it("puts an update off on the page's request", () => {
    const { deps, call } = setup();
    call("minddy:update:dismiss", page, "skip");
    expect(deps.update.dismissUpdate).toHaveBeenCalledWith("skip");
  });
});

describe("notifications", () => {
  it("tells the server's page when the computer was last used", () => {
    const { call } = setup();
    expect(call("minddy:computer-use:get", page)).toEqual({ idleMs: 42_000, away: false });
  });

  it("sets the badge the platform has, with a whole non-negative count", () => {
    const { deps, call } = setup();
    call("minddy:set-badge", page, 3);
    expect(deps.notification.setDockBadge).not.toHaveBeenCalled();
    capabilities = { ...capabilities, badge: "dock" };
    call("minddy:set-badge", page, 4.9);
    call("minddy:set-badge", page, -3);
    call("minddy:set-badge", page, "12");
    expect(deps.notification.setDockBadge.mock.calls).toEqual([["4"], [""], [""]]);
    capabilities = { ...capabilities, badge: "windows" };
    call("minddy:set-badge", page, Number.POSITIVE_INFINITY);
    expect(deps.notification.setWindowsBadge).toHaveBeenCalledWith(0);
  });

  const payload = { id: "n1", title: "MIN-42", body: "Assigned to you", target: "/issues?issue=MIN-42" };

  it("shows a banner only where the system supports banners", () => {
    const { deps, call, banners } = setup();
    deps.notification.bannersSupported.mockReturnValue(false);
    call("minddy:notification:show", page, payload);
    expect(deps.notification.createBanner).not.toHaveBeenCalled();
    deps.notification.bannersSupported.mockReturnValue(true);
    call("minddy:notification:show", page, payload);
    call("minddy:notification:show", page, payload);
    call("minddy:notification:show", page, { id: "n2" });
    expect(banners).toHaveLength(2);
    expect(banners[0].show).toHaveBeenCalledTimes(1);
    // The same id again is a duplicate: created, never shown.
    expect(banners[1].show).not.toHaveBeenCalled();
  });

  it("opens the banner's route on click, unless the server changed since", () => {
    const { deps, call, banners, shell } = setup();
    call("minddy:notification:show", page, payload);
    banners[0].listeners.get("click")!();
    expect(deps.notification.revealTarget).toHaveBeenLastCalledWith(payload.target);

    call("minddy:notification:show", page, { ...payload, id: "n2" });
    shell.origin = "https://tickets.example.com";
    banners[1].listeners.get("click")!();
    expect(deps.notification.revealTarget).toHaveBeenLastCalledWith(null);
  });

  it("reports whether banners reach the screen", () => {
    const { deps, call, banners } = setup();
    call("minddy:notification:show", page, payload);
    banners[0].listeners.get("show")!();
    banners[0].listeners.get("failed")!();
    expect(deps.notification.setBannersAvailable.mock.calls).toEqual([[true], [false]]);
  });

  it("dismisses a banner by id", () => {
    const { call, banners } = setup();
    call("minddy:notification:show", page, payload);
    call("minddy:notification:dismiss", page, "n1");
    expect(banners[0].close).toHaveBeenCalledTimes(1);
  });

  it("clears the inbox pushes for the server's page (MIN-1424)", () => {
    const { deps, call } = setup();
    call("minddy:inbox:clear", page);
    expect(deps.notification.clearInbox).toHaveBeenCalledOnce();
  });

  it("still removes a banner that timed out into the Action Center, not one the person closed (MIN-1304)", () => {
    const { call, banners } = setup();
    for (const [index, reason] of ["timedOut", "userCanceled"].entries()) {
      call("minddy:notification:show", page, { ...payload, id: reason, target: null });
      banners[index].listeners.get("close")!({ reason });
      call("minddy:notification:dismiss", page, reason);
    }
    expect(banners.map(({ close }) => close.mock.calls.length)).toEqual([1, 0]);
  });

  it("changes the Linux background session only where there is one", () => {
    const { deps, call } = setup();
    expect(call("minddy:linux-background:set", page, true)).toBeNull();
    call("minddy:linux-background:changed");
    expect(deps.notification.setLinuxBackground).not.toHaveBeenCalled();
    expect(contents.send).not.toHaveBeenCalled();

    capabilities = { ...capabilities, backgroundSession: "linux" };
    expect(call("minddy:linux-background:set", page, "yes")).toBeNull();
    expect(call("minddy:linux-background:set", page, false)).toMatchObject({ enabled: true });
    expect(deps.notification.setLinuxBackground).toHaveBeenCalledWith(false);
    call("minddy:linux-background:changed");
    expect(contents.send).toHaveBeenCalledWith("minddy:linux-background:changed", {
      enabled: true,
      autostartInstalled: true,
      nativeBannersAvailable: true,
    });
  });
});

describe("native push", () => {
  it("registers nothing without a transport or the person's opt-in", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:push:register", page, { activate: true })).toBeNull();
    capabilities = { ...capabilities, backgroundTransport: "apns" };
    deps.push.pushAllowed.mockResolvedValue(false);
    expect(await call("minddy:push:register", page, { activate: "yes" })).toBeNull();
    expect(deps.push.allowPush).not.toHaveBeenCalled();
    expect(deps.push.registerApns).not.toHaveBeenCalled();
  });

  it("shares one APNs registration between mounts and retries after a failure", async () => {
    const { deps, call } = setup();
    capabilities = { ...capabilities, backgroundTransport: "apns" };
    const [first, second] = await Promise.all([
      call("minddy:push:register", page, { activate: true }),
      call("minddy:push:register", page, {}),
    ]);
    expect(first).toEqual({ transport: "apns", endpoint: "apns:token", installationId: "installation-1" });
    expect(second).toEqual(first);
    expect(deps.push.allowPush).toHaveBeenCalledTimes(1);
    expect(deps.push.registerApns).toHaveBeenCalledTimes(1);

    await call("minddy:push:unregister");
    expect(deps.push.disablePush).toHaveBeenCalledWith(deps.push.unregisterApns);
    expect(deps.push.unregisterApns).toHaveBeenCalledTimes(1);
    deps.push.registerApns.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await call("minddy:push:register", page, {})).toBeNull();
    expect(await call("minddy:push:register", page, {})).toMatchObject({ endpoint: "apns:token" });
    expect(deps.push.registerApns).toHaveBeenCalledTimes(3);
  });

  it("asks WNS again after a channel request that returned none", async () => {
    const { deps, call } = setup();
    capabilities = { ...capabilities, backgroundTransport: "wns" };
    deps.push.requestWnsChannel.mockResolvedValueOnce(null);
    expect(await call("minddy:push:register", page, {})).toBeNull();
    expect(await call("minddy:push:register", page, {})).toEqual({
      transport: "wns",
      endpoint: "https://wns.example/channel",
      installationId: "installation-1",
    });
    await call("minddy:push:unregister");
    expect(deps.push.unregisterWns).toHaveBeenCalledTimes(1);
  });

  it("opens the system's notification settings, never a page's URL", () => {
    const { deps, call } = setup();
    call("minddy:push:open-settings", page, "https://evil.example.com");
    capabilities = { ...capabilities, settings: "windows" };
    call("minddy:push:open-settings");
    capabilities = { ...capabilities, settings: "macos" };
    call("minddy:push:open-settings");
    expect(deps.push.openExternal.mock.calls).toEqual([
      ["ms-settings:notifications"],
      [expect.stringMatching(/^x-apple\.systempreferences:com\.apple\.Notifications-Settings/)],
    ]);
  });
});

describe("the window", () => {
  it("follows the page's theme, and tints the caption controls of an integrated frame", () => {
    const { deps, call, window, shell } = setup();
    call("minddy:window-chrome", page, "dark", false);
    expect(deps.window.nativeTheme.themeSource).toBe("dark");
    expect(window.setTitleBarOverlay).toHaveBeenCalledWith(expect.objectContaining({ symbolColor: "#eeeeee" }));
    // An older page sends no second argument and leaves the app's theme alone.
    call("minddy:window-chrome", page, "light");
    expect(deps.window.nativeTheme.themeSource).toBe("dark");
    call("minddy:window-chrome", page, "sepia", true);
    expect(deps.window.nativeTheme.themeSource).toBe("dark");

    shell.mainWindow = false;
    call("minddy:window-chrome", page, "light", true);
    expect(deps.window.nativeTheme.themeSource).toBe("dark");
    expect(window.setTitleBarOverlay).toHaveBeenCalledTimes(2);
  });

  it("leaves macOS caption controls to the system", () => {
    const { deps, window } = setup();
    windowHandlers<FakeEvent>({ ...deps.window, platform: "darwin" })["minddy:window-chrome"](page, "dark", false);
    expect(deps.window.nativeTheme.themeSource).toBe("dark");
    expect(window.setTitleBarOverlay).not.toHaveBeenCalled();
  });

  it("saves the material preference only when it changes, and answers with the window's material", () => {
    const { deps, call, shell } = setup();
    expect(call("minddy:window-material:set", page, true)).toEqual(MATERIAL);
    expect(deps.window.setMaterialEnabled).not.toHaveBeenCalled();
    shell.fullScreen = true;
    expect(call("minddy:window-material:set", page, false)).toEqual({ ...MATERIAL, kind: "none" });
    expect(deps.window.setMaterialEnabled).toHaveBeenCalledWith(false);
  });

  it("replays the material and the buttons to the subscribing document's window", () => {
    const { deps, call } = setup();
    deps.window.senderFullScreen.mockReturnValue(true);
    call("minddy:window-material-state");
    expect(deps.window.senderFullScreen).toHaveBeenCalledWith(contents);
    expect(contents.send).toHaveBeenCalledWith("minddy:window-material-state", { ...MATERIAL, kind: "none" });
    call("minddy:window-buttons-state");
    expect(contents.send).toHaveBeenCalledWith("minddy:window-buttons-state", true);
  });

  it("focuses the window and flushes the sender's storage for any document in it", () => {
    const { deps, call } = setup();
    mainFrame.url = "data:text/html,recovery";
    call("minddy:focus");
    call("minddy:storage:flush");
    expect(deps.window.focus).toHaveBeenCalledTimes(1);
    expect(contents.session.flushStorageData).toHaveBeenCalledTimes(1);
  });
});

describe("the code agent", () => {
  const SESSION = "aaaaaaaa-0000-4000-8000-000000000001";
  const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";

  it("links the folder picked in the native dialog and tells the page only its name", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:code:repo:choose", page, PROJECT)).toEqual({ status: "chosen", folderName: "minddy" });
    expect(deps.code.linkRepo).toHaveBeenCalledWith(PROJECT, "/work/minddy/src");
    expect(await call("minddy:code:repo:get", page, PROJECT)).toEqual({ folderName: "minddy" });
  });

  it("lists a folder's subfolders and links the repository of one opened in minddy's folder browser (MIN-1212)", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:code:folders:list", page, null)).toMatchObject({ status: "done", listing: { path: "/work" } });
    expect(deps.code.listFolders).toHaveBeenCalledWith(null);
    expect(await call("minddy:code:repo:link", page, PROJECT, "/work/minddy")).toEqual({ status: "chosen", folderName: "minddy" });
    expect(deps.code.linkRepo).toHaveBeenCalledWith(PROJECT, "/work/minddy");

    // A path that is not one, or a project that is not an id, never reaches the computer.
    expect(await call("minddy:code:folders:list", page, 42)).toEqual({ status: "failed", reason: "failed" });
    expect(await call("minddy:code:folders:list", page, "/work\u0000")).toEqual({ status: "failed", reason: "failed" });
    expect(await call("minddy:code:repo:link", page, "minddy", "/work/minddy")).toEqual({ status: "cancelled" });
    expect(await call("minddy:code:repo:link", page, PROJECT, "")).toEqual({ status: "cancelled" });
    expect(deps.code.listFolders).toHaveBeenCalledOnce();
    expect(deps.code.linkRepo).toHaveBeenCalledOnce();
  });

  it("keeps a session started from another server out of this one's reach (MIN-1275)", async () => {
    const { deps, call } = setup();
    deps.code.ownSession.mockReturnValue(false);
    const answer = { kind: "approval", decision: "allow" };
    expect(await call("minddy:code:live", page)).toEqual([]);
    expect(await call("minddy:code:start", page, { sessionId: SESSION, projectId: PROJECT, cli: "claude", nextSeq: 0 }))
      .toEqual({ ok: false, reason: "failed" });
    expect(await call("minddy:code:send", page, { sessionId: SESSION, text: "Go" })).toBe(false);
    expect(await call("minddy:code:respond", page, { sessionId: SESSION, requestId: "r1", answer })).toBe(false);
    expect(await call("minddy:code:interrupt", page, SESSION)).toBe(false);
    expect(await call("minddy:code:permission-mode", page, { sessionId: SESSION, mode: "bypassPermissions" })).toBe("refused");
    expect(await call("minddy:code:stop-command", page, { sessionId: SESSION, toolId: "dev" })).toBe(false);
    expect(await call("minddy:code:terminal", page, { sessionId: SESSION, projectId: PROJECT })).toBe("failed");
    expect(deps.code.openTerminal).not.toHaveBeenCalled();
    expect(await call("minddy:code:attach", page, { sessionId: SESSION, afterSeq: 0 })).toBeNull();
    await call("minddy:code:close", page, SESSION);
    expect(await call("minddy:code:delete-session", page, { sessionId: SESSION, cli: "claude", nativeSessionId: null })).toBe(false);
    for (const name of ["start", "send", "respond", "interrupt", "setPermissionMode", "stopCommand", "attach", "close", "deleteSession"] as const) {
      expect(deps.code[name]).not.toHaveBeenCalled();
    }
  });

  it("answers no page of a server reached over plain HTTP on the network (MIN-1275)", async () => {
    const { deps, call } = setup();
    const frame = { url: "http://192.168.1.50:3000/home" };
    context = { ...context, origin: "http://192.168.1.50:3000", customServerOrigin: "http://192.168.1.50:3000" };
    contents.mainFrame = frame;
    try {
      const local = { ...page, senderFrame: frame };
      expect(await call("minddy:code:live", local)).toEqual([]);
      expect(await call("minddy:code:repo:link", local, PROJECT, "/work/minddy")).toEqual({ status: "cancelled" });
      expect(deps.code.linkRepo).not.toHaveBeenCalled();
    } finally {
      contents.mainFrame = mainFrame;
    }
  });

  it("refuses a page's path, CLI or session id it does not know", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:code:repo:choose", page, "/etc")).toEqual({ status: "cancelled" });
    expect(await call("minddy:code:login", page, "bash")).toBeNull();
    expect(await call("minddy:code:start", page, { sessionId: SESSION, projectId: PROJECT, cli: "claude",
      nextSeq: 0, cwd: "/tmp" })).toEqual({ ok: false, reason: "unsupported" });
    expect(await call("minddy:code:start", page, { sessionId: "x", projectId: PROJECT, cli: "claude", nextSeq: 0 }))
      .toEqual({ ok: false, reason: "failed" });
    expect(await call("minddy:code:interrupt", page, "x")).toBe(false);
    expect(deps.code.start).toHaveBeenCalledOnce();
    expect(deps.code.start.mock.calls[0]).not.toContainEqual(expect.objectContaining({ cwd: "/tmp" }));
    expect(deps.code.linkRepo).not.toHaveBeenCalled();
    expect(deps.code.interrupt).not.toHaveBeenCalled();
  });

  it("adds an agent by its command only once the person accepts it in the app's dialog (MIN-1281)", async () => {
    const { deps, call } = setup();
    const input = { name: " Qwen ", agent: { command: "qwen", args: ["--acp"] } };
    expect(await call("minddy:code:agents:add", page, input)).toEqual({ status: "cancelled" });
    expect(deps.code.confirmAgent).toHaveBeenCalledWith("Qwen", { command: "qwen", args: ["--acp"] });
    expect(deps.code.addAgent).not.toHaveBeenCalled();
    deps.code.confirmAgent.mockResolvedValue(true);
    expect(await call("minddy:code:agents:add", page, input)).toEqual({ status: "added", id: "0123456789ab" });
    deps.code.agentFound.mockResolvedValue(false);
    expect(await call("minddy:code:agents:add", page, input)).toEqual({ status: "failed", reason: "not_found" });
    for (const agent of [{ command: "./qwen", args: [] }, { command: "qwen", args: "--acp" }, { command: "qwen\nrm", args: [] }]) {
      expect(await call("minddy:code:agents:add", page, { name: "Qwen", agent })).toEqual({ status: "failed", reason: "failed" });
    }
    expect(await call("minddy:code:accounts:add", page, { cli: "acp", name: "Qwen" })).toBeNull();
    expect(deps.code.addAgent).toHaveBeenCalledOnce();
    expect(deps.code.addAccount).not.toHaveBeenCalled();
  });

  it("lists the ACP agents to a page that knows them only (MIN-1281)", async () => {
    const { deps, call } = setup();
    const claude = { cli: "claude" as const, installed: true, version: "2.1.300", signedIn: true };
    const kimi = { cli: "kimi", installed: true, version: "2.12.0", signedIn: true };
    deps.code.detect.mockResolvedValue([claude, kimi] as never);
    expect(await call("minddy:code:clis", page)).toEqual([claude]);
    expect(await call("minddy:code:clis", page, false, true)).toEqual([claude, kimi]);
  });

  it("adds, renames and removes an account by its CLI and id only (MIN-1280)", async () => {
    const { deps, call } = setup();
    const accountId = "0123456789ab";
    expect(await call("minddy:code:accounts:add", page, { cli: "claude", name: " Work " })).toBe(accountId);
    expect(deps.code.addAccount).toHaveBeenCalledWith("claude", "Work");
    expect(await call("minddy:code:accounts:rename", page, { cli: "claude", accountId, name: "Client" })).toBe(true);
    expect(await call("minddy:code:accounts:remove", page, { cli: "claude", accountId })).toBe(true);
    for (const input of [{ cli: "bash", accountId }, { cli: "claude", accountId: "../../.claude" }, { cli: "claude" }, null]) {
      expect(await call("minddy:code:accounts:remove", page, input)).toBe(false);
    }
    expect(await call("minddy:code:accounts:add", page, { cli: "claude", name: " " })).toBeNull();
    expect(await call("minddy:code:login", page, "claude", "../x")).toBeNull();
    expect(deps.code.removeAccount).toHaveBeenCalledOnce();
    expect(deps.code.addAccount).toHaveBeenCalledOnce();
    expect(deps.code.login).not.toHaveBeenCalled();
  });

  it("lists the worktrees and removes them by id only, never by path", async () => {
    const { deps, call } = setup();
    const id = `${SESSION}/min-42-login`;
    expect(await call("minddy:code:worktrees:list", page, { size: "yes" })).toEqual([]);
    expect(deps.code.worktrees).toHaveBeenCalledWith(false);
    expect(await call("minddy:code:worktrees:remove", page, { ids: [id], force: true }))
      .toEqual([{ id, status: "removed" }]);
    expect(deps.code.removeWorktrees).toHaveBeenCalledWith({ ids: [id], force: true, unusedOnly: false });
    expect(await call("minddy:code:worktrees:remove", page, { ids: ["/repo/.minddy/worktrees/x"] })).toEqual([]);
    expect(deps.code.removeWorktrees).toHaveBeenCalledOnce();
  });

  it("deletes a CLI's session by its id only, never by path (MIN-1361)", async () => {
    const { deps, call } = setup();
    const deletion = { sessionId: SESSION, cli: "codex", nativeSessionId: "01a2b85a-1989-7d82-a69b-ba2dbf370868" };
    expect(await call("minddy:code:delete-session", page, deletion)).toBe(true);
    for (const refused of [{ nativeSessionId: "../../.ssh" }, { nativeSessionId: "--all" }, { cli: "bash" }, { sessionId: "x" }]) {
      expect(await call("minddy:code:delete-session", page, { ...deletion, ...refused })).toBe(false);
    }
    expect(deps.code.deleteSession).toHaveBeenCalledExactlyOnceWith(deletion);
  });

  it("opens a terminal in the folder it finds for a conversation, never in one the page names (MIN-1278)", async () => {
    const { deps, call } = setup();
    const input = { sessionId: SESSION, projectId: PROJECT, withoutFolder: false, sideChatOf: null };
    expect(await call("minddy:code:terminal", page, { ...input, folder: "/etc", command: "id" })).toBe("opened");
    expect(deps.code.sessionFolder).toHaveBeenCalledExactlyOnceWith(input);
    expect(deps.code.openTerminal).toHaveBeenCalledExactlyOnceWith("/work/minddy");

    for (const refused of [{ sessionId: "../x" }, { projectId: null }, { sideChatOf: "/etc" }]) {
      expect(await call("minddy:code:terminal", page, { ...input, ...refused })).toBe("failed");
    }
    deps.code.sessionFolder.mockReturnValueOnce(null);
    expect(await call("minddy:code:terminal", page, input)).toBe("no_folder");
    expect(deps.code.openTerminal).toHaveBeenCalledOnce();
    deps.code.openTerminal.mockResolvedValueOnce(false);
    expect(await call("minddy:code:terminal", page, input)).toBe("failed");
  });

  it("drives a session by its id only, and drops a malformed message, answer or attach", async () => {
    const { deps, call } = setup();
    expect(await call("minddy:code:send", page, { sessionId: SESSION, text: "Run the tests" })).toBe(true);
    expect(deps.code.send).toHaveBeenCalledWith(expect.objectContaining({ sessionId: SESSION, text: "Run the tests" }));
    expect(await call("minddy:code:send", page, { sessionId: SESSION, text: "   " })).toBe(false);
    expect(await call("minddy:code:send", page, { sessionId: "../x", text: "Go" })).toBe(false);
    expect(deps.code.send).toHaveBeenCalledOnce();

    const answer = { kind: "approval", decision: "allow" };
    expect(await call("minddy:code:respond", page, { sessionId: SESSION, requestId: "r1", answer })).toBe(true);
    expect(await call("minddy:code:respond", page, { sessionId: SESSION, requestId: "r1",
      answer: { kind: "approval", decision: "always" } })).toBe(false);
    expect(deps.code.respond).toHaveBeenCalledOnce();

    expect(await call("minddy:code:permission-mode", page, { sessionId: SESSION, mode: "default" })).toBe("applied");
    expect(await call("minddy:code:permission-mode", page, { sessionId: SESSION, mode: 3 })).toBe("refused");
    expect(deps.code.setPermissionMode).toHaveBeenCalledExactlyOnceWith({ sessionId: SESSION, mode: "default" });

    expect(await call("minddy:code:stop-command", page, { sessionId: SESSION, toolId: "dev" })).toBe(true);
    expect(await call("minddy:code:stop-command", page, { sessionId: SESSION })).toBe(false);
    expect(deps.code.stopCommand).toHaveBeenCalledExactlyOnceWith({ sessionId: SESSION, toolId: "dev" });

    expect(await call("minddy:code:attach", page, { sessionId: SESSION, afterSeq: 12 })).toBeNull();
    expect(deps.code.attach).toHaveBeenCalledWith(SESSION, 12);
    expect(await call("minddy:code:attach", page, { sessionId: SESSION, afterSeq: 1.5 })).toBeNull();
    expect(deps.code.attach).toHaveBeenCalledOnce();

    await call("minddy:code:close", page, "not-a-session");
    expect(deps.code.close).not.toHaveBeenCalled();
    await call("minddy:code:close", page, SESSION);
    expect(deps.code.close).toHaveBeenCalledWith(SESSION);
  });

  it("lists the running sessions for a page that has just loaded", async () => {
    const { call } = setup();
    expect(await call("minddy:code:live", page)).toEqual([SESSION]);
  });

  it("tells the page this installation's id", async () => {
    const { call } = setup();
    expect(await call("minddy:code:device", page)).toBe("cccccccc-0000-4000-8000-000000000001");
  });

  it("checks the CLIs again only when asked", async () => {
    const { deps, call } = setup();
    await call("minddy:code:clis", page);
    await call("minddy:code:clis", page, true);
    expect(deps.code.detect.mock.calls).toEqual([[false], [true]]);
  });
});
