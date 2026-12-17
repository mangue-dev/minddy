// @vitest-environment jsdom
import { act, forwardRef, useImperativeHandle, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createCodeComposerMemory, type CodeComposerMemory } from "@/lib/code-agent/composer-memory";
import type { CodeSessionStartResult } from "@/lib/code-agent/start-session";
import { CodeComposerMemoryProvider } from "./code-composer-memory";
import { CodeNewSession } from "./code-new-session";

const h = vi.hoisted(() => ({
  start: vi.fn<() => Promise<CodeSessionStartResult>>(),
  onStarted: vi.fn(),
}));

vi.mock("@/lib/code-agent/start-session", () => ({ startCodeSession: () => h.start() }));
vi.mock("@/lib/code-agent/use-code-desktop", () => ({
  useCodeClis: () => ({ bridge: {}, statuses: [{ cli: "claude", installed: true, version: "2.1.300", signedIn: true }] }),
  useCodeRepo: () => ({ repo: { name: "website" }, loaded: true, choose: vi.fn(), forget: vi.fn() }),
  useCodePreferences: () => ({ cli: "claude", models: {}, permission: null }),
  useCodeCapabilities: () => null,
}));
vi.mock("@/lib/use-numo-mentionables", () => ({
  useNumoMentionables: () => ({ mentionables: [], links: {}, scan: () => [], onMentionQuery: () => {} }),
}));
vi.mock("@/lib/projects-context", () => ({
  useProjects: () => ({ projects: [{ id: "p1", name: "Website", key: "WEB", icon_url: null }] }),
}));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => null }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("./code-model-picker", () => ({ CodeModelPicker: () => null, CODE_COMPOSER_PILL_CLASS: "" }));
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
    { initialValue, draftHtml, onDraftHtmlChange, onSend, disabled }: {
      initialValue?: string; draftHtml?: string; onDraftHtmlChange?: (html: string) => void;
      onSend: (text: string) => void; disabled?: boolean;
    },
    ref,
  ) {
    const field = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => ({
      fill: (text: string) => {
        if (field.current) field.current.value = text;
      },
    }));
    return (
      <div>
        <textarea
          ref={field}
          aria-label="composer"
          disabled={disabled}
          defaultValue={draftHtml ?? initialValue ?? ""}
          onChange={(event) => onDraftHtmlChange?.(event.target.value)}
        />
        <button type="button" onClick={() => onSend(field.current?.value ?? "")}>Send</button>
      </div>
    );
  }),
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let memory: CodeComposerMemory;

/** The composer as the assistant's Code mode shows it, or nothing while Chat shows. */
async function render(shown: boolean, initialMessage?: string) {
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
        <TooltipProvider>
          <CodeComposerMemoryProvider value={memory}>
            {shown ? (
              <CodeNewSession projectId="p1" origin="free" memoryKey="new:free"
                initialMessage={initialMessage} onStarted={h.onStarted} />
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

async function send() {
  const button = [...host.querySelectorAll("button")].find((candidate) => candidate.textContent === "Send");
  await act(async () => button?.click());
}

beforeEach(() => {
  vi.clearAllMocks();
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
    await act(async () => fail({ ok: false, reason: "no_repo" }));
    expect(memory.starting.size).toBe(0);
    await render(true);
    expect(host.querySelector("[data-sent]")).toBeNull();
    expect(field().value).toBe("Add a dark theme");
    expect(field().disabled).toBe(false);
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
  });
});
