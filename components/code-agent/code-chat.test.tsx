// @vitest-environment jsdom
import { act, forwardRef, useImperativeHandle, type ComponentProps, type ReactNode, type Ref } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import type { ChatInputHandle } from "@/components/assistant/chat-input";
import type { MentionOption } from "@/components/mention-suggest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AssistantMessage } from "@/lib/assistant-types";
import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import type { CodeEvent } from "@/lib/code-agent/events";
import { queuedCodeMessages, takeQueuedCodeMessage } from "@/lib/code-agent/message-queue";
import { codeStartMessage, forgetCodeStart, rememberCodeStart, type CodePendingMessage } from "@/lib/code-agent/pending-message";
import type { CodeSession, CodeTurnKind } from "@/lib/code-agent/sessions";
import { codeBackgroundCommands } from "@/lib/code-agent/background-commands";
import { codeActivity } from "@/lib/code-agent/session-state";
import { STEADY_ACTION_MS } from "@/lib/use-steady-actions";
import type { CodeSessionController } from "@/lib/use-code-session";
import { CodeChat } from "./code-chat";
import { CodePullRequestSlotContext } from "./code-create-pull-request";

const h = vi.hoisted(() => ({
  controller: null as unknown as CodeSessionController,
  respond: vi.fn(async () => true),
  send: vi.fn(async () => true),
  append: vi.fn((_text: string) => {}),
  markTurn: vi.fn(),
  stopCommand: vi.fn(async (_toolId: string) => true), interrupt: vi.fn(async () => {}),
  changePermissionMode: vi.fn(async (_mode: string) => {}),
  changeModel: vi.fn(async (_model: string | null, _effort: string | null) => {}),
  changeFast: vi.fn(async (_fast: boolean) => {}),
  commands: undefined as unknown,
  catalog: [] as MentionOption[],
  mentionables: undefined as MentionOption[] | undefined,
  drawn: [] as { message: unknown; toolCallResults: unknown }[],
}));

vi.mock("@/lib/use-code-session", () => ({ useCodeSession: () => h.controller }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "owner" } }) }));
vi.mock("@/lib/use-numo-mentionables", () => ({
  useNumoMentionables: () => ({ mentionables: h.catalog, links: {}, scan: () => [], onMentionQuery: () => {} }),
}));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeRepo: () => ({ choose: vi.fn() }), useCodeBridge: () => null, useCodeDeviceId: () => null,
}));
vi.mock("@/lib/code-agent/use-code-machines", () => ({ useCodeMachines: () => ({ all: [] }) }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [{ id: "p1", name: "Website", key: "WEB", icon_url: null }] }),
}));
// The diff renderer draws in a Shadow DOM jsdom does not paint.
vi.mock("@/components/code-agent/code-file-diff", () => ({
  CodeFileDiff: ({ patches }: { patches: string[] }) => <pre data-testid="diff">{patches.join("|")}</pre>,
}));
vi.mock("@/components/markdown", () => ({ Markdown: ({ children }: { children: ReactNode }) => <p>{children}</p> }));
vi.mock("@/components/ai-elements/conversation", () => ({
  Conversation: ({ children }: { children: ReactNode }) => <div role="log">{children}</div>,
  ConversationContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  ConversationScrollButton: () => null,
}));
vi.mock("@/components/assistant/ask-user-card", () => ({
  AskUserCard: ({ onAnswer }: { onAnswer: (text: string) => void }) => (
    <button type="button" data-ask-user onClick={() => onAnswer("B")}>answer</button>
  ),
}));
vi.mock("@/components/assistant/chat-input", () => ({
  ChatInput: forwardRef(function ChatInput(
    { placeholder, disabled, onAbort, onSend, isStreaming, alternateSends, commands, mentionables }: {
      placeholder: string; disabled?: boolean; onAbort?: () => void; onSend: (text: string) => void; isStreaming?: boolean;
      alternateSends?: { key: string; label: string; onSend: (text: string) => void }[]; commands?: unknown;
      mentionables?: MentionOption[];
    },
    ref: Ref<Pick<ChatInputHandle, "append" | "fill" | "focus">>,
  ) {
    useImperativeHandle(ref, () => ({ append: h.append, fill: () => {}, focus: () => {} }), []);
    h.commands = commands;
    h.mentionables = mentionables;
    return (
      <div data-composer>
        <textarea aria-label={placeholder} disabled={disabled} />
        {isStreaming && onAbort ? <button type="button" onClick={onAbort}>Stop</button> : null}
        <button type="button" onClick={() => onSend("Run the linter too")}>Send</button>
        <button type="button" onClick={() => onSend("/compact")}>Send /compact</button>
        {isStreaming ? alternateSends?.map((option) => (
          <button key={option.key} type="button" onClick={() => option.onSend("Then run the linter")}>{option.label}</button>
        )) : null}
      </div>
    );
  }),
}));
// The real tool lines, inside a minimal message: what the code presenter changes.
vi.mock("@/components/assistant/chat-message", async () => {
  const { ToolCallList } = await import("@/components/assistant/tool-call-display");
  const { toolCallItemsOf } = await import("@/lib/tool-call-view");
  return {
    ChatMessage: ({ message, toolCallResults, receipt }: { message: AssistantMessage; toolCallResults?: Map<string, never>; receipt?: string | null }) => {
      h.drawn.push({ message, toolCallResults });
      return (
        <div data-message={message.role}>
          {message.content ? <p>{message.content}</p> : null}
          {receipt ? <span data-receipt>{receipt}</span> : null}
          {message.tool_calls?.length ? <ToolCallList items={toolCallItemsOf(message.tool_calls, toolCallResults)} /> : null}
        </div>
      );
    },
  };
});

vi.mock("@/components/workflows/result-card", () => ({
  ResultCard: ({ callId, result }: { callId: string; result: { conclusion: string } }) => <section data-result={callId}>{result.conclusion}</section>,
}));

type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;
const events = (...bodies: Body[]): CodeEvent[] =>
  bodies.map((body, seq) => ({ ...body, seq, at: new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString() }) as CodeEvent);

const SESSION: CodeSession = {
  id: "s1", projectId: "p1", withoutFolder: false, sideChatOf: null, routineId: null, issueId: null, issueRef: null, pullRequestId: null, pullRequestRef: null, pullRequestState: null, pullRequests: [], pinnedAt: null, unread: false, origin: "free", cli: "claude", cliVersion: "2.1.300",
  nativeSessionId: "n1", deviceId: "d1", deviceUserId: "owner", title: "Fix tests", branch: "min-42-tests", model: "opus", effort: "high",
  fastMode: false, permissionMode: "default", accountId: null, turnKind: null, status: "idle", heartbeatAt: null, createdAt: "2026-12-17T10:00:00.000Z",
  updatedAt: "2026-12-17T10:00:00.000Z", owner: { id: "owner", name: "Camille", avatarSeed: null },
};
const CAPABILITIES: CodeAgentCapabilities = {
  models: [{ id: "opus", label: "Opus", resolvedId: "claude-opus-5-5", efforts: ["low", "high"] },
    { id: "haiku", label: "Haiku", resolvedId: "claude-haiku-5-5", efforts: ["low", "high"] }],
  permissionModes: [{ id: "default", kind: "ask" }, { id: "auto", kind: "auto" },
    { id: "bypassPermissions", kind: "full_access" }, { id: "plan", kind: "ask" }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: false,
};

function controller(list: CodeEvent[], over: Partial<CodeSessionController> = {}): CodeSessionController {
  return {
    session: SESSION, events: list, loading: false, error: null, readOnly: null, activity: codeActivity(list),
    busy: false, cloning: false, agentLive: false, remote: false, checking: false, capabilities: CAPABILITIES, startProblem: null, clearStartProblem: vi.fn(),
    send: h.send, markTurn: h.markTurn, interrupt: h.interrupt, respond: h.respond, changeModel: h.changeModel, changeFast: h.changeFast, accounts: [], changeAccount: null,
    changePermissionMode: h.changePermissionMode, livePermissionMode: true,
    backgroundCommands: codeBackgroundCommands(list, over.agentLive ?? false), stopCommand: h.stopCommand, runsHere: true, deviceName: null, serverPages: true,
    ...over,
  };
}

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function render(pendingMessage?: CodePendingMessage, initialTurnKind?: CodeTurnKind, slot: HTMLElement | null = null,
  props: Partial<ComponentProps<typeof CodeChat>> = {}) {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages} now={new Date("2026-12-17T10:01:00Z")}>
        <TooltipProvider>
          <CodePullRequestSlotContext.Provider value={slot}>
            <CodeChat sessionId="s1" pendingMessage={pendingMessage} initialTurnKind={initialTurnKind} {...props} />
          </CodePullRequestSlotContext.Provider>
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}

const text = () => host.textContent ?? "";
const button = (name: string) => {
  const match = [...host.querySelectorAll("button")].find((candidate) => candidate.textContent?.includes(name));
  if (!match) throw new Error(`No button named ${name}`);
  return match;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  while (takeQueuedCodeMessage("s1"));
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("CodeChat", () => {
  const changedFiles = events(
    { type: "user_message", text: "Fix the failing test" },
    { type: "turn_started", turnId: "t1", model: null, effort: null },
    { type: "turn_finished", turnId: "t1", reason: "done" },
    { type: "file_changed", path: "lib/a.ts", change: "modified", additions: 3, deletions: 1 },
  );

  it("draws a finished turn again only when something it shows changed (MIN-1383)", async () => {
    const list = (...more: Body[]) => events(
      { type: "user_message", text: "Fix the tests" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "bg", name: "Bash", tool: { kind: "command", command: "npm run dev" } },
      { type: "background_command", toolId: "bg", state: "running" },
      { type: "text", messageId: "m1", text: "The tests pass." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "user_message", text: "Now the linter" },
      { type: "turn_started", turnId: "t2" },
      { type: "tool_started", toolId: "read", name: "Read", tool: { kind: "read", path: "a.ts" } },
      ...more,
    );
    const live = { busy: true, agentLive: true };
    h.controller = controller(list(), live);
    await render();
    const drawnAfter = async (next: CodeEvent[], over: Partial<CodeSessionController> = {}) => {
      h.drawn.length = 0;
      h.controller = controller(next, { ...live, ...over });
      await render();
      return h.drawn.map(({ message }) => (message as AssistantMessage).content).filter(Boolean);
    };
    // `ChatMessage` is not memoized here: it is drawn whenever its turn is.
    const read: Body = { type: "tool_finished", toolId: "read", ok: true, output: "line" };
    expect(await drawnAfter(list(read))).not.toContain("The tests pass.");
    expect(text()).toContain("The tests pass.");
    // The command it left in the background ends: its row says so.
    const ended: Body = { type: "background_command", toolId: "bg", state: "done" };
    expect(await drawnAfter(list(read, ended))).toContain("The tests pass.");
    expect(await drawnAfter(list(read, ended, { type: "text", messageId: "m2", text: "Linting" }))).not.toContain("The tests pass.");
  });

  it("hands the messages an event did not change over as they were, so none is drawn again (MIN-1384)", async () => {
    const list = events(
      { type: "user_message", text: "First" }, { type: "turn_started", turnId: "t1" },
      { type: "text", messageId: "m1", text: "Answer" }, { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "user_message", text: "Second" }, { type: "turn_started", turnId: "t2" },
      { type: "text", messageId: "m2", text: "Looking" },
      { type: "tool_started", toolId: "c1", name: "Bash", tool: { kind: "command", command: "ls" } },
      { type: "tool_finished", toolId: "c1", ok: true, output: "a.ts" },
    );
    const drawnWith = async (count: number) => {
      h.controller = controller(list.slice(0, count), { busy: true, agentLive: true });
      h.drawn.length = 0;
      await render();
      return new Map(h.drawn.filter(({ message }) => (message as AssistantMessage).content)
        .map((props) => [(props.message as AssistantMessage).content, props]));
    };
    const before = await drawnWith(8);
    const after = await drawnWith(9);
    expect([...before.keys()].sort()).toEqual(["Answer", "First", "Looking", "Second"]);
    for (const [content, props] of before) {
      expect(after.get(content)?.message, content!).toBe(props.message);
      expect(after.get(content)?.toolCallResults, content!).toBe(props.toolCallResults);
    }
  });

  describe("side chats (MIN-1279)", () => {
    const SIDE: CodeSession = { ...SESSION, id: "s1", title: "Why this way?", nativeSessionId: "n2", model: "haiku",
      sideChatOf: { sessionId: "s0", nativeSessionId: null, deleted: false } };

    it("runs with its main conversation's settings, and shows none of its own", async () => {
      h.controller = controller(changedFiles, { session: SIDE });
      const main = { ...SESSION, id: "s0", permissionMode: "auto" };
      await render(undefined, undefined, null, { main });
      expect(h.changeModel).toHaveBeenCalledExactlyOnceWith("opus", "high");
      expect(h.changePermissionMode).toHaveBeenCalledExactlyOnceWith("auto");
      expect(h.changeFast).not.toHaveBeenCalled();
      expect(host.querySelector("textarea")).not.toBeNull();
      expect(text()).not.toContain("Haiku");
      expect(text()).not.toContain("Website");
      await render(undefined, undefined, null, { main });
      expect(h.changeModel).toHaveBeenCalledOnce();
    });

    it("hands over to its main conversation when a link opened it alone", async () => {
      const onSideChat = vi.fn();
      h.controller = controller(changedFiles, { session: SIDE });
      await render(undefined, undefined, null, { onSideChat });
      expect(onSideChat).toHaveBeenCalledExactlyOnceWith("s0", "s1");
    });

    it("shows the notes the agent sent and read, and those that wait for the next message", async () => {
      const received = (note: string): Body => ({ type: "note", peer: "side_chat", sessionId: "s2", text: note });
      h.controller = controller(events(
        { type: "user_message", text: "Build it" },
        { type: "turn_started", turnId: "t1", model: null, effort: null },
        received("The schema changed"),
        { type: "text", messageId: "m1", text: "Noted.", notes: ["Thanks"] },
        received("Rebase first"),
      ), { busy: true, agentLive: true });
      await render();
      expect([...host.querySelectorAll("[data-code-note]")].map((element) => element.textContent)).toEqual([
        "From a side chatThe schema changed", "Sent to the side chatThanks", "From a side chatRebase first",
      ]);
      expect(text()).toContain("The agent will read this note with your next message.");
    });
  });

  it("shows the images a call read at the end of its line, with a counter past the first ones (MIN-1203)", async () => {
    const image = (name: string) => ({ name, preview: "data:image/png;base64,AAAA" });
    h.controller = controller(events(
      { type: "user_message", text: "Compare the screenshots" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "shots" } },
      { type: "tool_finished", toolId: "r1", ok: true,
        images: ["a.png", "b.png", "c.png", "d.png", "e.png"].map((name) => image(`shots/${name}`)), moreImages: 2 },
    ), { busy: true, agentLive: true });
    await render();
    const thumbnails = [...host.querySelectorAll("button[aria-label^='Open shots/']")];
    expect(thumbnails.map((thumbnail) => thumbnail.getAttribute("aria-label"))).toEqual([
      "Open shots/a.png", "Open shots/b.png", "Open shots/c.png", "Open shots/d.png",
    ]);
    // One more in the list, two the desktop did not preview.
    expect(button("+3").getAttribute("aria-label")).toBe("3 more images");
  });

  it("shows on a folded step every image its calls read, and the reader moves through them all", async () => {
    // jsdom has no modal dialog.
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    const image = (name: string) => ({ name, preview: "data:image/png;base64,AAAA" });
    h.controller = controller(events(
      { type: "user_message", text: "Compare the screenshots" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "shots/a.png" } },
      { type: "tool_finished", toolId: "r1", ok: true, images: [image("shots/a.png")] },
      { type: "tool_started", toolId: "c1", name: "Bash", tool: { kind: "command", command: "ls shots" } },
      { type: "tool_finished", toolId: "c1", ok: true, output: "a.png b.png" },
      { type: "tool_started", toolId: "r2", name: "Read", tool: { kind: "read", path: "shots/b.png" } },
      { type: "tool_finished", toolId: "r2", ok: true, images: [image("shots/b.png")] },
    ), { busy: true, agentLive: true });
    await render();
    const thumbnails = () => [...host.querySelectorAll("button[aria-label^='Open shots/']")]
      .map((thumbnail) => thumbnail.getAttribute("aria-label"));
    // The step is folded: its line alone carries the images of its three calls.
    expect(thumbnails()).toEqual(["Open shots/a.png", "Open shots/b.png"]);

    await act(async () => (host.querySelector("button[aria-label='Open shots/a.png']") as HTMLButtonElement).click());
    const dialog = () => document.querySelector("dialog");
    expect(dialog()?.getAttribute("aria-label")).toBe("shots/a.png");
    await act(async () => (document.querySelector("button[aria-label='Next file']") as HTMLButtonElement).click());
    expect(dialog()?.getAttribute("aria-label")).toBe("shots/b.png");
  });

  it("says nothing about minddy's reach in a conversation on a teammate's shared computer (MIN-1215)", async () => {
    const unreachable = events({ type: "error", message: "Claude Code could not connect to minddy.", code: "mcp_unavailable" },
      { type: "user_message", text: "Go" });
    h.controller = controller(unreachable, { session: { ...SESSION, deviceUserId: "teammate" } });
    await render();
    expect(text()).not.toContain("minddy");
    h.controller = controller(unreachable);
    await render();
    expect(text()).toContain("minddy");
  });

  it("opens a conversation that saved the old warning about a repository's settings, without showing it (MIN-1345)", async () => {
    h.controller = controller(events({ type: "error", message: "Claude Code started without this repository's own settings.", code: "repository_untrusted" },
      { type: "user_message", text: "Go" }));
    await render();
    expect(text()).toContain("Go");
    expect(text()).not.toContain("settings");
  });

  describe("the button that asks for a pull request (MIN-1319)", () => {
    const slot = document.createElement("div");
    const inHeader = async (over: Partial<CodeSessionController> = {}, turnKind?: CodeTurnKind, list = changedFiles) => {
      h.controller = controller(list, over);
      await render(undefined, turnKind, slot);
      return slot.querySelector("button");
    };

    it("shows only where a header lends it a place", async () => {
      h.controller = controller(changedFiles);
      await render();
      expect(text()).not.toContain("Create PR");
      expect((await inHeader())?.textContent).toBe("Create PR");
    });

    it("sends the agent the request, and leaves Build's message its turn kind", async () => {
      const create = await inHeader({}, "review");
      await act(async () => create!.click());
      expect(h.send).toHaveBeenCalledExactlyOnceWith(
        messages.CodeAgent.createPullRequestMessage, [], expect.anything());
      expect(h.markTurn).toHaveBeenLastCalledWith("work");
      expect(slot.querySelector("button")).toBeNull();
      await act(async () => button("Send").click());
      expect(h.markTurn).toHaveBeenLastCalledWith("review");
    });

    it("shows once the agent changed files, in any turn, and is free", async () => {
      const answered = events(
        { type: "user_message", text: "How does the export work?" },
        { type: "turn_started", turnId: "t1", model: null, effort: null },
        { type: "turn_finished", turnId: "t1", reason: "done" },
      );
      expect(await inHeader({}, undefined, answered)).toBeNull();
      const later = [...changedFiles, ...events(
        { type: "user_message", text: "Explain the fix" },
        { type: "turn_started", turnId: "t2", model: null, effort: null },
        { type: "turn_finished", turnId: "t2", reason: "done" },
      ).map((event, index) => ({ ...event, seq: changedFiles.length + index }))];
      expect(await inHeader({}, undefined, later)).not.toBeNull();
      expect(await inHeader({ busy: true }, undefined, later)).toBeNull();
    });

    it("is not offered to a reader, nor without a folder", async () => {
      expect(await inHeader({ readOnly: "other_member" })).toBeNull();
      expect(await inHeader({ session: { ...SESSION, withoutFolder: true } })).toBeNull();
    });
  });

  it("shows the CLI's work with readable lines, a command's output and the files the turn changed", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: "claude-opus-5-5", effort: "high" },
      { type: "tool_started", toolId: "c1", name: "Bash", tool: { kind: "command", command: "npm run build" } },
      { type: "tool_finished", toolId: "c1", ok: false, output: "Type error" },
      { type: "tool_started", toolId: "c2", name: "Edit", tool: { kind: "edit", path: "lib/a.ts" } },
      { type: "tool_finished", toolId: "c2", ok: true },
      { type: "text", messageId: "m1", text: "Fixed the test." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "file_changed", path: "lib/a.ts", change: "modified", additions: 3, deletions: 1 },
    ));
    await render();
    expect(text()).toContain("Fixed the test.");
    expect(text()).toContain("Opus");
    expect(text()).toContain("1 file edited");
    await act(async () => button("Worked for").click());
    await act(async () => button("1 update").click());
    expect(text()).toContain("npm run build failed");
    expect(text()).toContain("Edited lib/a.ts");
    await act(async () => button("npm run build failed").click());
    expect(text()).toContain("Type error");
  });

  it("puts the result a workflow published outside the folded work, and a refused or cut one on its ordinary line (MIN-1284)", async () => {
    const publish = (id: string, args: unknown, ok: boolean, output: string): Body[] => [
      { type: "tool_started", toolId: id, name: "minddy_publish_result",
        tool: { kind: "mcp", server: "minddy", tool: "minddy_publish_result", arguments: args } } as Body,
      { type: "tool_finished", toolId: id, ok, output },
    ];
    const card = { type: "Opinion", conclusion: "Worth doing", blocks: [] };
    h.controller = controller(events(
      { type: "user_message", text: "Challenge this idea" },
      { type: "turn_started", turnId: "t1", model: "claude-opus-5-5", effort: "high" },
      ...publish("refused", { ...card, conclusion: "Refused" }, false, "not_found"),
      ...publish("cut", "{\"type\":\"Opi…", true, "{}"),
      ...publish("shown", card, true, JSON.stringify({ published: true, records: [] })),
      { type: "text", messageId: "m1", text: "The opinion is above." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));
    await render();
    expect([...host.querySelectorAll("[data-result]")].map((node) => node.textContent)).toEqual(["Worth doing"]);
    expect(text().indexOf("Worth doing")).toBeLessThan(text().indexOf("The opinion is above."));
    await act(async () => button("Worked for").click());
    expect(text()).not.toContain("Refused");
    expect(host.querySelectorAll("[data-result]")).toHaveLength(1);
  });

  it("shows the changed files under the last exchange alone", async () => {
    h.controller = controller(changedFiles);
    await render();
    expect(text()).toContain("a.ts");
    h.controller = controller(events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "file_changed", path: "lib/a.ts", change: "modified", additions: 3, deletions: 1 },
      { type: "user_message", text: "And the other" },
      { type: "turn_started", turnId: "t2", model: null, effort: null },
      { type: "turn_finished", turnId: "t2", reason: "done" },
      { type: "file_changed", path: "lib/b.ts", change: "modified", additions: 1, deletions: 1 },
    ));
    await render();
    expect(text()).toContain("b.ts");
    expect(text()).not.toContain("a.ts");
  });

  it("opens a file's diff from the files card, every turn of the exchange that changed it included (MIN-1205)", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "file_diff", turnId: "t1", path: "lib/a.ts", change: "added", additions: 3, deletions: 0, patch: "patch-1" },
      { type: "turn_started", turnId: "t2", model: null, effort: null },
      { type: "turn_finished", turnId: "t2", reason: "done" },
      { type: "file_diff", turnId: "t2", path: "lib/a.ts", change: "modified", additions: 2, deletions: 1, patch: "patch-2" },
    ));
    await render();
    expect(text()).toContain("1 file created");
    await act(async () => button("a.ts").click());
    expect([...document.querySelectorAll("[data-testid=diff]")].map((node) => node.textContent)).toEqual(["patch-1|patch-2"]);
  });

  it("pins the agent's task list over the composer while it has work left, and unfolds it (MIN-1205)", async () => {
    const list = events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "todos", mode: "replace", todos: [
        { text: "Read the test", status: "completed" }, { text: "Fix the parser", status: "in_progress" },
        { text: "Run the suite", status: "pending" }] },
    );
    h.controller = controller(list, { busy: true, agentLive: true });
    await render();
    const tasks = host.querySelector("section[aria-label=\"Agent's tasks\"]")!;
    // The task under way, then the count alone.
    expect(tasks.querySelector("button")!.textContent).toBe("Fix the parser1/3");
    expect(tasks.textContent).not.toContain("Run the suite");
    await act(async () => tasks.querySelector("button")!.click());
    expect(tasks.querySelectorAll("li")).toHaveLength(3);
    // Nothing of it in the thread itself.
    expect(host.querySelector("[role=log]")!.textContent).not.toContain("Run the suite");

    // Once every task is done and the turn ended, the list goes.
    h.controller = controller([...list, ...events(
      { type: "todos", mode: "replace", todos: [
        { text: "Read the test", status: "completed" }, { text: "Fix the parser", status: "completed" },
        { text: "Run the suite", status: "completed" }] },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ).map((event, index) => ({ ...event, seq: list.length + index }))]);
    await render();
    expect(host.querySelector("section[aria-label=\"Agent's tasks\"]")).toBeNull();
  });

  it("says how full the agent's context is next to its model, once a turn reported it (MIN-1205)", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "turn_finished", turnId: "t1", reason: "done", context: { usedTokens: 84_000, windowTokens: 200_000 } },
    ));
    await render();
    const meter = host.querySelector("button[aria-label^=Context]")!;
    expect(meter.getAttribute("aria-label")).toBe("Context 42% full: 84K of 200K tokens");
    // A bar on the right of the model, without a figure.
    expect(meter.textContent).toBe("");
    expect(meter.querySelector<HTMLElement>("[style]")!.style.width).toBe("42%");

    h.controller = controller(events(
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "turn_finished", turnId: "t1", reason: "done", context: { usedTokens: 84_000 } },
    ));
    await render();
    const tokens = host.querySelector("button[aria-label^=Context]")!;
    expect(tokens.getAttribute("aria-label")).toBe("Context: 84K tokens used");
    expect(tokens.textContent).toBe("84K");

    h.controller = controller(events({ type: "user_message", text: "Go" }));
    await render();
    expect(host.querySelector("button[aria-label^=Context]")).toBeNull();
  });

  describe("the replies the agent offers (MIN-1302)", () => {
    const finished = events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
      { type: "text", messageId: "m1", text: "The test passes.", suggestions: ["Open a pull request", "Explain the fix"] },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    );
    const offered = () => [...host.querySelectorAll('[aria-label="Suggested replies"] button')].map((reply) => reply.textContent);

    it("sends one as it reads, and offers them again when it could not leave", async () => {
      h.controller = controller(finished);
      await render();
      expect(offered()).toEqual(["Open a pull request", "Explain the fix"]);
      let settle: (sent: boolean) => void = () => {};
      h.send.mockImplementationOnce(() => new Promise<boolean>((resolve) => { settle = resolve; }));
      await act(async () => button("Open a pull request").click());
      expect(h.send).toHaveBeenCalledExactlyOnceWith("Open a pull request", [], expect.anything());
      expect(offered()).toEqual([]);
      await act(async () => settle(false));
      expect(offered()).toEqual(["Open a pull request", "Explain the fix"]);
    });

    it("puts one in the composer instead of sending it when Shift is held", async () => {
      h.controller = controller(finished);
      await render();
      await act(async () => {
        button("Explain the fix").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
      });
      expect(h.append).toHaveBeenCalledExactlyOnceWith("Explain the fix");
      expect(h.send).not.toHaveBeenCalled();
      // Nothing left yet: the replies stay on offer.
      expect(offered()).toEqual(["Open a pull request", "Explain the fix"]);
    });

    it("offers none while the agent works, nor to someone who cannot write", async () => {
      h.controller = controller(finished, { busy: true });
      await render();
      expect(offered()).toEqual([]);
      h.controller = controller(finished, { readOnly: "other_member" });
      await render();
      expect(offered()).toEqual([]);
    });
  });

  it("says which model ran each exchange once the conversation changed it", async () => {
    const exchange = (text: string, turnId: string, model: string, effort: string): Body[] => [
      { type: "user_message", text },
      { type: "turn_started", turnId, model, effort },
      { type: "text", messageId: `${turnId}-m`, text: `${text} done` },
      { type: "turn_finished", turnId, reason: "done" },
    ];
    h.controller = controller(events(
      ...exchange("One", "t1", "claude-opus-5-5", "high"),
      ...exchange("Two", "t2", "claude-opus-5-5", "high"),
      ...exchange("Three", "t3", "claude-sonnet-5-5", "low"),
    ), { readOnly: "device_offline" });
    await render();
    const settings = [...host.querySelectorAll("[data-slot=meta-list]")].map((node) => node.textContent);
    expect(settings).toContain("Opus Deep");
    expect(settings).toContain("Claude Sonnet 5.5 Light");
    expect(settings.filter((line) => line === "Opus Deep")).toHaveLength(1);
  });

  describe("a sub-agent (MIN-1324)", () => {
    const launch: Body[] = [
      { type: "user_message", text: "Explore" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "r0", name: "Read", tool: { kind: "read", path: "a.ts" } },
      { type: "tool_finished", toolId: "r0", ok: true },
      { type: "tool_started", toolId: "agent", name: "Agent", tool: { kind: "other" } },
      { type: "subagent_started", subagentId: "sub", toolId: "agent", description: "Map the API", agentType: "Explore",
        prompt: "List every route", model: "haiku", effort: "low" },
      { type: "tool_finished", toolId: "agent", ok: true, output: "Launched" },
      { type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "app/api/route.ts" }, parent: "sub" } as Body,
      { type: "tool_finished", toolId: "r1", ok: true, parent: "sub" } as Body,
    ];
    const finished: Body = { type: "subagent_finished", subagentId: "sub", status: "done", summary: "Two routes." };
    const answered: Body[] = [
      { type: "text", messageId: "m1", text: "I'll wait for it." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ];
    const panel = () => document.body.querySelector<HTMLElement>("[data-slot=side-panel-content]");

    it("has its own row outside the folded actions, which opens its conversation", async () => {
      vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
      h.controller = controller(events(...launch), { busy: true, agentLive: true });
      await render();
      // Among other actions, yet on screen with no fold to open.
      expect(button("Sub-agent running").textContent).toContain("Map the API");
      expect(text()).toContain("Read a.ts");
      expect(text()).not.toContain("app/api/route.ts");
      expect(panel()).toBeNull();

      await act(async () => button("Sub-agent running").click());
      expect(panel()!.textContent).toContain("Map the API");
      expect(panel()!.querySelector("[data-message=user]")!.textContent).toBe("List every route");
      // Its work reads as the main conversation's: what is done folds under what runs.
      await act(async () => [...panel()!.querySelectorAll("button")].find((node) => node.textContent === "Thinking…")!.click());
      expect(panel()!.textContent).toContain("Read app/api/route.ts");
      expect(panel()!.textContent).toContain("Haiku");
      expect(panel()!.textContent).toContain("Light");
      const composer = panel()!.querySelector<HTMLTextAreaElement>("textarea")!;
      expect(composer.disabled).toBe(true);
      expect(composer.getAttribute("aria-label")).toBe("You can't write to a sub-agent.");
    });

    it("stands between the work and the answer while the conversation waits for it, and folds once finished", async () => {
      h.controller = controller(events(...launch, ...answered), { agentLive: true });
      await render();
      expect(text()).toMatch(/Worked for.*Sub-agent runningMap the API.*I'll wait for it\./);
      // Moved there, not repeated in the work.
      await act(async () => button("Worked for").click());
      expect(text().match(/Map the API/g)).toHaveLength(1);
      await act(async () => button("Worked for").click());

      h.controller = controller(events(...launch, ...answered, finished), { agentLive: true });
      await render();
      expect(text()).not.toContain("Sub-agent");
      expect(text()).toContain("I'll wait for it.");
      await act(async () => button("Worked for").click());
      expect(text()).toContain("Sub-agent finishedMap the API");
    });

    it("carries the logo of the model it ran on once it ended", async () => {
      const logoOf = async (cli: "claude" | "opencode", model: string) => {
        const body = launch.map((event) => event.type === "subagent_started" ? { ...event, model } : event);
        h.controller = controller(events(...body, finished), { session: { ...SESSION, cli }, busy: true, agentLive: true });
        await render();
        return button("Sub-agent finished").querySelector("svg")!.outerHTML;
      };
      const claude = await logoOf("claude", "haiku");
      const openai = await logoOf("opencode", "openai/gpt-6");
      expect(claude).toContain("<title>Claude</title>");
      expect(openai).toContain("<title>OpenAI</title>");
    });

    it("reads as stopped once the CLI no longer runs or the turn was interrupted", async () => {
      h.controller = controller(events(...launch, ...answered), { agentLive: false });
      await render();
      expect(text()).not.toContain("Sub-agent");
      await act(async () => button("Worked for").click());
      expect(text()).toContain("Sub-agent stopped");

      h.controller = controller(events(...launch, { type: "turn_finished", turnId: "t1", reason: "interrupted" }), { agentLive: true });
      await render();
      expect(text()).toContain("Sub-agent stopped");
      expect(text()).not.toContain("Sub-agent running");
    });
  });

  describe("a command left in the background (MIN-1334)", () => {
    const launch: Body[] = [
      { type: "user_message", text: "Start the worker" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "r0", name: "Read", tool: { kind: "read", path: "package.json" } },
      { type: "tool_finished", toolId: "r0", ok: true },
      { type: "tool_started", toolId: "dev", name: "Bash", tool: { kind: "command", command: "npm run worker" } },
      { type: "tool_finished", toolId: "dev", ok: true, output: "Command running in background" },
      { type: "background_command", toolId: "dev", state: "running" },
    ];
    const answered: Body[] = [
      { type: "text", messageId: "m1", text: "The worker runs." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ];
    const stopButton = () => [...host.querySelectorAll("button")].find((node) => node.textContent === "Stop");

    it("has its own row while the agent goes on, and unfolds what the CLI reports", async () => {
      h.controller = controller(events(...launch), { busy: true, agentLive: true });
      await render();
      expect(text()).toContain("Command running in the backgroundnpm run worker");
      // The agent does not wait for it.
      expect(text()).toContain("Thinking…");

      h.controller = controller(events(...launch,
        { type: "background_command", toolId: "dev", state: "error", output: "Queue unreachable" }), { busy: true, agentLive: true });
      await render();
      expect(text()).not.toContain("Queue unreachable");
      await act(async () => button("Background command failed").click());
      expect(text()).toContain("Queue unreachable");
      expect(stopButton()?.closest("[data-composer]")).toBeTruthy();
    });

    it("stands between the work and the answer while it runs, where it can be stopped, and folds once it ended", async () => {
      h.controller = controller(events(...launch, ...answered), { agentLive: true });
      await render();
      expect(text()).toMatch(/Worked for.*Command running in the backgroundnpm run worker.*The worker runs\./);
      h.stopCommand.mockResolvedValue(true);
      await act(async () => stopButton()!.click());
      expect(h.stopCommand).toHaveBeenCalledExactlyOnceWith("dev");
      expect(stopButton()!.disabled).toBe(true);

      h.controller = controller(events(...launch, ...answered, { type: "background_command", toolId: "dev", state: "interrupted" }),
        { agentLive: true });
      await render();
      expect(text()).not.toContain("npm run worker");
      await act(async () => button("Worked for").click());
      expect(text()).toContain("Background command stoppednpm run worker");
    });

    it("offers no button to who cannot stop it, and another try after a failure", async () => {
      const list = events(...launch, ...answered);
      h.controller = controller(list, { agentLive: true, stopCommand: null });
      await render();
      expect(text()).toContain("npm run worker");
      expect(stopButton()).toBeUndefined();

      h.controller = controller(list, { agentLive: true });
      await render();
      h.stopCommand.mockResolvedValue(false);
      await act(async () => stopButton()!.click());
      expect(stopButton()!.disabled).toBe(false);
    });
  });

  describe("a local server left in the background (MIN-1375)", () => {
    const launch: Body[] = [
      { type: "user_message", text: "Start the app" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "dev", name: "Bash", tool: { kind: "command", command: "npm run dev -- --port 4000" } },
      { type: "tool_finished", toolId: "dev", ok: true, output: "Command running in background" },
      { type: "background_command", toolId: "dev", state: "running" },
      { type: "text", messageId: "m1", text: "The app runs." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ];
    const PREVIEW = "data:image/jpeg;base64,AAAA";
    const page = (value: { title?: string; preview?: string }): Body =>
      ({ type: "background_command", toolId: "dev", state: "running", page: value });
    const link = () => host.querySelector<HTMLAnchorElement>("[data-dev-server] a");
    const picture = () => host.querySelector<HTMLImageElement>("[data-dev-server] img");
    const card = () => host.querySelector("[data-dev-server]")?.textContent;
    const items = async () => {
      await act(async () => host.querySelector("[data-dev-server] [aria-haspopup=menu]")!
        .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
      return [...document.querySelectorAll<HTMLElement>("[role=menu][data-state=open] [role=menuitem]")];
    };
    const choose = async (label: string) => {
      const item = (await items()).find((node) => node.textContent === label);
      expect(item, label).toBeDefined();
      await act(async () => item!.click());
      // The closed menu gives the focus back a task later, which closes one opened meanwhile.
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    };

    it("shows its page over its address, which opens on the computer that runs it", async () => {
      h.controller = controller(events(...launch), { agentLive: true });
      await render();
      expect(card()).toContain("Preparing the preview…Dev serverlocalhost:4000");
      expect(link()?.href).toBe("http://localhost:4000/");
      expect(link()?.target).toBe("_blank");

      h.controller = controller(events(...launch, page({ title: "minddy", preview: PREVIEW })), { agentLive: true });
      await render();
      expect(card()).toContain("minddylocalhost:4000");
      expect(picture()?.src).toBe(PREVIEW);
      expect(picture()?.alt).toBe("Preview of localhost:4000");

      h.controller = controller(events(...launch, page({})), { agentLive: true });
      await render();
      expect(card()).toContain("Dev serverlocalhost:4000");
      expect(card()).not.toContain("Preparing");
      expect(picture()).toBeNull();
    });

    it("names the computer that runs it on another device, where it does not open", async () => {
      const away = { agentLive: true, runsHere: false, deviceName: "MacBook Pro", serverPages: false };
      h.controller = controller(events(...launch), away);
      await render();
      // Nothing says that a picture will come.
      expect(card()).toContain("Dev serverlocalhost:4000 on MacBook Pro");
      expect(card()).not.toContain("Preparing");

      h.controller = controller(events(...launch, page({ title: "minddy", preview: PREVIEW })), away);
      await render();
      expect(picture()?.src).toBe(PREVIEW);
      expect(link()).toBeNull();
      expect((await items()).map((item) => item.textContent)).toEqual(["Show command", "Stop server"]);
    });

    it("shows its command and stops it from its menu", async () => {
      h.controller = controller(events(...launch, page({ title: "minddy", preview: PREVIEW })), { agentLive: true });
      await render();
      expect(text()).not.toContain("npm run dev");
      await choose("Show command");
      expect(text()).toContain("npm run dev -- --port 4000");
      await choose("Hide command");
      expect(text()).not.toContain("npm run dev");
      h.stopCommand.mockResolvedValue(true);
      await choose("Stop server");
      expect(h.stopCommand).toHaveBeenCalledExactlyOnceWith("dev");
    });

    it("no longer shows a page or an address once it ended", async () => {
      for (const [state, title] of [["interrupted", "Dev server stopped"], ["error", "Dev server failed"]] as const) {
        h.controller = controller(events(...launch, page({ title: "minddy", preview: PREVIEW }),
          { type: "background_command", toolId: "dev", state }), { agentLive: true });
        await render();
        if (!text().includes(title)) await act(async () => button("Worked for").click());
        expect(card()).toContain(`${title}npm run dev -- --port 4000`);
        expect(picture()).toBeNull();
        expect(link()).toBeNull();
      }
    });
  });

  describe("tests the agent runs (MIN-1380)", () => {
    const start: Body[] = [
      { type: "user_message", text: "Fix the login" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "r0", name: "Read", tool: { kind: "read", path: "package.json" } },
      { type: "tool_finished", toolId: "r0", ok: true },
      { type: "tool_started", toolId: "test", name: "Bash", tool: { kind: "command", command: "npx vitest run | tail -5" } },
    ];
    const finished = (ok: boolean, output: string): Body => ({ type: "tool_finished", toolId: "test", ok, output });
    const show = async (...more: Body[]) => {
      h.controller = controller(events(...start, ...more), { busy: true, agentLive: true });
      await render();
    };

    it("have a row of their own that counts them, and unfolds the failed ones over the command", async () => {
      await show();
      expect(text()).toContain("Running testsnpx vitest run | tail -5");
      // The agent waits for them.
      expect(text()).not.toContain("Thinking…");

      // `tail` succeeds: the runner says that a test failed.
      await show(finished(true, " FAIL  a.test.ts > login > expires\n      Tests  1 failed | 1200 passed | 2 skipped (1203)\n   Duration  65.2s"));
      await vi.waitFor(async () => { await render(); expect(text()).toMatch(/Tests failed1 failed\s*1,200 passed\s*2 skipped\s*1m 5s/); });
      expect(text()).not.toContain("a.test.ts");
      await act(async () => button("Tests failed").click());
      expect(text()).toMatch(/Failed testsa\.test\.ts > login > expires.*npx vitest run \| tail -5.*Output/);
    });

    it("claim no result the runner did not give", async () => {
      await show(finished(true, "done"), { type: "turn_finished", turnId: "t1", reason: "done" });
      if (!text().includes("Tests finished")) await act(async () => button("Worked for").click());
      expect(text()).toContain("Tests finishednpx vitest run | tail -5");
    });

    it("can be stopped when they run in the background", async () => {
      await show(finished(true, "Command running in background"), { type: "background_command", toolId: "test", state: "running" });
      expect(text()).toContain("Running tests");
      h.stopCommand.mockResolvedValue(true);
      const stop = [...host.querySelectorAll("button")].find((node) => node.textContent === "Stop" && !node.closest("[data-composer]"));
      await act(async () => stop!.click());
      expect(h.stopCommand).toHaveBeenCalledExactlyOnceWith("test");
    });
  });

  it("shows a background sub-agent at work until it ends, and again when it gets more work (MIN-1320)", async () => {
    vi.useFakeTimers();
    try {
      const start: Body = { type: "subagent_started", subagentId: "sub", toolId: "call", description: "Map the API", agentType: "general" };
      const done: Body = { type: "subagent_finished", subagentId: "sub", status: "done", summary: "Two routes." };
      // As OpenCode 2 reports it: the call is answered at once, the sub-agent works on.
      const list: Body[] = [
        { type: "user_message", text: "Explore" },
        { type: "turn_started", turnId: "t1" },
        { type: "tool_started", toolId: "call", name: "subagent", tool: { kind: "other" } },
        start,
        { type: "tool_finished", toolId: "call", ok: true, output: "Working in the background" },
      ];
      const working = async () => {
        h.controller = controller(events(...list), { busy: true, agentLive: true });
        await render();
        // Past the moment an action that ended stays on screen.
        await act(async () => vi.advanceTimersByTime(STEADY_ACTION_MS));
        expect(text()).not.toContain("Sub-agent stopped");
        return [...host.querySelectorAll(".text-shimmer")].some((node) => node.textContent === "Sub-agent running");
      };
      expect(await working()).toBe(true);
      list.push(done);
      expect(await working()).toBe(false);
      list.push(start);
      expect(await working()).toBe(true);
      list.push(done);
      expect(await working()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("puts an open permission in the composer's place and sends the answer as it is", async () => {
    const list = events(
      { type: "user_message", text: "Clean up" },
      { type: "turn_started", turnId: "t1" },
      { type: "approval", requestId: "a1", tool: "Bash", summary: "rm -rf build" },
    );
    h.controller = controller(list, { busy: true, agentLive: true });
    await render();
    expect(text()).toContain("Allow Bash?");
    expect(text()).toContain("rm -rf build");
    expect(host.querySelector("[data-composer]")?.parentElement?.className).toContain("hidden");
    await act(async () => button("Deny").click());
    expect(h.respond).toHaveBeenCalledWith("a1", { kind: "approval", decision: "deny" });
  });

  it("spins on the pressed permission button until the card leaves, and frees it when the answer fails (MIN-1347)", async () => {
    const asked: Body[] = [
      { type: "user_message", text: "Clean up" },
      { type: "turn_started", turnId: "t1" },
      { type: "approval", requestId: "a1", tool: "Bash", summary: "rm -rf build" },
    ];
    const live = { busy: true, agentLive: true };
    const spins = (name: string) => button(name).querySelector("[role=status]") !== null;
    h.controller = controller(events(...asked), live);
    await render();

    const refused = Promise.withResolvers<boolean>();
    h.respond.mockReturnValueOnce(refused.promise);
    await act(async () => button("Allow").click());
    expect([spins("Allow"), spins("Deny"), button("Deny").disabled]).toEqual([true, false, true]);
    await act(async () => refused.resolve(false));
    expect([spins("Allow"), button("Allow").disabled]).toEqual([false, false]);

    // Accepted, but not in the conversation yet.
    await act(async () => button("Allow").click());
    expect([spins("Allow"), button("Allow").disabled]).toEqual([true, true]);

    h.controller = controller(events(...asked, { type: "approval_resolved", requestId: "a1", decision: "allow" }), live);
    await render();
    expect(text()).not.toContain("Allow Bash?");
  });

  it("does not offer to answer a question once the CLI stopped", async () => {
    const list = events(
      { type: "user_message", text: "Pick" },
      { type: "turn_started", turnId: "t1" },
      { type: "question", requestId: "q1", questions: [{ question: "Which?", header: "", multiSelect: false,
        options: [{ label: "A", description: "", recommended: false }, { label: "B", description: "", recommended: false }] }] },
    );
    h.controller = controller(list, { agentLive: false });
    await render();
    expect(host.querySelector("[data-ask-user]")).toBeNull();

    h.controller = controller(list, { agentLive: true, busy: true });
    await render();
    await act(async () => (host.querySelector("[data-ask-user]") as HTMLButtonElement).click());
    expect(h.respond).toHaveBeenCalledWith("q1", { kind: "question", answers: [{ question: "Which?", answer: "B" }] });
  });

  it("lets its owner pick one of three permission modes", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }, { type: "turn_started", turnId: "t1" },
      { type: "turn_finished", turnId: "t1", reason: "done" }), { agentLive: true });
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    // Radix's select scrolls to the checked option, which jsdom does not lay out.
    Element.prototype.scrollIntoView ??= () => {};
    await render();
    await act(async () => button("Opus").click());
    // The model and its reasoning are labeled selects too, with no reset.
    expect(document.body.querySelector("[role='combobox'][aria-label='Model']")?.textContent).toContain("Opus");
    expect(document.body.querySelector("[role='combobox'][aria-label='Reasoning']")?.textContent).toBe("Deep");
    expect(document.body.querySelector("[aria-label='Use the default model and reasoning']")).toBeNull();
    const select = document.body.querySelector<HTMLButtonElement>("[role='combobox'][aria-label='Permissions']")!;
    expect(select.textContent).toBe("Ask first");
    await act(async () => {
      select.focus();
      select.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    });
    // The CLI's fourth mode (plan) files under "Ask first" and adds no option.
    const options = [...document.body.querySelectorAll<HTMLElement>("[role='option']")];
    expect(options.map((candidate) => candidate.querySelector(".font-medium")?.textContent))
      .toEqual(["Ask first", "Auto", "Full access"]);
    const press = (element: HTMLElement, key: string) => act(async () => {
      element.focus();
      element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
    const confirmation = () => document.body.querySelector<HTMLElement>("[role='alertdialog'][data-state='open']");
    const answer = (name: string) => act(async () =>
      [...confirmation()!.querySelectorAll("button")].find((candidate) => candidate.textContent === name)!.click());
    // Full access is confirmed first, and canceling keeps the mode.
    await press(options[2], "Enter");
    expect(confirmation()?.textContent).toContain("Turn on full access?");
    expect(h.changePermissionMode).not.toHaveBeenCalled();
    await answer("Cancel");
    expect(confirmation()).toBeNull();
    expect(h.changePermissionMode).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.activeElement).toBe(select));
    await press(select, "ArrowDown");
    await press(document.body.querySelectorAll<HTMLElement>("[role='option']")[2], "Enter");
    await answer("Turn on full access");
    expect(h.changePermissionMode).toHaveBeenCalledExactlyOnceWith("bypassPermissions");
    // The other kinds apply as picked.
    await press(select, "ArrowDown");
    await press(document.body.querySelectorAll<HTMLElement>("[role='option']")[1], "Enter");
    expect(confirmation()).toBeNull();
    expect(h.changePermissionMode).toHaveBeenLastCalledWith("auto");
  });

  it("lets its owner change the permissions while a turn runs, and nothing else (MIN-1317)", async () => {
    const running = events({ type: "user_message", text: "Go" }, { type: "turn_started", turnId: "t1" });
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    const select = (label: string) => document.body.querySelector<HTMLButtonElement>(`[role='combobox'][aria-label='${label}']`);
    h.controller = controller(running, { busy: true, agentLive: true });
    await render();
    await act(async () => button("Opus").click());
    expect(select("Permissions")?.disabled).toBe(false);
    expect(select("Model")?.disabled).toBe(true);
    expect(select("Reasoning")?.disabled).toBe(true);
    expect(document.body.textContent).not.toContain("Applies once the agent finishes this turn");

    // A CLI that takes a mode with a turn only: the picker says when it holds.
    h.controller = controller(running, { busy: true, agentLive: true, livePermissionMode: false });
    await render();
    expect(select("Permissions")?.disabled).toBe(false);
    expect(document.body.textContent).toContain("Applies once the agent finishes this turn");
  });

  it("finds a model by searching the model select", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }, { type: "turn_started", turnId: "t1" },
      { type: "turn_finished", turnId: "t1", reason: "done" }), { agentLive: true });
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.scrollIntoView ??= () => {};
    await render();
    await act(async () => button("Opus").click());
    await act(async () => document.body.querySelector<HTMLButtonElement>("[role='combobox'][aria-label='Model']")!.click());
    const search = document.body.querySelector<HTMLInputElement>("[cmdk-input]")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(search, "hai");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const options = [...document.body.querySelectorAll<HTMLElement>("[cmdk-item]")];
    expect(options.map((option) => option.textContent)).toEqual([expect.stringContaining("Haiku")]);
    await act(async () => options[0].click());
    expect(h.changeModel).toHaveBeenCalledWith("haiku", "high");
  });

  it("lets another member read along, with a disabled composer and no stop", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }, { type: "turn_started", turnId: "t1" }), {
      session: { ...SESSION, owner: { id: "other", name: "Alex", avatarSeed: null } },
      readOnly: "other_member",
      busy: true,
    });
    await render();
    const composer = host.querySelector<HTMLTextAreaElement>("[data-composer] textarea");
    expect(composer?.getAttribute("aria-label")).toBe("Only Alex can write in this conversation.");
    expect(composer?.disabled).toBe(true);
    expect([...host.querySelectorAll("button")].map((el) => el.textContent)).not.toContain("Stop");
    // The project and the agent stay under it: the agent's settings open to be read, not changed.
    expect(text()).toContain("Website");
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    await act(async () => button("Opus").click());
    expect(document.body.textContent).toContain("Ask first");
    expect(document.body.querySelector("[role='combobox'][aria-label='Permissions']")).toBeNull();
    for (const label of ["Model", "Reasoning"]) {
      expect(document.body.querySelector<HTMLButtonElement>(`[role='combobox'][aria-label='${label}']`)?.disabled).toBe(true);
    }
  });

  it("opened from a list while its CLI starts, shows the first message and the agent thinking (MIN-1316)", async () => {
    rememberCodeStart("s1", { text: "Fix the login", at: "2026-12-17T10:00:00.000Z" });
    h.controller = controller([]);
    await render();
    expect(text()).toContain("Fix the login");
    expect(text()).toContain("Thinking");
    h.controller = controller(events({ type: "user_message", text: "Fix the login" }), { busy: true });
    await render();
    expect(text().split("Fix the login")).toHaveLength(2);
    expect(codeStartMessage("s1")).toBeNull();
  });

  it("says the repository is being cloned instead of the agent thinking, under a first message or a later one (MIN-1344)", async () => {
    rememberCodeStart("s1", { text: "Fix the login", at: "2026-12-17T10:00:00.000Z", cloning: true });
    h.controller = controller([]);
    await render();
    expect(text()).toContain("Fix the login");
    expect(text()).toContain(messages.CodeAgent.cloning);
    expect(text()).not.toContain("Thinking");
    await act(async () => rememberCodeStart("s1", { text: "Fix the login", at: "2026-12-17T10:00:00.000Z", cloning: false }));
    expect(text()).not.toContain(messages.CodeAgent.cloning);
    expect(text()).toContain("Thinking");
    await act(async () => forgetCodeStart("s1"));

    h.controller = controller(events({ type: "user_message", text: "Fix the login" }), { busy: true, cloning: true });
    await render();
    expect(text()).toContain(messages.CodeAgent.cloning);
  });

  it("shows a message as soon as it is sent, with the agent thinking, until the CLI echoes it", async () => {
    const done = events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1" },
      { type: "text", messageId: "m1", text: "Fixed." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    );
    let finish: (sent: boolean) => void = () => {};
    h.send.mockReturnValueOnce(new Promise<boolean>((resolve) => { finish = resolve; }));
    h.controller = controller(done);
    await render();
    await act(async () => button("Send").click());
    expect(h.send).toHaveBeenCalledWith("Run the linter too", [], {});
    expect(text()).toContain("Run the linter too");
    expect(text()).toContain("Thinking");
    expect(button("Stop")).toBeTruthy();

    // The CLI echoes it: the conversation shows it once.
    const echoed = [...done, ...events({ type: "user_message", text: "Run the linter too" }).map((event) => ({ ...event, seq: 4 }))];
    h.controller = controller(echoed, { busy: true });
    await act(async () => finish(true));
    await render();
    expect(text().split("Run the linter too")).toHaveLength(2);
  });

  describe("the action running now (MIN-1323)", () => {
    const orbs = () => [...host.querySelectorAll("[role=log] [data-orb]")].map((orb) => orb.getAttribute("data-orb"));
    const started = [
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
    ] as const;
    const read = [
      { type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "lib/a.ts" } },
      { type: "tool_finished", toolId: "r1", ok: true },
    ] as const;
    const working = { busy: true, agentLive: true };

    it("shows an orb for the running call, then for the thinking that follows it", async () => {
      vi.useFakeTimers();
      h.controller = controller(events(...started, read[0]), working);
      await render();
      expect(orbs()).toEqual(["searching"]);
      expect(text()).not.toContain("Thinking");

      // A read that ends at once stays long enough to be seen.
      h.controller = controller(events(...started, ...read), working);
      await render();
      expect(orbs()).toEqual(["searching"]);
      await act(async () => vi.advanceTimersByTime(STEADY_ACTION_MS));
      vi.useRealTimers();
      expect(orbs()).toEqual(["reasoning"]);
      expect(button("Thinking")).toBeTruthy();
    });

    it("keeps a thinking line under the text until the turn ends", async () => {
      const wrote = [...started, ...read, { type: "text", messageId: "m1", text: "Found the cause." }] as const;
      h.controller = controller(events(...wrote), working);
      await render();
      expect(orbs()).toEqual(["reasoning"]);
      expect(text().indexOf("Thinking")).toBeGreaterThan(text().indexOf("Found the cause."));

      h.controller = controller(events(...wrote, { type: "turn_finished", turnId: "t1", reason: "done" }));
      await render();
      expect(orbs()).toEqual([]);
      expect(text()).not.toContain("Thinking");
    });

    it("does not think while a permission waits for the person", async () => {
      h.controller = controller(events(...started, ...read,
        { type: "approval", requestId: "a1", tool: "Bash", summary: "npm test" }), working);
      await render();
      expect(orbs()).toEqual([]);
      expect(text()).not.toContain("Thinking");
    });
  });

  it("says what Build's message asks of the agent, then that the person's own messages are work (MIN-1216)", async () => {
    h.controller = controller(changedFiles);
    await render(undefined, "review");
    await act(async () => button("Send").click());
    expect(h.markTurn).toHaveBeenLastCalledWith("review");
    await act(async () => button("Send").click());
    expect(h.markTurn).toHaveBeenLastCalledWith("work");
  });

  it("opens a new conversation on the message it was started with", async () => {
    h.controller = controller([]);
    await render({ text: "Add a dark theme", at: "2026-12-17T10:00:30.000Z" });
    expect(text()).toContain("Add a dark theme");
    expect(text()).toContain("Thinking");
  });

  it("gives the message back when it could not be sent", async () => {
    h.send.mockResolvedValueOnce(false);
    h.controller = controller(events({ type: "user_message", text: "Go" }));
    await render();
    await act(async () => button("Send").click());
    expect(text()).not.toContain("Run the linter too");
  });

  it("says when the computer running the conversation is offline, in a disabled composer", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }), { readOnly: "device_offline" });
    await render();
    const composer = host.querySelector<HTMLTextAreaElement>("[data-composer] textarea");
    expect(composer?.getAttribute("aria-label")).toBe(
      "The computer running this conversation is offline. You can continue from here once it is back online.");
    expect(composer?.disabled).toBe(true);
  });

  it("names the model and thinking level of the last turn when no computer declares them (MIN-1262)", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Go" },
      { type: "turn_started", turnId: "t1", model: "claude-opus-5-5", effort: "high" },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ), { readOnly: "device_offline", capabilities: null, session: { ...SESSION, effort: null } });
    await render();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    const picker = button("Claude Opus 5.5");
    expect(picker.textContent).toContain("Deep");
    await act(async () => picker.click());
    const control = (label: string) =>
      document.body.querySelector<HTMLButtonElement>(`[role='combobox'][aria-label='${label}']`);
    expect(control("Model")?.textContent).toContain("Claude Opus 5.5");
    expect(control("Reasoning")?.textContent).toContain("Deep");
    expect(control("Reasoning")?.disabled).toBe(true);
  });

  it("shows a CLI error in its own words", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Go" },
      { type: "turn_started", turnId: "t1" },
      { type: "turn_finished", turnId: "t1", reason: "error", error: "Not logged in · Please run /login" },
    ));
    await render();
    expect(host.querySelector("[role=alert]")?.textContent).toBe("Not logged in · Please run /login");
  });

  describe("what the agent mentioned leads the @ menu (MIN-1396)", () => {
    const issue = (id: string, label: string): MentionOption => ({ type: "issue", id, label });
    const cited = () => h.mentionables?.filter((option) => option.section).map(({ label, section }) => [label, section]);
    afterEach(() => {
      h.catalog = [];
    });

    it("under the name of its CLI, the latest message first, without what the person or a sub-agent cited", async () => {
      h.catalog = [issue("i-1", "MIN-1"), issue("i-2", "MIN-2"), issue("i-3", "MIN-3"), issue("i-4", "MIN-4")];
      h.controller = controller(events(
        { type: "user_message", text: "Look at [@](mention:issue/i-3)" },
        { type: "turn_started", turnId: "t1", model: null, effort: null },
        { type: "text", messageId: "m1", text: "It follows [@MIN-1](mention:issue/i-1)." },
        { type: "tool_started", toolId: "agent", name: "Agent", tool: { kind: "other" } },
        { type: "subagent_started", subagentId: "sub", toolId: "agent", description: "Look around", agentType: "Explore" },
        { type: "text", messageId: "m2", text: "Found [@MIN-4](mention:issue/i-4).", parent: "sub" } as Body,
        { type: "text", messageId: "m3", text: "Fixed in [@MIN-2](mention:issue/i-2)." },
        { type: "turn_finished", turnId: "t1", reason: "done" },
      ), { session: { ...SESSION, cli: "codex" } });
      await render();
      expect(cited()).toEqual([["MIN-2", "from:codex"], ["MIN-1", "from:codex"]]);
      expect(h.mentionables).toHaveLength(h.catalog.length);
    });

    it("with a pull request it just opened, which the menu's list does not have yet", async () => {
      h.catalog = [{ type: "pull_request", id: "pr-1", label: "#11", detail: "Older" }];
      h.controller = controller(events(
        { type: "user_message", text: "Open the pull request" },
        { type: "text", messageId: "m1", text: "Opened [@#12](mention:pull_request/pr-2), after [@#11](mention:pull_request/pr-1)." },
      ), { session: { ...SESSION, pullRequests: ["1", "2"].map((n) => (
        { id: `pr-${n}`, ref: `#1${n}`, state: "open", branch: null, autoFix: "off" }
      )) } });
      await render();
      expect(cited()).toEqual([["#12", "from:claude"], ["#11", "from:claude"]]);
      expect(h.mentionables).toHaveLength(2);
    });
  });

  it("offers the CLI's commands in the composer, its kept built-ins described in the reader's language (MIN-1205)", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }), { capabilities: { ...CAPABILITIES, commands: [
      { name: "compact", description: "Free up context by summarizing the conversation so far" },
      { name: "notion-issue", description: "Work on a Notion issue from its link" },
    ] } });
    await render();
    // The workflows follow them, and are picked rather than sent (MIN-1284).
    const offered = h.commands as { name: string; onSelect?: unknown }[];
    expect(offered.filter((command) => command.onSelect).map((command) => command.name)).toContain("Challenge an idea");
    expect(offered.filter((command) => !command.onSelect)).toEqual([
      { name: "compact", description: "Summarize the conversation to free up context" },
      { name: "notion-issue", description: "Work on a Notion issue from its link" },
    ]);

    h.controller = controller(events({ type: "user_message", text: "Go" }));
    await render();
    expect((h.commands as { onSelect?: unknown }[]).every((command) => command.onSelect)).toBe(true);
  });

  describe("a message typed while the agent works", () => {
    const running = events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: null, effort: null },
    );

    it("joins the running turn when the CLI takes it", async () => {
      h.controller = controller(running, { busy: true, capabilities: { ...CAPABILITIES, steer: true } });
      await render();
      await act(async () => button("Send").click());
      expect(h.send).toHaveBeenCalledWith("Run the linter too", [], {});
      expect(h.interrupt).not.toHaveBeenCalled();
    });

    it("gives each message its state, once the turn is over too (MIN-1406)", async () => {
      const receipts = () => [...document.querySelectorAll("[data-receipt]")].map((node) => node.textContent);
      const sent = events(
        { type: "user_message", text: "Fix the failing test", messageId: "a" },
        { type: "turn_started", turnId: "t1", model: null, effort: null },
        { type: "message_read", messageId: "a" },
        { type: "user_message", text: "Only the unit tests", messageId: "b" },
        { type: "message_read", messageId: "b" },
        { type: "turn_finished", turnId: "t1", reason: "done" },
        { type: "user_message", text: "And the linter", messageId: "c" },
        { type: "message_failed", messageId: "c" },
      );
      h.controller = controller(sent.slice(0, 4), { busy: true });
      await render();
      expect(receipts()).toEqual(["read", "delivered"]);
      h.controller = controller(sent.slice(0, 5), { busy: true });
      await render();
      expect(receipts()).toEqual(["read", "read"]);
      h.controller = controller(sent);
      await render();
      expect(receipts()).toEqual(expect.arrayContaining(["read", "failed"]));
    });

    it("stops the turn first when the CLI cannot take it, and goes first in the queue", async () => {
      h.controller = controller(running, { busy: true });
      await render();
      await act(async () => button("Send when the agent is done").click());
      await act(async () => button("Send").click());
      expect(h.interrupt).toHaveBeenCalledOnce();
      expect(h.send).not.toHaveBeenCalled();
      expect(queuedCodeMessages("s1").map((message) => message.text)).toEqual(["Run the linter too", "Then run the linter"]);
    });

    it("from another device, leaves the queue to the computer that runs the conversation", async () => {
      h.controller = controller(running, { busy: true, remote: true });
      await render();
      await act(async () => button("Send when the agent is done").click());
      await act(async () => button("Send").click());
      expect(h.interrupt).not.toHaveBeenCalled();
      expect(queuedCodeMessages("s1")).toHaveLength(0);
      expect(h.send).toHaveBeenNthCalledWith(1, "Then run the linter", [], { afterTurn: true });
      expect(h.send).toHaveBeenNthCalledWith(2, "Run the linter too", [], {});
    });

    it("waits for the end of the turn when it is one of the CLI's commands (MIN-1205)", async () => {
      h.controller = controller(running, { busy: true, capabilities: { ...CAPABILITIES, steer: true,
        commands: [{ name: "compact", description: "" }] } });
      await render();
      await act(async () => button("Send /compact").click());
      expect(h.send).not.toHaveBeenCalled();
      expect(queuedCodeMessages("s1").map((message) => message.text)).toEqual(["/compact"]);
    });

    it("waits for the end of the turn when asked, and can be taken back", async () => {
      h.controller = controller(running, { busy: true, capabilities: { ...CAPABILITIES, steer: true } });
      await render();
      await act(async () => button("Send when the agent is done").click());
      expect(h.send).not.toHaveBeenCalled();
      expect(text()).toContain("Then run the linter");
      await act(async () => (host.querySelector("[aria-label='Remove from queue']") as HTMLButtonElement).click());
      expect(queuedCodeMessages("s1")).toHaveLength(0);
      expect(text()).not.toContain("Then run the linter");
    });
  });
});
