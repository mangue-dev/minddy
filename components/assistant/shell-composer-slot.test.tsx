// @vitest-environment jsdom
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatInputHandle } from "./chat-input";
import { ShellComposerSlotContext, useComposerFocusOnOpen, useShellComposerSlot, useShellComposers } from "./shell-composer-slot";

const numo = { append: vi.fn() } as unknown as ChatInputHandle;
const code = { append: vi.fn() } as unknown as ChatInputHandle;
let shown: () => ChatInputHandle | null = () => null;

function CodeComposer({ present }: { present: boolean }) {
  const ref = useRef<ChatInputHandle | null>(null);
  // A question or a reader's view leaves no composer in place.
  ref.current = present ? code : null;
  useShellComposerSlot(ref);
  return null;
}

function Shell({ codeActive, pane }: { codeActive: boolean; pane: "composer" | "none" | "question" }) {
  const numoRef = useRef<ChatInputHandle | null>(numo);
  const composers = useShellComposers(numoRef, codeActive);
  shown = composers.shown;
  return (
    <ShellComposerSlotContext.Provider value={composers.register}>
      {codeActive && pane !== "none" ? <CodeComposer present={pane === "composer"} /> : null}
    </ShellComposerSlotContext.Provider>
  );
}

let root: ReturnType<typeof createRoot>;
const render = (codeActive: boolean, pane: "composer" | "none" | "question" = "composer") =>
  act(async () => root.render(<Shell codeActive={codeActive} pane={pane} />));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("the composer a burst typed in the assistant goes to (MIN-1132)", () => {
  it("is Numo's in Chat", async () => {
    await render(false);
    expect(shown()).toBe(numo);
  });

  it("is the code conversation's in Code", async () => {
    await render(true);
    expect(shown()).toBe(code);
  });

  it("is none in Code while a question takes the composer's place, so keys stay shortcuts", async () => {
    await render(true, "question");
    expect(shown()).toBeNull();
  });

  it("is Numo's again once back in Chat", async () => {
    await render(true);
    await render(false);
    expect(shown()).toBe(numo);
    await render(true, "none");
    expect(shown()).toBeNull();
  });
});

describe("a conversation opened to write in it", () => {
  const focus = vi.fn();
  function Opened({ ready, wanted = true }: { ready: boolean; wanted?: boolean }) {
    const ref = useRef<ChatInputHandle | null>(null);
    ref.current = ready ? { focus } as unknown as ChatInputHandle : null;
    useComposerFocusOnOpen(ref, wanted);
    return null;
  }
  const open = (ready: boolean, wanted?: boolean) => act(async () => root.render(<Opened ready={ready} wanted={wanted} />));
  beforeEach(() => focus.mockClear());

  it("focuses its composer once, as soon as it is there", async () => {
    await open(false);
    expect(focus).not.toHaveBeenCalled();
    await open(true);
    await open(true);
    expect(focus).toHaveBeenCalledOnce();
  });

  it("leaves the focus to a field the person moved to, and to any other opening", async () => {
    const field = document.createElement("input");
    document.body.append(field);
    field.focus();
    await open(true);
    field.remove();
    await open(true);
    expect(focus).not.toHaveBeenCalled();
    await act(async () => root.render(<Opened key="other" ready wanted={false} />));
    expect(focus).not.toHaveBeenCalled();
  });
});
