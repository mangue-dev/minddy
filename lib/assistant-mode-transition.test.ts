// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ASSISTANT_MODE_SCOPE_ATTRIBUTE,
  ASSISTANT_MODE_SWITCHING_ATTRIBUTE,
  switchAssistantMode,
} from "./assistant-mode-transition";

function assistant(): { scope: HTMLElement; tabs: HTMLElement } {
  const scope = document.createElement("div");
  scope.setAttribute(ASSISTANT_MODE_SCOPE_ATTRIBUTE, "");
  const tabs = document.createElement("div");
  scope.append(tabs);
  return { scope, tabs };
}

/** A browser with view transitions: the update runs at once, the end when `end` is called. */
function withViewTransitions() {
  const ends: (() => void)[] = [];
  const startViewTransition = vi.fn((update: () => void) => {
    update();
    let end = () => {};
    const finished = new Promise<void>((resolve) => {
      end = resolve;
    });
    ends.push(end);
    return { finished };
  });
  Object.defineProperty(document, "startViewTransition", { value: startViewTransition, configurable: true });
  return { startViewTransition, ends };
}

afterEach(() => {
  Reflect.deleteProperty(document, "startViewTransition");
  vi.unstubAllGlobals();
});

describe("switching an assistant between Chat and Code (MIN-1132)", () => {
  it("switches at once where the browser has no view transitions", () => {
    const { scope, tabs } = assistant();
    const update = vi.fn();
    switchAssistantMode(tabs, "code", update);
    expect(update).toHaveBeenCalledOnce();
    expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(false);
  });

  it("switches at once with reduced motion", () => {
    const { startViewTransition } = withViewTransitions();
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    const { tabs } = assistant();
    const update = vi.fn();
    switchAssistantMode(tabs, "code", update);
    expect(update).toHaveBeenCalledOnce();
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("names the switching assistant's composer for the length of the switch only", async () => {
    const { startViewTransition, ends } = withViewTransitions();
    const { scope, tabs } = assistant();
    const update = vi.fn(() => {
      expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(true);
    });
    switchAssistantMode(tabs, "code", update);
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
    ends[0]();
    await Promise.resolve();
    await Promise.resolve();
    expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(false);
  });

  it("keeps the mark while a quicker second switch runs", async () => {
    const { ends } = withViewTransitions();
    const { scope, tabs } = assistant();
    switchAssistantMode(tabs, "code", () => {});
    switchAssistantMode(tabs, "chat", () => {});
    ends[0]();
    await Promise.resolve();
    await Promise.resolve();
    expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(true);
    ends[1]();
    await Promise.resolve();
    await Promise.resolve();
    expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(false);
  });

  it("lets a skipped switch go without an unhandled rejection", async () => {
    const skipped = () => Object.assign(new Error("Transition was skipped"), { name: "AbortError" });
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.reject(skipped()), finished: Promise.resolve() };
    });
    Object.defineProperty(document, "startViewTransition", { value: startViewTransition, configurable: true });
    const { scope, tabs } = assistant();
    const update = vi.fn();
    switchAssistantMode(tabs, "code", update);
    expect(update).toHaveBeenCalledOnce();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(scope.hasAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE)).toBe(false);
  });

  it("runs one transition when the tabs ask for the same switch twice before it lands", async () => {
    const { startViewTransition } = withViewTransitions();
    const { tabs } = assistant();
    const update = vi.fn();
    // Radix asks on mousedown, then again on the focus that follows.
    switchAssistantMode(tabs, "code", update);
    switchAssistantMode(tabs, "code", update);
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
  });

  it("holds the old state until the new mode's composer has mounted", async () => {
    vi.useFakeTimers();
    try {
      let done: Promise<unknown> = Promise.resolve();
      const startViewTransition = vi.fn((callback: () => Promise<void>) => {
        done = callback();
        return { finished: new Promise(() => {}) };
      });
      Object.defineProperty(document, "startViewTransition", { value: startViewTransition, configurable: true });
      const { scope, tabs } = assistant();
      let landed = false;
      switchAssistantMode(tabs, "code", () => {});
      void done.then(() => { landed = true; });
      await vi.advanceTimersByTimeAsync(100);
      expect(landed).toBe(false);
      // Code's composer mounts: the new state is captured.
      scope.innerHTML = '<div data-keyboard-dock><div class="chat-input-surface"></div></div>';
      await vi.advanceTimersByTimeAsync(20);
      expect(landed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
