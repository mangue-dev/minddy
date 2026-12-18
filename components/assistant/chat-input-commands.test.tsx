// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChatInput } from "./chat-input";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }), useAuthOptional: () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/use-semantic-mentions", () => ({ useSemanticMentions: (filtered: unknown[]) => ({ options: [...filtered], status: null }) }));

const COMMANDS = [
  { name: "compact", description: "Summarize the conversation to free up context" },
  { name: "review", description: "Review the current changes", argumentHint: "[instructions]" },
];

let host: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout: the composer measures nothing here.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ThemeProvider>
        <TooltipProvider>
          <ChatInput placeholder="Message" onSend={() => true} commands={COMMANDS} hideAttach />
        </TooltipProvider>
      </ThemeProvider>
    </NextIntlClientProvider>,
  ));
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const editor = () => host.querySelector<HTMLElement>("[contenteditable=true]")!;

/** Writes `text` as the editor's only content, the caret at its end, as typing does. */
async function type(text: string) {
  const el = editor();
  el.textContent = text;
  const node = el.firstChild!;
  const range = document.createRange();
  range.setStart(node, text.length);
  range.collapse(true);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  await act(async () => el.dispatchEvent(new Event("input", { bubbles: true })));
}

const rows = () => [...host.querySelectorAll("[data-floating-surface] button")].map((row) => row.textContent);

describe("the composer's \"/\" menu of CLI commands (MIN-1205)", () => {
  it("opens at the start of a message, best match first", async () => {
    await type("/");
    expect(rows()).toEqual([
      "/compactSummarize the conversation to free up context",
      "/review[instructions]Review the current changes",
    ]);
    await type("/rev");
    expect(rows()).toEqual(["/review[instructions]Review the current changes"]);
  });

  it("keeps the row the arrows reach in view", async () => {
    const scrolled: (string | null)[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { scrolled.push(this.textContent); };
    await type("/");
    await act(async () => editor().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    expect(scrolled.at(-1)).toBe("/review[instructions]Review the current changes");
  });

  it("stays closed after other text, where the CLI would not read a command", async () => {
    await type("Then /");
    expect(rows()).toEqual([]);
  });

  it("writes the picked command as text, ready for its arguments", async () => {
    await type("/rev");
    await act(async () => {
      host.querySelector("[data-floating-surface] button")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(editor().textContent).toBe("/review ");
    expect(rows()).toEqual([]);
  });
});
