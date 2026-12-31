// @vitest-environment jsdom
import { createCipheriv, randomBytes } from "node:crypto";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CodeEventMessage } from "./code-agent/desktop";
import type { CodeEvent } from "./code-agent/events";
import type { CodeSession } from "./code-agent/sessions";
import CodeSessionKeeper from "@/components/code-agent/code-session-keeper";
import { CODE_COMMANDS_KEY } from "@/lib/query-keys";
import type { DesktopCodeBridge } from "./desktop/bridge";
import { codeRecordersFor, codeSessionQuery, useCodeSession, type CodeSessionController } from "./use-code-session";
import { HttpResponseError } from "./backend-availability";
import { clearCodeQueue, queueCodeMessage } from "./code-agent/message-queue";
import { useSeeCodeSession } from "./code-agent/code-activity";
import { emitCodeLive } from "./code-agent/live-signals";
import { codeLiveAad, type CodeLiveItem } from "./code-agent/live-text";

const h = vi.hoisted(() => ({
  desktop: null as null | Record<string, unknown>,
  capabilities: null as unknown,
  fetch: vi.fn(),
  append: vi.fn(async (_id: string, events: unknown[]) => events.length),
  update: vi.fn(),
  activity: vi.fn(async () => [] as unknown[]),
  notice: vi.fn(),
  working: vi.fn(async (_deviceId: string) => [] as unknown[]),
  bridge: null as null | Record<string, ReturnType<typeof vi.fn>>,
  userId: "owner",
  metadata: {} as Record<string, unknown>,
  listener: null as null | ((message: CodeEventMessage) => void),
  devices: vi.fn(async () => [] as unknown[]),
  command: vi.fn(),
  wait: vi.fn(),
  heartbeat: vi.fn(async () => {}),
  claim: vi.fn(async () => ({ commands: [] as unknown[], requests: [] as unknown[] })),
  answer: vi.fn(async () => {}),
  finish: vi.fn(async () => {}),
  liveKey: vi.fn(async () => null as null | { version: number; key: string }),
}));

vi.mock("./code-sessions-api", async (original) => ({
  isCodeSessionLost: (await original<typeof import("./code-sessions-api")>()).isCodeSessionLost,
  codeSessionQueryKey: (id: string) => ["code-session", id],
  fetchCodeSessionSince: h.fetch,
  appendCodeEventsApi: h.append,
  updateCodeSessionApi: h.update,
  fetchWorkingCodeSessions: h.working,
  fetchCodeActivity: h.activity,
  fetchCodeNotice: h.notice,
  markCodeSessionReadApi: vi.fn(async () => {}),
  fetchCodeDevices: h.devices,
  sendCodeCommandApi: h.command,
  waitForCodeCommandApi: h.wait,
  CodeDeviceOfflineError: class extends Error {},
  sendCodeHeartbeatApi: h.heartbeat,
  leaveCodeDeviceApi: vi.fn(),
  claimCodeCommandsApi: h.claim,
  answerCodeMachineRequestApi: h.answer,
  finishCodeCommandApi: h.finish,
  publishCodeLiveApi: vi.fn(async () => "sent"),
  fetchCodeLiveKeyApi: h.liveKey,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("./desktop/bridge", () => ({ getDesktopBridge: () => h.desktop }));
vi.mock("./auth-context", () => ({ useAuthOptional: () => ({ user: { id: h.userId, user_metadata: h.metadata } }) }));
vi.mock("./code-agent/use-code-desktop", async (original) => ({
  ...await original<typeof import("./code-agent/use-code-desktop")>(), useCodeBridge: () => h.bridge,
  useCodeCapabilities: () => h.capabilities,
}));

const at = (seq: number) => new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString();
const SESSION: CodeSession = {
  id: "s1", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: null, issueRef: null, pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], pinnedAt: null, unread: false, origin: "free", cli: "claude", cliVersion: null,
  nativeSessionId: "native-1", deviceId: "device-1", deviceUserId: "owner-1", title: null, branch: null, model: "opus", effort: "high",
  fastMode: false, permissionMode: null, accountId: null, turnKind: null, status: "idle", heartbeatAt: null, createdAt: at(0), updatedAt: at(0),
  owner: { id: "owner", name: "Camille", avatarSeed: null },
};
const saved: CodeEvent[] = [
  { seq: 0, at: at(0), type: "user_message", text: "Hi" },
  { seq: 1, at: at(1), type: "turn_started", turnId: "t1" },
  { seq: 2, at: at(2), type: "turn_finished", turnId: "t1", reason: "done" },
];

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
let current: CodeSessionController;

function Probe() {
  current = useCodeSession("s1");
  return null;
}

async function mount() {
  await act(async () => root.render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>));
  await act(async () => {});
}

beforeEach(() => {
  vi.clearAllMocks();
  h.capabilities = null;
  window.localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  h.userId = "owner";
  h.metadata = {};
  h.listener = null;
  h.fetch.mockResolvedValue({ session: SESSION, events: saved });
  // Like the server, each change dates the session after the copy read before it.
  let changes = 0;
  h.update.mockImplementation(async (_id: string, patch: Partial<CodeSession>) => ({
    ...SESSION, ...patch, updatedAt: at(++changes),
  }));
  h.desktop = null;
  h.devices.mockResolvedValue([]);
  h.activity.mockResolvedValue([]);
  h.command.mockImplementation(async () => ({ id: "c1", status: "pending", reason: null }));
  h.wait.mockImplementation(async () => ({ id: "c1", status: "done", reason: null }));
  // Like the preload's, the bridge has several subscribers: the recorder and the usage publisher.
  const listeners = new Set<(message: CodeEventMessage) => void>();
  h.bridge = {
    deviceId: vi.fn(async () => "device-1"),
    capabilities: vi.fn(async () => null),
    onEvent: vi.fn((listener: (message: CodeEventMessage) => void) => {
      listeners.add(listener);
      h.listener = (message) => listeners.forEach((each) => each(message));
      return () => void listeners.delete(listener);
    }),
    live: vi.fn(async () => [] as string[]),
    close: vi.fn(async () => {}),
    attach: vi.fn(async () => ({ running: true, events: [
      { seq: 3, at: at(3), type: "user_message", text: "Again" },
      { seq: 4, at: at(4), type: "turn_started", turnId: "t2", permissionMode: "acceptEdits" },
      { seq: 5, at: at(5), type: "text_delta", messageId: "m", delta: "Wor" },
    ] })),
    start: vi.fn(async () => ({ ok: true, capabilities: { models: [], defaultModel: null, interrupt: true, resume: true,
      questions: true, approvals: true, subagents: true, workflows: false } })),
    send: vi.fn(async () => true),
    interrupt: vi.fn(async () => true),
    respond: vi.fn(async () => true),
  };
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("useCodeSession", () => {
  it("replays what the desktop holds after the last saved event and saves it", async () => {
    await mount();
    expect(h.bridge?.attach).toHaveBeenCalledWith("s1", 2);
    expect(current.readOnly).toBeNull();
    expect(current.runsHere).toBe(true);
    expect(current.busy).toBe(true);
    expect(current.events.map((event) => event.seq)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(h.update).toHaveBeenCalledWith("s1", { permissionMode: "acceptEdits", status: "running", heartbeat: true });

    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: at(6), type: "text", messageId: "m", text: "Working" },
      { seq: 7, at: at(7), type: "session", nativeSessionId: "native-2" },
      { seq: 8, at: at(8), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    await act(async () => {});
    // The turn's end saves at once; the live delta never leaves the desktop.
    expect(h.append).toHaveBeenCalledWith("s1", expect.arrayContaining([expect.objectContaining({ seq: 3 })]));
    const sent = h.append.mock.calls.flatMap(([, events]) => events as CodeEvent[]);
    expect(sent.map((event) => event.seq)).toEqual([3, 4, 6, 7, 8]);
    expect(h.update).toHaveBeenLastCalledWith("s1", { nativeSessionId: "native-2", status: "idle" });
    expect(current.busy).toBe(false);
  });

  it("keeps reading only what is new under a page that observes the conversation too (MIN-1316)", async () => {
    // Like the Agents page's header: rendered around the chat, its options are set last.
    function Page() {
      useQuery({ ...codeSessionQuery(useQueryClient(), "s1"), enabled: false });
      return <Probe />;
    }
    await act(async () => root.render(<QueryClientProvider client={client}><Page /></QueryClientProvider>));
    await act(async () => {});
    h.fetch.mockClear();
    await act(async () => client.invalidateQueries({ queryKey: ["code-session", "s1"] }));
    expect(h.fetch.mock.calls).toEqual([["s1", 2]]);
  });

  it("holds a recorder already running before the saved copy is read (MIN-1316)", async () => {
    await codeRecordersFor(h.bridge as unknown as DesktopCodeBridge).adopt({ session: SESSION, events: saved });
    h.fetch.mockReturnValue(new Promise(() => {}));
    await mount();
    expect(current.busy).toBe(true);
    // The CLI stops: a recorder nobody holds would go, and the conversation with it.
    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: at(6), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    await act(async () => h.listener?.({ sessionId: "s1", events: [], ended: true }));
    expect(current.events.at(-1)).toMatchObject({ seq: 6 });
    expect(current.busy).toBe(false);
  });

  it("starts the CLI again from the saved session before sending", async () => {
    h.bridge!.attach.mockResolvedValue(null);
    await mount();
    await act(async () => {
      await current.send("Continue");
    });
    expect(h.bridge?.start).toHaveBeenCalledWith({
      sessionId: "s1", projectId: "p1", cli: "claude", model: "opus", effort: "high", resumeId: "native-1", nextSeq: 3,
      workspace: { kind: "free", issueId: null, branch: "minddy-s1" }, fast: false,
    });
    expect(h.bridge?.send).toHaveBeenCalledWith({ sessionId: "s1", text: "Continue", model: "opus", effort: "high",
      permissionMode: null, fast: false });
  });

  it("saves a permission mode on the session, and sends the next message with it", async () => {
    h.bridge!.attach.mockResolvedValue(null);
    h.capabilities = { models: [], defaultModel: null, interrupt: true, resume: true,
      questions: true, approvals: true, subagents: true, workflows: false,
      permissionModes: [{ id: "default", kind: "ask" }, { id: "acceptEdits", kind: "auto" }] };
    await mount();
    await act(async () => {
      await current.changePermissionMode("acceptEdits");
    });
    expect(h.update).toHaveBeenCalledWith("s1", { permissionMode: "acceptEdits" });
    expect(current.session?.permissionMode).toBe("acceptEdits");
    // The next conversation, with whichever CLI, starts in the same kind of mode.
    expect(window.localStorage.getItem("minddy.code-agent.permission")).toBe("auto");
    // The server holds it now; starting the CLI reads the session again.
    h.fetch.mockResolvedValue({ session: { ...SESSION, permissionMode: "acceptEdits" }, events: saved });
    await act(async () => {
      await current.send("Continue");
    });
    expect(h.bridge?.send).toHaveBeenCalledWith(expect.objectContaining({ text: "Continue", permissionMode: "acceptEdits" }));
  });

  describe("a permission mode picked while a turn runs (MIN-1317)", () => {
    const MODES = { models: [], defaultModel: null, interrupt: true, resume: true, questions: true, approvals: true,
      subagents: true, workflows: false, livePermissionMode: true,
      permissionModes: [{ id: "default", kind: "ask" }, { id: "bypassPermissions", kind: "full_access" }] };
    const pick = (mode: string) => act(async () => {
      await current.changePermissionMode(mode);
    });

    it("goes to the CLI at once and is saved", async () => {
      h.capabilities = MODES;
      h.bridge!.setPermissionMode = vi.fn(async () => "applied");
      await mount();
      expect(current.livePermissionMode).toBe(true);
      await pick("bypassPermissions");
      expect(h.bridge!.setPermissionMode).toHaveBeenCalledWith({ sessionId: "s1", mode: "bypassPermissions" });
      expect(h.update).toHaveBeenCalledWith("s1", { permissionMode: "bypassPermissions" });
      expect(current.session?.permissionMode).toBe("bypassPermissions");
    });

    it("is put back, and never saved, when the CLI refuses it", async () => {
      h.capabilities = MODES;
      h.bridge!.setPermissionMode = vi.fn(async () => "refused");
      await mount();
      await pick("bypassPermissions");
      // The mode the running turn reported.
      expect(current.session?.permissionMode).toBe("acceptEdits");
      expect(h.update).not.toHaveBeenCalledWith("s1", { permissionMode: "bypassPermissions" });
      expect(window.localStorage.getItem("minddy.code-agent.permission")).toBeNull();
    });

    it("survives a saved copy read before it, and follows one that is as recent or newer (MIN-1322)", async () => {
      await mount();
      const reads = async (session: Partial<CodeSession>, events: CodeEvent[] = []) => {
        h.fetch.mockResolvedValue({ session: { ...SESSION, ...session }, events });
        await act(async () => client.invalidateQueries({ queryKey: ["code-session", "s1"] }));
        // The query cache notifies its observers on the next task.
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      };
      const reported = current.session!.updatedAt;
      expect(Date.parse(reported)).toBeGreaterThan(Date.parse(SESSION.updatedAt));

      await reads({}, [{ seq: 6, at: at(6), type: "text", messageId: "m", text: "Working" }]);
      expect(current.session?.permissionMode).toBe("acceptEdits");
      expect(current.events.map((event) => event.seq)).toContain(6);

      // A pin leaves the date as it was; the database writes it in its own format.
      await reads({ permissionMode: "acceptEdits", pinnedAt: at(7), updatedAt: reported.replace("Z", "+00:00") });
      expect(current.session?.pinnedAt).toBe(at(7));

      await reads({ permissionMode: "default", updatedAt: at(30) });
      expect(current.session?.permissionMode).toBe("default");
    });

    it("waits for the next turn on a CLI or an app that takes none mid-turn", async () => {
      h.capabilities = { ...MODES, livePermissionMode: undefined };
      await mount();
      expect(current.livePermissionMode).toBe(false);
      await pick("bypassPermissions");
      expect(h.update).toHaveBeenCalledWith("s1", { permissionMode: "bypassPermissions" });
    });
  });

  it("follows another member's session read-only, reading events after the last one on each broadcast", async () => {
    h.userId = "someone-else";
    await mount();
    expect(current.readOnly).toBe("other_member");
    expect(h.bridge?.attach).not.toHaveBeenCalled();
    await act(async () => {
      await current.send("Hijack");
    });
    expect(h.bridge?.send).not.toHaveBeenCalled();

    h.fetch.mockResolvedValue({ session: { ...SESSION, status: "running" }, events: [
      { seq: 3, at: at(3), type: "user_message", text: "Again" },
    ] });
    await act(async () => client.invalidateQueries({ queryKey: ["code-session", "s1"] }));
    // The query cache notifies its observers on the next task.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(h.fetch).toHaveBeenLastCalledWith("s1", 2);
    expect(current.events.map((event) => event.seq)).toEqual([0, 1, 2, 3]);
    expect(h.append).not.toHaveBeenCalled();
  });

  it("reads a session whose computer is offline, and says so", async () => {
    h.bridge!.deviceId.mockResolvedValue("device-2");
    await mount();
    expect(current.readOnly).toBe("device_offline");
    expect(current.remote).toBe(false);
    expect(h.bridge?.attach).not.toHaveBeenCalled();
    await act(async () => {
      expect(await current.send("Hello")).toBe(false);
    });
    expect(h.command).not.toHaveBeenCalled();
  });

  describe("from another device of its owner, while its computer is online", () => {
    const online = { id: "device-1", name: "MacBook", clis: ["claude"], seenAt: new Date().toISOString(), capabilities: {
      claude: { models: [{ id: "opus", label: "Opus", efforts: ["high"] }], defaultModel: "opus", interrupt: true,
        resume: true, questions: true, approvals: true, subagents: true, workflows: false },
    } };
    beforeEach(() => {
      h.bridge = null;
      h.devices.mockResolvedValue([online]);
    });
    /** The machines are read once the session says whose it is. */
    const open = async () => {
      await mount();
      await vi.waitFor(async () => {
        await act(async () => {});
        expect(current.session).not.toBeNull();
        expect(current.checking).toBe(false);
      });
    };

    it("shows the text being written as it comes, until the saved text replaces it (MIN-1213)", async () => {
      const key = randomBytes(32);
      h.liveKey.mockResolvedValue({ version: 1, key: key.toString("base64url") });
      const seal = (items: CodeLiveItem[], owner = "owner") => {
        const iv = randomBytes(12);
        const cipher = createCipheriv("aes-256-gcm", key, iv);
        cipher.setAAD(Buffer.from(codeLiveAad("s1", owner, 1)));
        const data = Buffer.concat([cipher.update(JSON.stringify({ items })), cipher.final(), cipher.getAuthTag()]);
        return { v: 1, sessionId: "s1", keyVersion: 1, iv: iv.toString("base64url"), data: data.toString("base64url") };
      };
      const item = (start: number, text: string): CodeLiveItem => ({ messageId: "m", seq: 4, at: at(4), start, text });
      const lastText = () => current.events.filter((event) => event.type === "text_delta" || event.type === "text").at(-1);
      await open();

      await act(async () => emitCodeLive(seal([item(0, "Wri")])));
      await vi.waitFor(() => expect(lastText()).toMatchObject({ type: "text_delta", messageId: "m", delta: "Wri" }));
      await act(async () => emitCodeLive(seal([item(3, "ting")])));
      await vi.waitFor(() => expect(lastText()).toMatchObject({ delta: "Writing" }));
      expect(h.liveKey).toHaveBeenCalledOnce();

      // A batch sealed for someone else does not open, and changes nothing.
      await act(async () => emitCodeLive(seal([item(0, "Not yours")], "intruder")));
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(lastText()).toMatchObject({ delta: "Writing" });

      h.fetch.mockResolvedValue({ session: SESSION, events: [...saved,
        { seq: 5, at: at(5), type: "text", messageId: "m", text: "Writing done." }] });
      await act(async () => client.invalidateQueries({ queryKey: ["code-session", "s1"] }));
      await vi.waitFor(() => expect(lastText()).toMatchObject({ type: "text", text: "Writing done." }));
      expect(current.events.some((event) => event.type === "text_delta")).toBe(false);
    });

    it("drives it through commands, with the session's model and that computer's model list", async () => {
      await open();
      expect(current.readOnly).toBeNull();
      expect(current.remote).toBe(true);
      expect(current.runsHere).toBe(false);
      expect(current.deviceName).toBe("MacBook");
      expect(current.serverPages).toBe(false);
      expect(current.capabilities?.models.map((model) => model.id)).toEqual(["opus"]);
      await act(async () => {
        expect(await current.send("Continue", [], { afterTurn: true })).toBe(true);
      });
      expect(h.command).toHaveBeenCalledWith("s1", { kind: "send", text: "Continue", model: "opus", effort: "high",
        permissionMode: null, fastMode: false, afterTurn: true });
      expect(h.wait).toHaveBeenCalledWith("c1", expect.anything());
      await act(async () => {
        await current.interrupt();
        await current.respond("q1", { kind: "approval", decision: "allow" });
      });
      expect(h.command).toHaveBeenCalledWith("s1", { kind: "interrupt" });
      expect(h.command).toHaveBeenCalledWith("s1", { kind: "respond", requestId: "q1",
        answer: { kind: "approval", decision: "allow" } });
    });

    it("says that computer clones the repository, until the message went through (MIN-1344)", async () => {
      let finish: (state: unknown) => void = () => {};
      let report: (cloning: boolean) => void = () => {};
      h.wait.mockImplementationOnce((_id: string, options: { onCloning: (cloning: boolean) => void }) => {
        report = options.onCloning;
        return new Promise((resolve) => { finish = resolve; });
      });
      await open();
      let sent: Promise<boolean> | undefined;
      await act(async () => { sent = current.send("Continue"); });
      expect(current.cloning).toBe(false);
      await act(async () => report(true));
      expect(current.cloning).toBe(true);
      await act(async () => {
        finish({ id: "c1", status: "failed", reason: "clone_failed" });
        expect(await sent).toBe(false);
      });
      expect(current.cloning).toBe(false);
      expect(current.startProblem).toEqual({ reason: "clone_failed" });
    });

    it("stops a background command of an idle session, while that computer is heard from (MIN-1334)", async () => {
      const left = [...saved, { seq: 3, at: at(3), type: "background_command", toolId: "dev", state: "running" }];
      h.fetch.mockResolvedValue({ session: { ...SESSION, status: "idle", heartbeatAt: new Date().toISOString() }, events: left });
      const [device] = await h.devices() as Array<Record<string, unknown>>;
      await open();
      expect(current.busy).toBe(false);
      expect(current.backgroundCommands.get("dev")?.state).toBe("running");
      // An app that predates it says nothing of it.
      expect(current.stopCommand).toBeNull();

      h.devices.mockResolvedValue([{ ...device, capabilities: { claude: { models: [], stopCommand: true } } }]);
      await act(async () => client.invalidateQueries());
      await vi.waitFor(() => expect(current.stopCommand).not.toBeNull());
      h.wait.mockResolvedValueOnce({ id: "c1", status: "failed", reason: "not_running" });
      await act(async () => {
        expect(await current.stopCommand!("dev")).toBe(false);
        expect(await current.stopCommand!("dev")).toBe(true);
      });
      expect(h.command).toHaveBeenCalledWith("s1", { kind: "stop_command", toolId: "dev" });
      expect(current.startProblem).toBeNull();
    });

    it("changes the permission mode of its running turn, once that computer says it holds (MIN-1317)", async () => {
      const modes = (livePermissionMode: boolean) => ({ models: [], permissionModes: [{ id: "default", kind: "ask" }], livePermissionMode });
      const now = new Date().toISOString();
      h.fetch.mockResolvedValue({ session: { ...SESSION, status: "running", heartbeatAt: now, permissionMode: "bypassPermissions" },
        events: [...saved, { seq: 3, at: now, type: "turn_started", turnId: "t2" }] });
      h.update.mockImplementation(async (_id: string, patch: Partial<CodeSession>) =>
        ({ ...SESSION, status: "running", heartbeatAt: now, ...patch }));
      const [device] = await h.devices() as Array<Record<string, unknown>>;
      h.devices.mockResolvedValue([{ ...device, capabilities: { claude: modes(true) } }]);
      await open();
      expect(current.busy).toBe(true);
      expect(current.livePermissionMode).toBe(true);
      let finish!: (state: unknown) => void;
      h.wait.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
      let change!: Promise<void>;
      await act(async () => {
        change = current.changePermissionMode("default");
      });
      expect(h.command).toHaveBeenCalledWith("s1", { kind: "permission_mode", mode: "default" });
      expect(current.session?.permissionMode).toBe("default");
      expect(h.update).not.toHaveBeenCalled();
      await act(async () => {
        finish({ id: "c1", status: "failed", reason: "failed" });
        await change;
      });
      // Refused: the mode the turn runs in shows again, and the CLI's own words say why.
      expect(current.session?.permissionMode).toBe("bypassPermissions");
      expect(h.update).not.toHaveBeenCalled();
      expect(current.startProblem).toBeNull();

      await act(async () => current.changePermissionMode("default"));
      expect(h.update).toHaveBeenCalledWith("s1", { permissionMode: "default" });

      // Two picks in a row: the second waits for the first, so the last one picked is the last one saved.
      h.update.mockClear();
      h.command.mockClear();
      h.wait.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
      let last!: Promise<void>;
      await act(async () => {
        void current.changePermissionMode("bypassPermissions");
        last = current.changePermissionMode("default");
      });
      expect(current.session?.permissionMode).toBe("default");
      expect(h.command).toHaveBeenCalledTimes(1);
      await act(async () => {
        finish({ id: "c1", status: "done", reason: null });
        await last;
      });
      expect(h.update.mock.calls.map(([, patch]) => patch)).toEqual([
        { permissionMode: "bypassPermissions" }, { permissionMode: "default" }]);
    });

    it("sends its running turn full access when only that mode holds at once (MIN-1360)", async () => {
      const now = new Date().toISOString();
      h.fetch.mockResolvedValue({ session: { ...SESSION, status: "running", heartbeatAt: now, permissionMode: "default" },
        events: [...saved, { seq: 3, at: now, type: "turn_started", turnId: "t2" }] });
      h.update.mockImplementation(async (_id: string, patch: Partial<CodeSession>) =>
        ({ ...SESSION, status: "running", heartbeatAt: now, ...patch }));
      const [device] = await h.devices() as Array<Record<string, unknown>>;
      h.devices.mockResolvedValue([{ ...device, capabilities: { claude: { models: [], liveFullAccess: true,
        permissionModes: [{ id: "default", kind: "ask" }, { id: "bypassPermissions", kind: "full_access" }] } } }]);
      await open();
      expect(current.livePermissionMode).toBe(false);
      await act(async () => current.changePermissionMode("bypassPermissions"));
      expect(h.command).toHaveBeenLastCalledWith("s1", { kind: "permission_mode", mode: "bypassPermissions" });
      expect(current.livePermissionMode).toBe(true);
      // That computer has to stop allowing the turn's requests, although the mode itself waits.
      await act(async () => current.changePermissionMode("default"));
      expect(h.command).toHaveBeenLastCalledWith("s1", { kind: "permission_mode", mode: "default" });
      expect(current.livePermissionMode).toBe(false);
    });

    it("stays working from the send until the turn the other computer saved starts (MIN-1212)", async () => {
      let ran!: () => void;
      h.wait.mockImplementation(() => new Promise((resolve) => {
        ran = () => resolve({ id: "c1", status: "done", reason: null });
      }));
      await open();
      expect(current.busy).toBe(false);
      let sent!: Promise<boolean>;
      act(() => {
        sent = current.send("Open Steam");
      });
      await act(async () => {});
      expect(current.busy).toBe(true);
      // The other computer ran it and saved the echo, not yet the turn it starts.
      const echoed = [...saved, { seq: 3, at: at(3), type: "user_message", text: "Open Steam" } as CodeEvent];
      client.setQueryData(["code-session", "s1"], { session: { ...SESSION, updatedAt: new Date().toISOString() }, events: echoed });
      await act(async () => {
        ran();
        await sent;
      });
      expect(current.busy).toBe(true);
      client.setQueryData(["code-session", "s1"], {
        session: { ...SESSION, status: "running", updatedAt: new Date().toISOString() },
        events: [...echoed, { seq: 4, at: at(4), type: "turn_started", turnId: "t2" } as CodeEvent],
      });
      await act(async () => {});
      expect(current.busy).toBe(true);
    });

    it("shows why a command failed", async () => {
      h.wait.mockResolvedValue({ id: "c1", status: "failed", reason: "not_running" });
      await open();
      await act(async () => {
        expect(await current.respond("q1", { kind: "approval", decision: "deny" })).toBe(false);
      });
      expect(current.startProblem).toEqual({ reason: "not_running" });

      // Answered again, the reason of the first try goes (MIN-1347).
      h.wait.mockResolvedValue({ id: "c1", status: "done", reason: null });
      await act(async () => {
        expect(await current.respond("q1", { kind: "approval", decision: "deny" })).toBe(true);
      });
      expect(current.startProblem).toBeNull();
    });

    it("saves a model change on the session, which that computer reads before the next turn", async () => {
      await open();
      await act(async () => {
        await current.changeModel("haiku", "low");
      });
      expect(h.update).toHaveBeenCalledWith("s1", { model: "haiku", effort: "low" });
      expect(current.session?.model).toBe("haiku");
    });

    describe("another account of its CLI (MIN-1280)", () => {
      const WORK = "aaaaaaaaaaaa";
      const withAccounts = (switchAccount: boolean) => ({ ...online, accounts: { claude: [{ id: null, name: null }, { id: WORK, name: "Work" }] },
        capabilities: { claude: { ...online.capabilities.claude, switchAccount } } });

      it("is saved before the next message leaves, which does not when it could not be", async () => {
        h.devices.mockResolvedValue([withAccounts(true)]);
        await open();
        expect(current.accounts.map((account) => account.id)).toEqual([null, WORK]);
        let save!: (session: CodeSession) => void;
        h.update.mockImplementationOnce(() => new Promise((resolve) => { save = resolve; }));
        let sent!: Promise<boolean>;
        await act(async () => {
          void current.changeAccount?.(WORK);
          sent = current.send("Go on", []);
        });
        expect(h.update).toHaveBeenCalledWith("s1", { accountId: WORK });
        expect(h.command).not.toHaveBeenCalled();
        await act(async () => {
          save({ ...SESSION, accountId: WORK, updatedAt: at(9) });
          expect(await sent).toBe(true);
        });
        expect(h.command).toHaveBeenCalledOnce();

        h.command.mockClear();
        h.update.mockRejectedValueOnce(new Error("offline"));
        await act(async () => {
          void current.changeAccount?.(null);
          expect(await current.send("Go on", [])).toBe(false);
        });
        expect(h.command).not.toHaveBeenCalled();
        expect(current.startProblem).toEqual({ reason: "failed" });
      });

      it("is not offered once the CLI could not go on with it", async () => {
        h.devices.mockResolvedValue([withAccounts(false)]);
        await open();
        expect(current.accounts).toHaveLength(2);
        expect(current.changeAccount).toBeNull();
      });
    });

    it("falls back to reading once that computer goes silent", async () => {
      h.devices.mockResolvedValue([{ ...online, seenAt: new Date(Date.now() - 10 * 60_000).toISOString() }]);
      await open();
      expect(current.remote).toBe(false);
      expect(current.readOnly).toBe("device_offline");
      // What its CLI last declared still names the model (MIN-1262).
      expect(current.capabilities).toEqual(online.capabilities.claude);
    });
  });

  it("keeps saving a conversation whose chat is closed, then shows all of it again", async () => {
    h.fetch.mockImplementation(async (_id: string, after: number) => ({
      session: SESSION, events: saved.filter((event) => event.seq > after),
    }));
    await mount();
    await act(async () => root.render(null));
    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: at(6), type: "text", messageId: "m", text: "Working" },
      { seq: 7, at: at(7), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    const sent = h.append.mock.calls.flatMap(([, events]) => events as CodeEvent[]);
    expect(sent.map((event) => event.seq)).toEqual([3, 4, 6, 7]);
    expect(h.update).toHaveBeenLastCalledWith("s1", { status: "idle" });

    await mount();
    expect(current.events.map((event) => event.seq)).toEqual([0, 1, 2, 3, 4, 6, 7]);
  });

  it("shows a follower the whole conversation again when the chat reopens", async () => {
    h.userId = "someone-else";
    h.fetch.mockImplementation(async (_id: string, after: number) => ({
      session: SESSION, events: saved.filter((event) => event.seq > after),
    }));
    await mount();
    await act(async () => root.render(null));
    await mount();
    expect(h.fetch).toHaveBeenLastCalledWith("s1", 2);
    expect(current.events.map((event) => event.seq)).toEqual([0, 1, 2]);
  });
});

describe("CodeSessionKeeper", () => {
  const keep = () => act(async () => root.render(
    <QueryClientProvider client={client}>
      <CodeSessionKeeper bridge={h.bridge as unknown as DesktopCodeBridge} userId={h.userId} />
    </QueryClientProvider>,
  ));

  it("links the folder an agent running here asked for, and lists none of this computer's (MIN-1292)", async () => {
    const linkRepo = vi.fn(async (_projectId: string, path: string) => path === "/code/site"
      ? { status: "chosen", folderName: "site", path, git: true } : { status: "cancelled" });
    const listFolders = vi.fn();
    Object.assign(h.bridge!, { deviceId: vi.fn(async () => "device-1"), linkRepo, listFolders });
    h.claim.mockResolvedValueOnce({ commands: [], requests: [
      { id: "r1", kind: "link_repo", projectId: "p1", path: "/code/site", createdAt: at(0) },
      { id: "r2", kind: "link_repo", projectId: "p1", path: "/code/gone", createdAt: at(0) },
      { id: "r3", kind: "browse", path: null, createdAt: at(0) },
    ] });
    await keep();
    await vi.waitFor(() => expect(h.answer).toHaveBeenCalledTimes(3));
    expect(h.answer).toHaveBeenCalledWith("device-1", "r1", { status: "done", folderName: "site" });
    expect(h.answer).toHaveBeenCalledWith("device-1", "r2", { status: "failed", reason: "not_found" });
    expect(h.answer).toHaveBeenCalledWith("device-1", "r3", { status: "failed", reason: "unsupported" });
    expect(listFolders).not.toHaveBeenCalled();
  });

  it("tells the server of a folder as soon as it is linked, before the next heartbeat (MIN-1292)", async () => {
    const linked: string[] = [];
    const linkRepo = vi.fn(async (projectId: string, path: string) => {
      linked.push(projectId);
      return { status: "chosen", folderName: "site", path, git: true };
    });
    Object.assign(h.bridge!, { deviceId: vi.fn(async () => "device-1"), clis: vi.fn(async () => []), linkRepo,
      repoProjects: vi.fn(async () => [...linked]), repo: vi.fn(async () => ({ folderName: "site", path: "/code/site", git: true })) });
    h.heartbeat.mockClear();
    await keep();
    await vi.waitFor(() => expect(h.heartbeat).toHaveBeenCalledWith("device-1", expect.objectContaining({ repoProjects: [] })));
    h.claim.mockResolvedValueOnce({ commands: [], requests: [
      { id: "r4", kind: "link_repo", projectId: "p1", path: "/code/site", createdAt: at(0) },
    ] });
    await act(async () => client.invalidateQueries({ queryKey: CODE_COMMANDS_KEY }));
    await vi.waitFor(() => expect(h.heartbeat).toHaveBeenLastCalledWith("device-1", expect.objectContaining({ repoProjects: ["p1"] })));
  });

  it("records the sessions still running after the page reloads", async () => {
    h.bridge!.live.mockResolvedValue(["s1"]);
    await keep();
    await vi.waitFor(() => expect(h.bridge?.attach).toHaveBeenCalledWith("s1", 2));
    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: at(6), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    const sent = h.append.mock.calls.flatMap(([, events]) => events as CodeEvent[]);
    expect(sent.map((event) => event.seq)).toEqual([3, 4, 6]);
  });

  it("shows a banner for a turn that ends while the window is not focused", async () => {
    const show = vi.fn();
    h.desktop = { notificationCapabilities: { localNativeBanners: true }, showLocalNotification: show };
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    h.bridge!.live.mockResolvedValue(["s1"]);
    await keep();
    await vi.waitFor(() => expect(h.bridge?.attach).toHaveBeenCalledWith("s1", 2));
    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: new Date().toISOString(), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    expect(show).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "code:s1:6", body: "noticeFinished" }));
  });

  it("shows none once the account turned code agents off (MIN-1341)", async () => {
    const show = vi.fn();
    h.metadata = { notif_code_agent: false };
    h.desktop = { notificationCapabilities: { localNativeBanners: true }, showLocalNotification: show };
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    h.bridge!.live.mockResolvedValue(["s1"]);
    await keep();
    await vi.waitFor(() => expect(h.bridge?.attach).toHaveBeenCalledWith("s1", 2));
    await act(async () => h.listener?.({ sessionId: "s1", events: [
      { seq: 6, at: new Date().toISOString(), type: "turn_finished", turnId: "t2", reason: "done" },
    ] }));
    expect(show).not.toHaveBeenCalled();
  });

  describe("banners of the account's conversations (MIN-1304)", () => {
    const show = vi.fn();
    const dismiss = vi.fn();
    let focused: boolean;
    const remote = (unread: boolean) => ({ id: "r1", status: unread ? "idle" : "running", unread,
      unreadSince: unread ? new Date().toISOString() : null, sideChatOf: null });
    function Chat() {
      useSeeCodeSession("r1");
      return null;
    }
    const render = (chat: boolean) => act(async () => root.render(
      <QueryClientProvider client={client}>
        <CodeSessionKeeper bridge={h.bridge as unknown as DesktopCodeBridge} userId={h.userId} />
        {chat ? <Chat /> : null}
      </QueryClientProvider>,
    ));
    const refresh = async (sessions: unknown[]) => {
      h.activity.mockResolvedValue(sessions);
      await act(async () => client.invalidateQueries({ queryKey: ["code-sessions", "activity"] }));
    };

    beforeEach(() => {
      focused = false;
      vi.spyOn(document, "hasFocus").mockImplementation(() => focused);
      h.desktop = { notificationCapabilities: { localNativeBanners: true }, showLocalNotification: show, dismissLocalNotification: dismiss };
      h.notice.mockResolvedValue({ session: { ...SESSION, id: "r1" }, notice: { ...saved[2], seq: 7 } });
      h.activity.mockResolvedValue([remote(false)]);
    });

    it("shows one for a conversation a runner ended, until it is on screen in the focused window", async () => {
      await render(false);
      await refresh([remote(true)]);
      await vi.waitFor(() => expect(show).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "code:r1:7" })));
      // Opened behind another window: nobody looked at it yet.
      await render(true);
      expect(dismiss).not.toHaveBeenCalled();
      focused = true;
      await act(async () => window.dispatchEvent(new Event("focus")));
      expect(dismiss).toHaveBeenCalledExactlyOnceWith("code:r1:7");
    });

    it("removes it once the conversation is read on another device", async () => {
      await render(false);
      await refresh([remote(true)]);
      await vi.waitFor(() => expect(show).toHaveBeenCalledOnce());
      await refresh([]);
      await vi.waitFor(() => expect(dismiss).toHaveBeenCalledExactlyOnceWith("code:r1:7"));
    });
  });

  describe("a session a past run of the app left working", () => {
    const orphan: CodeSession = { ...SESSION, status: "running", heartbeatAt: at(30) };
    const open: CodeEvent[] = [
      ...saved,
      { seq: 3, at: at(3), type: "user_message", text: "Again" },
      { seq: 4, at: at(4), type: "turn_started", turnId: "t2" },
      { seq: 5, at: at(5), type: "tool_started", toolId: "x", name: "Bash", tool: { kind: "command", command: "sleep 900" } },
    ];
    beforeEach(() => {
      h.working.mockResolvedValue([orphan]);
      h.fetch.mockResolvedValue({ session: orphan, events: open });
    });

    it("ends its turn as interrupted when it was last heard from, and goes idle", async () => {
      h.bridge!.attach.mockResolvedValue(null);
      await keep();
      await vi.waitFor(() => expect(h.update).toHaveBeenCalledWith("s1", { status: "idle" }));
      expect(h.working).toHaveBeenCalledWith("device-1");
      expect(h.append).toHaveBeenCalledWith("s1", [
        { type: "turn_finished", seq: 6, at: at(30), turnId: "t2", reason: "interrupted" },
      ]);
    });

    it("leaves it alone when the desktop still runs it", async () => {
      h.bridge!.attach.mockResolvedValue({ running: true, events: [] });
      await keep();
      await vi.waitFor(() => expect(h.bridge?.attach).toHaveBeenCalledTimes(2));
      await act(async () => {});
      expect(h.append).not.toHaveBeenCalled();
      expect(h.update).not.toHaveBeenCalled();
    });

    it("leaves it alone when the desktop does not answer, and tries again later", async () => {
      vi.useFakeTimers();
      try {
        h.bridge!.attach.mockRejectedValue(new Error("No answer"));
        await keep();
        await act(() => vi.advanceTimersByTimeAsync(1_000));
        expect(h.update).not.toHaveBeenCalled();
        h.bridge!.attach.mockResolvedValue(null);
        await act(() => vi.advanceTimersByTimeAsync(60_000));
        expect(h.update).toHaveBeenCalledWith("s1", { status: "idle" });
      } finally {
        vi.useRealTimers();
      }
    });

    it("closes the open turn before the next message starts the CLI again", async () => {
      h.working.mockResolvedValue([]);
      h.bridge!.attach.mockResolvedValue(null);
      await mount();
      await act(async () => {
        await current.send("Continue");
      });
      expect(current.events.at(-1)).toMatchObject({ type: "turn_finished", seq: 6, reason: "interrupted" });
      expect(h.bridge?.start).toHaveBeenCalledWith(expect.objectContaining({ nextSeq: 7 }));
    });
  });

  it("sends a queued message in the conversation's own permission mode (MIN-1275)", async () => {
    h.bridge!.live.mockResolvedValue(["s1"]);
    await keep();
    await vi.waitFor(() => expect(h.bridge?.attach).toHaveBeenCalled());
    // The running turn's mode, saved on the session.
    await vi.waitFor(() => expect(h.update).toHaveBeenCalledWith("s1", expect.objectContaining({ permissionMode: "acceptEdits" })));
    await act(async () => {});
    queueCodeMessage("s1", "Then the docs");
    try {
      await act(async () => h.listener?.({ sessionId: "s1", ended: false, events: [
        { seq: 6, at: at(6), type: "turn_finished", turnId: "t2", reason: "done" },
      ] }));
      await vi.waitFor(() => expect(h.bridge?.send).toHaveBeenCalledWith(
        expect.objectContaining({ text: "Then the docs", permissionMode: "acceptEdits" })));
    } finally {
      clearCodeQueue("s1");
    }
  });

  it.each([[403, true], [404, true], [503, false]])(
    "on a %i answer, stops the agent of a conversation out of reach: %s (MIN-1275)", async (status, stops) => {
      h.bridge!.live.mockResolvedValue(["s1"]);
      h.fetch.mockRejectedValue(new HttpResponseError("no", status));
      await keep();
      await act(async () => {});
      expect(h.bridge!.close.mock.calls).toEqual(stops ? [["s1"]] : []);

      // The same while its events are being saved.
      h.bridge!.close.mockClear();
      h.fetch.mockResolvedValue({ session: SESSION, events: saved });
      h.append.mockRejectedValueOnce(new HttpResponseError("no", status));
      await mount();
      await act(async () => {});
      expect(h.bridge!.close.mock.calls).toEqual(stops ? [["s1"]] : []);
    });

  it("stops a session another account left running", async () => {
    h.userId = "someone-else";
    h.bridge!.live.mockResolvedValue(["s1"]);
    await keep();
    await vi.waitFor(() => expect(h.bridge?.close).toHaveBeenCalledWith("s1"));
    expect(h.bridge?.attach).not.toHaveBeenCalled();
  });
});
