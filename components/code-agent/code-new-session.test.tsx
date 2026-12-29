// @vitest-environment jsdom
import { act, forwardRef, useImperativeHandle, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createCodeComposerMemory, type CodeComposerMemory } from "@/lib/code-agent/composer-memory";
import type { CodeSessionStart, CodeSessionStartResult } from "@/lib/code-agent/start-session";
import { CodeComposerMemoryProvider } from "./code-composer-memory";
import { CodeNewSession } from "./code-new-session";

const h = vi.hoisted(() => ({
  start: vi.fn<(start: CodeSessionStart) => Promise<CodeSessionStartResult>>(),
  startOn: vi.fn<(deviceId: string, start: { cli: string; message: string }) => Promise<CodeSessionStartResult>>(),
  reportClone: (_cloning: boolean) => {},
  onStarted: vi.fn(),
  toast: vi.fn(),
  toastSuccess: vi.fn(),
  machine: null as unknown as Record<string, unknown>,
  bridge: {} as object | null,
  worktree: null as boolean | null,
  git: true,
  repo: true,
  capabilities: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/code-agent/start-session", () => ({
  startCodeSession: (_bridge: unknown, start: CodeSessionStart) => h.start(start),
  startCodeSessionOn: (deviceId: string, start: { cli: string; message: string }, onCloning: (cloning: boolean) => void) => {
    h.reportClone = onCloning;
    return h.startOn(deviceId, start);
  },
}));
vi.mock("@/lib/code-agent/use-code-machine-choice", () => ({ useCodeMachineChoice: () => h.machine }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeClis: () => ({ bridge: h.bridge, statuses: [{ cli: "claude", installed: true, version: "2.1.300", signedIn: true }] }),
  useCodeRepo: (projectId: string | null) => ({
    repo: h.repo && projectId ? { folderName: "website", git: h.git } : null, loaded: true, choose: vi.fn(), link: null, forget: vi.fn(),
  }),
  useCodeBridge: () => null,
  canBrowseFoldersHere: () => false,
  useCodePreferences: () => ({ cli: "claude", models: {}, permission: null, worktree: h.worktree }),
  useCodeCapabilities: () => h.capabilities,
}));
vi.mock("sonner", () => ({
  toast: { error: h.toast, success: h.toastSuccess, loading: () => "progress", dismiss: vi.fn() },
}));
vi.mock("@/lib/use-numo-mentionables", () => ({
  useNumoMentionables: () => ({ mentionables: [], links: {}, scan: () => [], onMentionQuery: () => {} }),
}));
vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [{ id: "p1", name: "Website", key: "WEB", icon_url: null }] }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("./code-model-picker", () => ({
  CodeModelPicker: ({ inline }: { inline?: boolean }) => (inline ? <span>[model]</span> : null),
  CODE_COMPOSER_PILL_CLASS: "", CODE_INLINE_PICKER_CLASS: "", CODE_INLINE_PICKER_LABEL_CLASS: "",
}));
vi.mock("./code-place-picker", () => ({
  CodePlacePicker: ({ inline, project, onMachineChange }: {
    inline?: "machine" | "project"; project: { name: string } | null; onMachineChange?: (id: string) => void;
  }) => inline ? (
    <button type="button" onClick={() => onMachineChange?.("mini")}>[{inline === "machine" ? "machine" : project?.name ?? "without a project"}]</button>
  ) : null,
}));
vi.mock("./add-machine-wizard", () => ({ AddMachineWizard: () => <div data-testid="add-machine" /> }));
vi.mock("@/components/ai-elements/conversation", () => ({
  Conversation: ({ children }: { children: ReactNode }) => <div role="log">{children}</div>,
  ConversationContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/assistant/chat-message", () => ({
  ChatMessage: ({ message }: { message: { content: string } }) => <p data-sent>{message.content}</p>,
}));
// A plain field that honours the draft contract of the real composer: it
// opens on `initialValue` or `draftHtml`, and publishes every change.
vi.mock("@/components/assistant/chat-input", () => ({
  ChatInput: forwardRef(function ChatInput(
    { initialValue, draftHtml, onDraftHtmlChange, onEmptyChange, onSend, backgroundSend, disabled, sendDisabled, contextSlot }: {
      initialValue?: string; draftHtml?: string; onDraftHtmlChange?: (html: string) => void;
      onEmptyChange?: (empty: boolean) => void;
      onSend: (text: string, attachments: []) => void; backgroundSend?: { onSend: (text: string, attachments: []) => void }; disabled?: boolean; sendDisabled?: boolean;
      contextSlot?: (attachments: { resources: []; pending: [] }) => ReactNode;
    },
    ref,
  ) {
    const field = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => ({
      fill: (text: string) => {
        if (field.current) field.current.value = text;
      },
      submit: () => {
        const text = field.current?.value ?? "";
        if (!text || disabled || sendDisabled) return;
        if (field.current) field.current.value = "";
        onSend(text, []);
      },
    }));
    return (
      <div>
        {contextSlot?.({ resources: [], pending: [] })}
        <textarea
          ref={field}
          aria-label="composer"
          disabled={disabled}
          defaultValue={draftHtml ?? initialValue ?? ""}
          onChange={(event) => {
            onDraftHtmlChange?.(event.target.value);
            onEmptyChange?.(event.target.value === "");
          }}
        />
        <button type="button" disabled={sendDisabled} onClick={() => onSend(field.current?.value ?? "", [])}>Send</button>
        <button type="button" onClick={() => {
          const text = field.current?.value ?? "";
          if (field.current) field.current.value = "";
          onEmptyChange?.(true);
          backgroundSend?.onSend(text, []);
        }}>Send behind</button>
      </div>
    );
  }),
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let memory: CodeComposerMemory;

/** The composer as the assistant's Code mode shows it, or nothing while Chat shows. */
async function render(shown: boolean, initialMessage?: string, props: Partial<Parameters<typeof CodeNewSession>[0]> = {}) {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
        <TooltipProvider>
          <CodeComposerMemoryProvider value={memory}>
            {shown ? (
              <CodeNewSession projectId="p1" origin="free" memoryKey="new:free"
                initialMessage={initialMessage} onStarted={h.onStarted} {...props} />
            ) : null}
          </CodeComposerMemoryProvider>
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  ));
}

const field = () => {
  const match = host.querySelector<HTMLTextAreaElement>('textarea[aria-label="composer"]');
  if (!match) throw new Error("No composer");
  return match;
};

async function type(text: string) {
  const input = field();
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function send(label = "Send") {
  const button = [...host.querySelectorAll("button")].find((candidate) => candidate.textContent === label);
  await act(async () => button?.click());
}

/** This computer, the desktop app, chosen for the conversation. */
const HERE = { machines: [], chosenId: "here", device: null, local: true, localId: "here", loaded: true, choose: () => {} };

/** A Mac mini online with Claude Code ready and the project's repository, chosen from a phone. */
const MAC_MINI = {
  id: "mini", kind: "runner", platform: "darwin", name: "Mac mini", icon: null, version: "0.50.0",
  clis: ["claude"], capabilities: {}, repoProjects: ["p1"], clones: false,
  seenAt: new Date().toISOString(), offlineAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  h.machine = HERE;
  h.bridge = {};
  h.worktree = null;
  h.git = true;
  h.repo = true;
  h.capabilities = null;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  memory = createCodeComposerMemory();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("a new code conversation hidden by a switch to Chat (MIN-1132)", () => {
  it("finds what was being written when Code shows again", async () => {
    await render(true);
    await type("Rename the billing module");
    await render(false);
    await render(true);
    expect(field().value).toBe("Rename the billing module");
  });

  it("keeps the person's edit of a prefilled message over the prefill", async () => {
    await render(true, "Read the pull request");
    await type("Read the pull request and fix the lint");
    await render(false);
    await render(true, "Read the pull request");
    expect(field().value).toBe("Read the pull request and fix the lint");
  });

  it("shows the conversation still starting rather than an empty composer", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true);
    await type("Add a dark theme");
    await send();
    await render(false);
    await render(true);
    expect(host.querySelector("[data-sent]")?.textContent).toBe("Add a dark theme");
    expect(field().disabled).toBe(true);
  });

  it("gives the message back with the reason once a start fails while hidden", async () => {
    let fail: (result: CodeSessionStartResult) => void = () => {};
    h.start.mockReturnValue(new Promise((resolve) => {
      fail = resolve;
    }));
    await render(true);
    await type("Add a dark theme");
    await send();
    await render(false);
    await act(async () => fail({ ok: false, reason: "clone_failed" }));
    expect(memory.starting.size).toBe(0);
    // Said where the person is, with the message to keep (MIN-1344).
    expect(h.toast).toHaveBeenCalledExactlyOnceWith(messages.CodeAgent.cloneFailedShort, expect.objectContaining({
      action: expect.objectContaining({ label: messages.CodeAgent.copyMessage }) }));
    await render(true);
    expect(host.textContent).toContain(messages.CodeAgent.cloneFailed);
    expect(host.querySelector("[data-sent]")).toBeNull();
    expect(field().value).toBe("Add a dark theme");
    expect(field().disabled).toBe(false);
  });

  it("lets the surface that shows the failed conversation come back to it instead of notifying (MIN-1344)", async () => {
    let fail: (result: CodeSessionStartResult) => void = () => {};
    h.start.mockReturnValue(new Promise((resolve) => { fail = resolve; }));
    const onFailed = vi.fn(() => true);
    await render(true, undefined, { onFailed });
    await type("Add a dark theme");
    await send();
    await render(false);
    await act(async () => fail({ ok: false, reason: "clone_failed", sessionId: "s1" }));
    expect(onFailed).toHaveBeenCalledExactlyOnceWith("s1");
    expect(h.toast).not.toHaveBeenCalled();
  });

  it("hears a failure reached while it was shown again", async () => {
    let fail: (result: CodeSessionStartResult) => void = () => {};
    h.start.mockReturnValue(new Promise((resolve) => {
      fail = resolve;
    }));
    await render(true);
    await type("Add a dark theme");
    await send();
    await render(false);
    await render(true);
    await act(async () => fail({ ok: false, reason: "failed", message: "spawn claude ENOENT" }));
    expect(host.querySelector("[data-sent]")).toBeNull();
    expect(field().disabled).toBe(false);
    expect(host.textContent).toContain("spawn claude ENOENT");
    expect(h.toast).not.toHaveBeenCalled();
  });
});

describe("a code conversation started in the background (MIN-1333)", () => {
  const inBackground = () => {
    let finish: (result: CodeSessionStartResult) => void = () => {};
    h.start.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    return (result: CodeSessionStartResult) => act(async () => finish(result));
  };

  it("starts without opening, and leaves the composer free for the next message", async () => {
    const finish = inBackground();
    await render(true);
    await type("Add a dark theme");
    await send("Send behind");
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({ message: "Add a dark theme" }));
    expect(host.querySelector("[data-sent]")).toBeNull();
    expect(field().disabled).toBe(false);
    await type("Fix the lint");
    await finish({ ok: true, sessionId: "s1", session: { id: "s1" } as never });
    expect(h.onStarted).not.toHaveBeenCalled();
    expect(field().value).toBe("Fix the lint");
    expect(h.toastSuccess).toHaveBeenCalledExactlyOnceWith(messages.CodeAgent.backgroundStarted, { id: "progress" });
  });

  it("starts here even where a message is handed to the assistant", async () => {
    inBackground();
    const onSend = vi.fn();
    await render(true, undefined, { onSend });
    await type("Add a dark theme");
    await send("Send behind");
    expect(onSend).not.toHaveBeenCalled();
    expect(h.start).toHaveBeenCalledOnce();
  });

  it("gives a failed message back to an empty composer, with the reason", async () => {
    const finish = inBackground();
    await render(true);
    await type("Add a dark theme");
    await send("Send behind");
    await finish({ ok: false, reason: "clone_failed" });
    expect(field().value).toBe("Add a dark theme");
    expect(host.textContent).toContain(messages.CodeAgent.cloneFailed);
    expect(h.toast).not.toHaveBeenCalled();
  });

  it("never replaces what was written since with a failed message", async () => {
    const finish = inBackground();
    await render(true);
    await type("Add a dark theme");
    await send("Send behind");
    await type("Fix the lint");
    await finish({ ok: false, reason: "clone_failed" });
    expect(field().value).toBe("Fix the lint");
    expect(h.toast).toHaveBeenCalledExactlyOnceWith(messages.CodeAgent.cloneFailedShort, expect.objectContaining({
      action: expect.objectContaining({ label: messages.CodeAgent.copyMessage }) }));
  });

  it("asks Build's kind of the first message only", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true, "Plan it", { initialTurnKind: "plan" });
    await send("Send behind");
    await type("Fix the lint");
    await send("Send behind");
    expect(h.start.mock.calls.map(([start]) => start.turnKind)).toEqual(["plan", "work"]);
  });
});

describe("where a new code conversation works (MIN-1233)", () => {
  const fork = { origin: "pull_request" as const, pullRequestId: "pr1", branch: "feat", fromFork: true, autoSend: true };

  it("starts in the repository folder until Worktree is on", async () => {
    h.start.mockResolvedValue({ ok: false, reason: "failed" });
    for (const [worktree, asked] of [[null, false], [true, true], [false, false]] as const) {
      h.worktree = worktree;
      await render(false);
      await render(true);
      await type("Add a dark theme");
      await send();
      expect(h.start).toHaveBeenLastCalledWith(expect.objectContaining({ worktree: asked }));
    }
  });

  it("never asks for a worktree of a folder without git, a fork's pull request included (MIN-1291)", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    h.worktree = true;
    h.git = false;
    await render(true, "Review it", fork);
    expect(host.textContent).not.toContain(messages.CodeAgent.worktreeFork);
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({ worktree: false }));
  });

  it("starts on a fork's pull request in the folder, and says why it cannot in a worktree", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    h.worktree = true;
    await render(true, "Review it", fork);
    expect(host.textContent).toContain(messages.CodeAgent.worktreeFork);
    expect(h.start).not.toHaveBeenCalled();
    // The switch off, the message goes.
    h.worktree = false;
    await render(true, "Review it", fork);
    expect(host.textContent).not.toContain(messages.CodeAgent.worktreeFork);
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({ fromFork: true, worktree: false }));
  });
});

describe("a new code conversation on another machine (MIN-1212)", () => {
  beforeEach(() => {
    h.machine = { machines: [MAC_MINI], chosenId: "mini", device: MAC_MINI, local: false, localId: null, loaded: true, choose: () => {} };
  });

  it("starts on the chosen machine with the CLI it declared", async () => {
    h.startOn.mockReturnValue(new Promise(() => {}));
    await render(true);
    await type("Add a dark theme");
    await send();
    expect(h.start).not.toHaveBeenCalled();
    expect(h.startOn).toHaveBeenCalledWith("mini", expect.objectContaining({ cli: "claude", message: "Add a dark theme" }));
  });

  it("keeps the message on screen while the machine clones the repository, hidden and back included, then says why it failed (MIN-1344)", async () => {
    let finish: (result: CodeSessionStartResult) => void = () => {};
    h.startOn.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await render(true);
    await type("Add a dark theme");
    await send();
    expect(host.textContent).not.toContain(messages.CodeAgent.cloning);
    await render(false);
    await render(true);
    await act(async () => h.reportClone(true));
    expect(host.querySelector("[data-sent]")?.textContent).toBe("Add a dark theme");
    expect(host.textContent).toContain(messages.CodeAgent.cloning);
    expect(host.textContent).toContain(messages.CodeAgent.cloningWait);
    await act(async () => finish({ ok: false, reason: "clone_failed" }));
    expect(host.textContent).not.toContain(messages.CodeAgent.cloning);
    expect(host.textContent).toContain(messages.CodeAgent.cloneFailed);
  });

  it("says the repository is missing on a desktop app elsewhere, and offers no folder to choose here", async () => {
    h.machine = { ...h.machine, device: { ...MAC_MINI, kind: "desktop", repoProjects: [] } };
    await render(true);
    expect(host.textContent).toContain(messages.CodeAgent.remoteRepoMissing);
    expect(host.textContent).not.toContain(messages.Settings.codeRepoChoose);
  });

  it("offers to browse a runner's folders when the repository is missing there", async () => {
    h.machine = { ...h.machine, device: { ...MAC_MINI, repoProjects: [] } };
    await render(true);
    expect(host.textContent).toContain(messages.CodeAgent.remoteRepoMissing);
    expect(host.textContent).toContain(messages.Settings.codeRepoChoose);
  });

  it("lets a machine that clones repositories start without one", async () => {
    h.machine = { ...h.machine, device: { ...MAC_MINI, repoProjects: [], clones: true } };
    await render(true);
    expect(host.textContent).not.toContain(messages.CodeAgent.remoteRepoMissing);
  });
});

describe("a new conversation on a computer behind minddy (MIN-1352)", () => {
  it("offers the update over the composer, which still sends", async () => {
    const behind = { ...MAC_MINI, version: "0.49.0", owner: null };
    h.machine = { machines: [behind], chosenId: "mini", device: behind, local: false, localId: null, loaded: true, choose: () => {} };
    h.bridge = null;
    h.startOn.mockReturnValue(new Promise(() => {}));
    await render(true);
    expect(host.textContent).toContain("Mac mini isn't up to date.");
    await type("Add a dark theme");
    await send();
    expect(h.startOn).toHaveBeenCalledOnce();
    // On its way, the conversation keeps its computer: nothing left to choose.
    expect(host.textContent).not.toContain("isn't up to date.");
  });
});

describe("a new code conversation with no computer to run it (MIN-1214)", () => {
  const HOURS_AGO = new Date(Date.now() - 3 * 3_600_000).toISOString();
  const WINDOWS_PC = { ...MAC_MINI, id: "pc", platform: "win32", name: null, seenAt: HOURS_AGO };
  const nowhere = (machines: object[]) => ({
    machines, chosenId: null, device: null, local: false, localId: null, loaded: true, choose: () => {},
  });
  const composer = () => host.querySelector('textarea[aria-label="composer"]');
  const addButton = () => [...host.querySelectorAll("button")]
    .find((button) => button.textContent === messages.CodeMachines.addMachine);

  beforeEach(() => {
    h.bridge = null;
  });

  it("says no computer is connected, and opens the wizard to add one", async () => {
    h.machine = nowhere([]);
    await render(true);
    expect(composer()).toBeNull();
    expect(host.textContent).toContain(messages.CodeMachines.noneConnected);
    expect(host.querySelector('[data-testid="add-machine"]')).toBeNull();
    await act(async () => addButton()?.click());
    expect(host.querySelector('[data-testid="add-machine"]')).not.toBeNull();
  });

  it("names the computer that is not online, and when it was last seen", async () => {
    h.machine = nowhere([WINDOWS_PC]);
    await render(true);
    expect(composer()).toBeNull();
    expect(host.textContent).toContain("Your computer isn't online");
    expect(host.textContent).toContain(messages.CodeMachines.defaultNameWindows);
    expect(host.textContent).toContain("Seen 3 hours ago");
    expect(addButton()).toBeDefined();
  });

  it("says none of several computers is online", async () => {
    h.machine = nowhere([{ ...MAC_MINI, seenAt: HOURS_AGO }, WINDOWS_PC]);
    await render(true);
    expect(host.textContent).toContain("None of your computers is online");
    expect(host.textContent).toContain("Mac mini");
  });

  it("says no CLI is ready on a computer online without one", async () => {
    h.machine = nowhere([{ ...MAC_MINI, clis: [] }]);
    await render(true);
    expect(host.textContent).toContain("No CLI is ready on your online computer");
    expect(host.textContent).toContain(messages.CodeMachines.noCliReady);
  });

  it("gives way to the composer once a computer comes online", async () => {
    h.machine = nowhere([WINDOWS_PC]);
    await render(true);
    expect(composer()).toBeNull();
    const online = { ...WINDOWS_PC, seenAt: new Date().toISOString() };
    h.machine = { ...nowhere([online]), chosenId: "pc", device: online };
    await render(true);
    expect(composer()).not.toBeNull();
    expect(host.textContent).not.toContain("isn't online");
  });

  it("says nothing before the machines are read", async () => {
    h.machine = { ...nowhere([]), loaded: false };
    await render(true);
    expect(host.textContent).not.toContain(messages.CodeMachines.noneConnected);
    expect(composer()).toBeNull();
  });
});

describe("the start screen of the Agents page (MIN-1234)", () => {
  const sentence = () => [...host.querySelectorAll("h1, h1 + p")].map((line) => line.textContent);

  it("says what will work, where, and whether in a worktree", async () => {
    await render(true, undefined, { intro: true });
    expect(sentence()).toEqual(["What should [model] work on?", "It runs on [machine], in [Website]"]);
    // The switch is in the popover a picker of the sentence opened: that picker stays mounted.
    const pickers = [...host.querySelectorAll("h1 + p button")];
    h.worktree = true;
    await render(true, undefined, { intro: true });
    expect(sentence()[1]).toBe("It runs on [machine], in a worktree of [Website]");
    expect([...host.querySelectorAll("h1 + p button")]).toEqual(pickers);
    expect(pickers.every((picker) => picker.isConnected)).toBe(true);
  });

  it("chooses the computer from the sentence", async () => {
    const choose = vi.fn();
    h.machine = { ...HERE, choose };
    await render(true, undefined, { intro: true });
    await act(async () => [...host.querySelectorAll("button")].find((button) => button.textContent === "[machine]")?.click());
    expect(choose).toHaveBeenCalledWith("mini");
  });

  it("leaves the sentence for the message once it is sent, and out of other surfaces", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true, undefined, { intro: true });
    await type("Add a dark theme");
    await send();
    expect(host.querySelector("h1")).toBeNull();
    expect(host.querySelector("[data-sent]")?.textContent).toBe("Add a dark theme");
    await render(false);
    memory = createCodeComposerMemory();
    await render(true);
    expect(host.querySelector("h1")).toBeNull();
  });
});

describe("the model a conversation starts on (MIN-1234)", () => {
  const glm = { id: "openrouter/z-ai/glm-5", label: "GLM 5", efforts: [], provider: { id: "openrouter", label: "OpenRouter" } };

  it("is the one the CLI's default stands for, sent by its own id", async () => {
    h.capabilities = { defaultModel: "default", models: [
      { id: "default", label: "Default (recommended)", resolvedId: "claude-opus-5-5", efforts: ["medium", "high"] },
      { id: "opus", label: "Opus 5.5", resolvedId: "claude-opus-5-5", efforts: ["medium", "high"] },
    ] };
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true);
    await type("Add a dark theme");
    await send();
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({ model: "opus", effort: "medium" }));
  });

  it("is chosen first when the CLI names no default: a message sent on its own waits in the field", async () => {
    h.capabilities = { defaultModel: null, models: [glm] };
    await render(true, "Fix the login page", { autoSend: true });
    await send();
    expect(h.start).not.toHaveBeenCalled();
    expect(field().value).toBe("Fix the login page");
    // The picker asks for it: no warning on top.
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });
});

describe("a message about to leave on its own (MIN-1405)", () => {
  const page = { projectId: "p1", issueId: "i1", issueIdentifier: "WEB-12", issueTitle: "Dark theme" };

  it("never shows in the composer, from the check that lets it leave to its start", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true, "Implement WEB-12", { autoSend: "checking", pageContext: page });
    expect(field().value).toBe("");
    expect(field().disabled).toBe(true);
    expect(host.querySelector(".context-pill")).toBeNull();
    expect(h.start).not.toHaveBeenCalled();
    await render(true, "Implement WEB-12", { autoSend: true, pageContext: page });
    expect(h.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: "Implement WEB-12", context: page }));
    expect(host.querySelector("[data-sent]")?.textContent).toBe("Implement WEB-12");
    expect(field().value).toBe("");
  });

  it("is written in once something prevents its start, for the person to edit", async () => {
    await render(true, "Implement WEB-12", { autoSend: "checking" });
    h.capabilities = { defaultModel: null, models: [{ id: "glm", label: "GLM", efforts: [] }] };
    await render(true, "Implement WEB-12", { autoSend: "checking" });
    expect(field().value).toBe("Implement WEB-12");
    expect(field().disabled).toBe(false);
  });

  it("does not replace what the person made of it when the composer shows again", async () => {
    h.capabilities = { defaultModel: null, models: [{ id: "glm", label: "GLM", efforts: [] }] };
    await render(true, "Implement WEB-12", { autoSend: true });
    await type("Implement WEB-12 without the tests");
    await render(false);
    await render(true, "Implement WEB-12", { autoSend: true });
    expect(field().value).toBe("Implement WEB-12 without the tests");
  });

  const file = { kind: "file" as const, file_name: "mockup.png", storage_path: "chat/u1/mockup.png", mime_type: "image/png", size_bytes: 12 };

  it("leaves as the person edited it once what prevented its start is lifted, with its files", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    h.capabilities = { defaultModel: null, models: [{ id: "glm", label: "GLM", efforts: [] }] };
    await render(true, "Implement WEB-12", { autoSend: true, initialAttachments: [file] });
    await type("Implement WEB-12 without the tests");
    expect(h.start).not.toHaveBeenCalled();
    h.capabilities = null;
    await render(true, "Implement WEB-12", { autoSend: true, initialAttachments: [file] });
    expect(h.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      message: "Implement WEB-12 without the tests", attachments: [expect.objectContaining({ file_name: "mockup.png" })],
    }));
  });

  it("does not leave once the person erased it", async () => {
    h.capabilities = { defaultModel: null, models: [{ id: "glm", label: "GLM", efforts: [] }] };
    await render(true, "Implement WEB-12", { autoSend: true });
    await type("");
    h.capabilities = null;
    await render(true, "Implement WEB-12", { autoSend: true });
    expect(h.start).not.toHaveBeenCalled();
    expect(field().disabled).toBe(false);
  });

  it("comes back to the composer when its start fails", async () => {
    h.start.mockResolvedValue({ ok: false, reason: "clone_failed" });
    await render(true, "Implement WEB-12", { autoSend: true });
    expect(h.start).toHaveBeenCalledOnce();
    expect(field().value).toBe("Implement WEB-12");
    expect(field().disabled).toBe(false);
  });
});

describe("the context a new code conversation starts with (MIN-1290)", () => {
  const page = { projectId: "p1", issueId: "i1", issueIdentifier: "WEB-12", issueTitle: "Dark theme" };
  const pill = (label: string) => [...host.querySelectorAll<HTMLElement>(".context-pill")]
    .find((candidate) => candidate.textContent?.includes(label));
  const ignore = async (label: string) => act(async () => pill(label)?.querySelector("button")?.click());

  it("shows what is on screen as pills and sends it with the first message", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true, undefined, { pageContext: page });
    expect(pill("Website")).toBeTruthy();
    expect(pill("WEB-12")).toBeTruthy();
    await type("Fix this");
    await send();
    expect(h.start.mock.lastCall?.[0].context).toEqual(page);
    // They are on the message from now on.
    expect(pill("WEB-12")).toBeUndefined();
  });

  it("leaves out a pill turned off, still off after a switch to Chat, until the conversation starts", async () => {
    h.start.mockResolvedValue({ ok: true, sessionId: "s1", session: { id: "s1" } as never });
    await render(true, undefined, { pageContext: page });
    await ignore("WEB-12");
    await render(false);
    await render(true, undefined, { pageContext: page });
    await type("Fix this");
    await send();
    expect(h.start.mock.lastCall?.[0].context).toEqual({ projectId: "p1" });
    expect(memory.ignoredContext.size).toBe(0);
  });

  it("says that nothing is attached once every pill is off", async () => {
    h.start.mockReturnValue(new Promise(() => {}));
    await render(true);
    await ignore("Website");
    await type("Fix this");
    await send();
    expect(h.start.mock.lastCall?.[0].context).toEqual({});
  });
});

describe("a new code conversation without a folder (MIN-1308)", () => {
  const button = (text: string) => [...host.querySelectorAll("button")].find((candidate) => candidate.textContent === text);
  const onIssue = { origin: "issue" as const, issueId: "i1", branch: "web-12", memoryKey: "new:issue:i1" };

  beforeEach(() => {
    h.bridge = { withoutFolder: true };
    h.start.mockReturnValue(new Promise(() => {}));
  });

  it("starts without a project, in no worktree, and says so in the start screen's sentence", async () => {
    h.worktree = true;
    await render(true, undefined, { projectId: null, intro: true });
    expect(host.querySelector("h1 + p")?.textContent).toBe("It runs on [machine], [without a project]");
    await type("Plan a trip");
    await send();
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({
      projectId: null, withoutFolder: true, worktree: false, context: {},
    }));
  });

  it("starts a project's own conversation without a folder when this computer has none, and in it once there is one", async () => {
    h.repo = false;
    await render(true);
    expect(host.textContent).not.toContain(messages.CodeAgent.repoMissingTitle);
    await type("What does this project do?");
    await send();
    expect(h.start).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: "p1", withoutFolder: true }));

    h.repo = true;
    memory = createCodeComposerMemory();
    await render(false);
    await render(true);
    await type("Fix the login page");
    await send();
    expect(h.start).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: "p1", withoutFolder: false }));
  });

  it("asks before it works on an issue without the project's folder, then sends the message that waited", async () => {
    h.repo = false;
    await render(true, "Implement WEB-12", { ...onIssue, autoSend: true });
    expect(host.textContent).toContain(messages.CodeAgent.repoMissingTitle);
    expect(button(messages.Settings.codeRepoChoose)).toBeDefined();
    expect(h.start).not.toHaveBeenCalled();
    await act(async () => button(messages.CodeAgent.continueWithoutFolder)?.click());
    expect(h.start).toHaveBeenCalledWith(expect.objectContaining({
      origin: "issue", issueId: "i1", withoutFolder: true, message: "Implement WEB-12",
    }));
  });

  it("keeps that choice through a switch to Chat, for this project alone", async () => {
    h.repo = false;
    await render(true, undefined, onIssue);
    await act(async () => button(messages.CodeAgent.continueWithoutFolder)?.click());
    await render(false);
    await render(true, undefined, onIssue);
    expect(host.textContent).not.toContain(messages.CodeAgent.repoMissingTitle);
    await render(false);
    await render(true, undefined, { ...onIssue, projectId: "p2" });
    expect(host.textContent).toContain(messages.CodeAgent.repoMissingTitle);
  });

  it("offers it nowhere an older app would use the folder all the same, and starts nothing without a project there", async () => {
    h.bridge = {};
    h.repo = false;
    await render(true);
    expect(host.textContent).toContain(messages.CodeAgent.repoMissingTitle);
    expect(button(messages.CodeAgent.continueWithoutFolder)).toBeUndefined();
    await render(true, undefined, { projectId: null });
    expect(host.textContent).toContain(messages.CodeAgent.withoutFolderUnsupported);
    expect(button("Send")?.disabled).toBe(true);
  });

  it("goes by another computer's version", async () => {
    const on = (version: string) => ({ ...HERE, machines: [], chosenId: "mini", local: false, localId: null,
      device: { ...MAC_MINI, version, repoProjects: [] } });
    h.machine = on("0.60.1");
    await render(true, undefined, onIssue);
    expect(button(messages.CodeAgent.continueWithoutFolder)).toBeUndefined();
    h.machine = on("0.60.2");
    await render(true, undefined, onIssue);
    h.startOn.mockReturnValue(new Promise(() => {}));
    await act(async () => button(messages.CodeAgent.continueWithoutFolder)?.click());
    await type("Implement WEB-12");
    await send();
    expect(h.startOn).toHaveBeenCalledWith("mini", expect.objectContaining({ withoutFolder: true }));
  });
});
