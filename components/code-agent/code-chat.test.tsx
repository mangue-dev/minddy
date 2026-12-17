// @vitest-environment jsdom
import { act, forwardRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AssistantMessage } from "@/lib/assistant-types";
import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import type { CodeEvent } from "@/lib/code-agent/events";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { codeActivity } from "@/lib/code-agent/session-state";
import type { CodeSessionController } from "@/lib/use-code-session";
import { CodeChat } from "./code-chat";

const h = vi.hoisted(() => ({
  controller: null as unknown as CodeSessionController,
  respond: vi.fn(async () => true),
  send: vi.fn(async () => true),
  interrupt: vi.fn(async () => {}),
}));

vi.mock("@/lib/use-code-session", () => ({ useCodeSession: () => h.controller }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "owner" } }) }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({ useCodeRepo: () => ({ choose: vi.fn() }), useCodeBridge: () => null }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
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
    { placeholder, onAbort, isStreaming }: { placeholder: string; onAbort?: () => void; isStreaming?: boolean },
    _ref,
  ) {
    return (
      <div data-composer>
        <textarea aria-label={placeholder} />
        {isStreaming && onAbort ? <button type="button" onClick={onAbort}>Stop</button> : null}
      </div>
    );
  }),
}));
// The real tool lines, inside a minimal message: what the code presenter changes.
vi.mock("@/components/assistant/chat-message", async () => {
  const { ToolCallList } = await import("@/components/assistant/tool-call-display");
  const { toolCallItemsOf } = await import("@/lib/tool-call-view");
  return {
    ChatMessage: ({ message, toolCallResults }: { message: AssistantMessage; toolCallResults?: Map<string, never> }) => (
      <div data-message={message.role}>
        {message.content ? <p>{message.content}</p> : null}
        {message.tool_calls?.length ? <ToolCallList items={toolCallItemsOf(message.tool_calls, toolCallResults)} /> : null}
      </div>
    ),
  };
});

type Body = CodeEvent extends infer E ? E extends CodeEvent ? Omit<E, "seq" | "at"> : never : never;
const events = (...bodies: Body[]): CodeEvent[] =>
  bodies.map((body, seq) => ({ ...body, seq, at: new Date(Date.UTC(2026, 11, 17, 10, 0, seq)).toISOString() }) as CodeEvent);

const SESSION: CodeSession = {
  id: "s1", projectId: "p1", issueId: null, pullRequestId: null, pullRequestRef: null, origin: "free", cli: "claude", cliVersion: "2.1.300",
  nativeSessionId: "n1", deviceId: "d1", title: "Fix tests", branch: "min-42-tests", model: "opus", effort: "high",
  permissionMode: "default", status: "idle", heartbeatAt: null, createdAt: "2026-12-17T10:00:00.000Z",
  updatedAt: "2026-12-17T10:00:00.000Z", owner: { id: "owner", name: "Camille", avatarSeed: null },
};
const CAPABILITIES: CodeAgentCapabilities = {
  models: [{ id: "opus", label: "Opus", resolvedId: "claude-opus-5-5", efforts: ["low", "high"] }],
  defaultModel: "opus", interrupt: true, resume: true, questions: true, approvals: true, subagents: true, workflows: false,
};

function controller(list: CodeEvent[], over: Partial<CodeSessionController> = {}): CodeSessionController {
  return {
    session: SESSION, events: list, loading: false, error: null, readOnly: null, activity: codeActivity(list),
    busy: false, agentLive: false, capabilities: CAPABILITIES, startProblem: null, clearStartProblem: vi.fn(),
    send: h.send, interrupt: h.interrupt, respond: h.respond, changeModel: vi.fn(async () => {}),
    ...over,
  };
}

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function render() {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages} now={new Date("2026-12-17T10:01:00Z")}>
      <TooltipProvider><CodeChat sessionId="s1" /></TooltipProvider>
    </NextIntlClientProvider>,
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
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("CodeChat", () => {
  it("shows the CLI's work with readable lines, a command's output and the files the turn changed", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Fix the failing test" },
      { type: "turn_started", turnId: "t1", model: "claude-opus-5-5", effort: "high" },
      { type: "tool_started", toolId: "c1", name: "Bash", tool: { kind: "command", command: "npm test" } },
      { type: "tool_finished", toolId: "c1", ok: false, output: "1 failed" },
      { type: "tool_started", toolId: "c2", name: "Edit", tool: { kind: "edit", path: "lib/a.ts" } },
      { type: "tool_finished", toolId: "c2", ok: true },
      { type: "text", messageId: "m1", text: "Fixed the test." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
      { type: "file_changed", path: "lib/a.ts", change: "modified", additions: 3, deletions: 1 },
    ));
    await render();
    expect(text()).toContain("Fixed the test.");
    expect(text()).toContain("Opus");
    expect(text()).toContain("1 file changed");
    await act(async () => button("Worked for").click());
    await act(async () => button("1 update").click());
    expect(text()).toContain("npm test failed");
    expect(text()).toContain("Edited lib/a.ts");
    await act(async () => button("npm test failed").click());
    expect(text()).toContain("1 failed");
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
    ), { readOnly: "other_device" });
    await render();
    const settings = [...host.querySelectorAll("[data-slot=meta-list]")].map((node) => node.textContent);
    expect(settings).toContain("Opus Deep");
    expect(settings).toContain("claude-sonnet-5-5 Light");
    expect(settings.filter((line) => line === "Opus Deep")).toHaveLength(1);
  });

  it("draws a sub-agent as a block that holds its own work", async () => {
    h.controller = controller(events(
      { type: "user_message", text: "Explore" },
      { type: "turn_started", turnId: "t1" },
      { type: "tool_started", toolId: "agent", name: "Agent", tool: { kind: "other" } },
      { type: "subagent_started", subagentId: "sub", toolId: "agent", description: "Map the API", agentType: "Explore" },
      { type: "tool_started", toolId: "r1", name: "Read", tool: { kind: "read", path: "app/api/route.ts" }, parent: "sub" } as Body,
      { type: "tool_finished", toolId: "r1", ok: true, parent: "sub" } as Body,
      { type: "subagent_finished", subagentId: "sub", status: "done", summary: "Two routes." },
      { type: "text", messageId: "m1", text: "Done." },
      { type: "turn_finished", turnId: "t1", reason: "done" },
    ));
    await render();
    await act(async () => button("Worked for").click());
    expect(text()).toContain("Map the API");
    await act(async () => button("Map the API").click());
    expect(text()).toContain("Read app/api/route.ts");
    expect(text()).toContain("Two routes.");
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

  it("lets another member read along, with no composer and no stop", async () => {
    h.controller = controller(events({ type: "user_message", text: "Go" }, { type: "turn_started", turnId: "t1" }), {
      session: { ...SESSION, owner: { id: "other", name: "Alex", avatarSeed: null } },
      readOnly: "other_member",
      busy: true,
    });
    await render();
    expect(text()).toContain("Alex's agent");
    expect(text()).toContain("Only Alex can write in this conversation.");
    expect(host.querySelector("[data-composer]")).toBeNull();
    expect(text()).toContain("Permissions: default");
    expect(text()).toContain("min-42-tests");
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
});
