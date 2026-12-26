// @vitest-environment jsdom
//
// Which key sends a message (MIN-1333): Enter, unless the account or a touch
// screen says otherwise, and the key that sends it in the background.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SendMode } from "@/lib/keyboard/send-shortcut";
import { SendModeProvider } from "@/lib/keyboard/use-send-mode";
import { ChatInput } from "./chat-input";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }), useAuthOptional: () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/use-semantic-mentions", () => ({ useSemanticMentions: (filtered: unknown[]) => ({ options: [...filtered], status: null }) }));
vi.mock("@/lib/use-ai-availability", () => ({ useDictationAvailable: () => false }));
vi.mock("@/lib/use-attachment-uploads", () => ({
  useAttachmentUploads: () => ({ pending: [], inputs: [], uploading: false, addFiles: () => {}, remove: () => {}, clear: () => {} }),
}));

let host: HTMLDivElement;
let root: Root;
let touch: boolean;
const onSend = vi.fn();
const onBackground = vi.fn();

beforeEach(() => {
  touch = false;
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout: the composer measures nothing here.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: touch && query === "(pointer: coarse)", addEventListener() {}, removeEventListener() {},
  }));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function press(modifiers: KeyboardEventInit, { mode = "enter", background = true }: { mode?: SendMode; background?: boolean } = {}) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ThemeProvider>
        <TooltipProvider>
          <SendModeProvider mode={mode}>
            <ChatInput onSend={onSend} initialValue="Fix the lint"
              backgroundSend={background ? { label: "Start in the background", onSend: onBackground } : undefined} />
          </SendModeProvider>
        </TooltipProvider>
      </ThemeProvider>
    </NextIntlClientProvider>,
  ));
  const field = host.querySelector<HTMLElement>("[role=textbox]")!;
  await act(async () => {
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...modifiers }));
  });
  return field;
}

it("sends on Enter", async () => {
  await press({});
  expect(onSend).toHaveBeenCalledOnce();
  expect(onBackground).not.toHaveBeenCalled();
});

it("sends in the background on ⌘Enter and empties the composer", async () => {
  const field = await press({ metaKey: true });
  expect(onBackground).toHaveBeenCalledExactlyOnceWith("Fix the lint", []);
  expect(onSend).not.toHaveBeenCalled();
  expect(field.textContent).toBe("");
});

it("sends on ⌘Enter where nothing starts in the background", async () => {
  await press({ metaKey: true }, { background: false });
  expect(onSend).toHaveBeenCalledOnce();
});

it("keeps ⌘Enter as the send key of an account that chose it, and adds Shift for the background", async () => {
  await press({ metaKey: true }, { mode: "mod-enter" });
  expect(onSend).toHaveBeenCalledOnce();
  expect(onBackground).not.toHaveBeenCalled();
});

it("sends in the background on ⌘⇧Enter for that account", async () => {
  await press({ metaKey: true, shiftKey: true }, { mode: "mod-enter" });
  expect(onBackground).toHaveBeenCalledOnce();
  expect(onSend).not.toHaveBeenCalled();
});

it("breaks the line on Enter on a touch screen", async () => {
  touch = true;
  await press({});
  expect(onSend).not.toHaveBeenCalled();
});
