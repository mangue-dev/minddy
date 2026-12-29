// @vitest-environment jsdom
import { act, createRef, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChatInput, type ChatInputHandle } from "./chat-input";

const addFiles = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }), useAuthOptional: () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/use-semantic-mentions", () => ({ useSemanticMentions: (filtered: unknown[]) => ({ options: [...filtered], status: null }) }));
vi.mock("@/lib/use-ai-availability", () => ({ useDictationAvailable: () => true }));
vi.mock("@/lib/use-attachment-uploads", () => ({
  useAttachmentUploads: () => ({ pending: [], uploading: false, addFiles, remove: () => {}, clear: () => {} }),
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout: the composer measures nothing here.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  addFiles.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(disabled: boolean, props: Partial<ComponentProps<typeof ChatInput>> = {}) {
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ThemeProvider>
        <TooltipProvider>
          <ChatInput placeholder="This computer is offline." onSend={() => true} disabled={disabled} {...props} />
        </TooltipProvider>
      </ThemeProvider>
    </NextIntlClientProvider>,
  ));
}

async function dropFile() {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", {
    value: { files: [new File(["a"], "a.txt", { type: "text/plain" })], types: ["Files"] },
  });
  await act(async () => host.querySelector(".chat-input-surface")!.dispatchEvent(event));
}

it("turns off typing, files and dictation, and keeps the placeholder that says why", async () => {
  await render(true);
  const field = host.querySelector<HTMLElement>("[role=textbox]")!;
  expect(field.getAttribute("contenteditable")).toBe("false");
  expect(field.getAttribute("aria-disabled")).toBe("true");
  expect(field.getAttribute("aria-placeholder")).toBe("This computer is offline.");
  for (const label of ["Add files", "Voice dictation"]) {
    expect(host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)?.disabled).toBe(true);
  }
  await dropFile();
  expect(addFiles).not.toHaveBeenCalled();
});

it("takes a dropped file when it is available", async () => {
  await render(false);
  await dropFile();
  expect(addFiles).toHaveBeenCalledOnce();
});

it("submits what it holds, a prepared prompt unchanged, and nothing while it cannot send (MIN-1405)", async () => {
  const input = createRef<ChatInputHandle>();
  const onSend = vi.fn();
  const prompt = "Implement minddy issue WEB-12.\n\nFirst call `minddy_get_issue`, then follow the *brief* it returns.\n- Project (id: p1)\n  - Issue";
  await render(false, { ref: input, onSend, sendDisabled: true });
  await act(async () => input.current?.fill(prompt));
  await act(async () => input.current?.submit());
  expect(onSend).not.toHaveBeenCalled();
  await render(false, { ref: input, onSend });
  await act(async () => input.current?.submit());
  expect(onSend).toHaveBeenCalledOnce();
  expect(onSend.mock.lastCall?.[0]).toBe(prompt);
  expect(host.querySelector("[role=textbox]")?.textContent).toBe("");
  await act(async () => input.current?.submit());
  expect(onSend).toHaveBeenCalledOnce();
});

it("is empty again once filled with nothing (MIN-1405)", async () => {
  const input = createRef<ChatInputHandle>();
  const onEmptyChange = vi.fn();
  await render(false, { ref: input, onEmptyChange });
  await act(async () => input.current?.fill("Implement WEB-12"));
  expect(onEmptyChange).toHaveBeenLastCalledWith(false);
  await act(async () => input.current?.fill(""));
  expect(onEmptyChange).toHaveBeenLastCalledWith(true);
});
