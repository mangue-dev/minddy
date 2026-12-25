// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { advanceTextFlow, shownText, useSmoothText, type TextFlow } from "./use-smooth-text";

describe("the pace of a text that arrives in bursts", () => {
  it("shows a steady stream in small steps, a constant delay behind", () => {
    let flow: TextFlow = { shown: 0, pace: 0 };
    let length = 0;
    const steps: number[] = [];
    // 45 characters every 240ms, drawn every 30ms.
    for (let tick = 0; tick < 80; tick += 1) {
      if (tick % 8 === 0) length += 45;
      const next = advanceTextFlow(flow, length, 30);
      steps.push(next.shown - flow.shown);
      flow = next;
    }
    const settled = steps.slice(40);
    expect(Math.max(...settled)).toBeLessThan(10);
    expect(Math.min(...settled)).toBeGreaterThan(2);
    expect(length - flow.shown).toBeLessThan(100);
  });

  it("ends on the last character, and catches up on a large arrival", () => {
    let flow: TextFlow = { shown: 0, pace: 0 };
    for (let elapsed = 0; elapsed < 1500; elapsed += 30) flow = advanceTextFlow(flow, 5000, 30);
    expect(flow.shown).toBe(5000);
  });

  it("never cuts an emoji in half", () => {
    expect(shownText("a😀b", 2)).toBe("a");
    expect(shownText("a😀b", 3)).toBe("a😀");
  });
});

describe("useSmoothText", () => {
  let host: HTMLDivElement;
  let root: Root;
  function Text({ text, live }: { text: string; live?: boolean }) {
    return createElement("p", null, useSmoothText(text, { live }));
  }
  const show = (key: string, text: string, live?: boolean) =>
    act(async () => root.render(createElement(Text, { key, text, live })));
  const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
  const text = () => host.textContent ?? "";

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
    host = document.createElement("div");
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const start = "The release waits for two issues.";
  const longer = `${start} The first one needs the bank's test account, the second one an owner.`;

  it("shows a saved message whole, and lets what is added flow", async () => {
    await show("a", start);
    expect(text()).toBe(start);
    await show("a", longer);
    expect(text()).toBe(start);
    await wait(120);
    expect(text().length).toBeGreaterThan(start.length);
    expect(text().length).toBeLessThan(longer.length);
    await wait(2000);
    expect(text()).toBe(longer);
  });

  it("carries on where it was when the message changes component", async () => {
    await show("streaming", longer, true);
    expect(text()).toBe("");
    await wait(200);
    const before = text();
    expect(before.length).toBeGreaterThan(0);
    expect(before.length).toBeLessThan(longer.length);
    await show("stored", longer);
    expect(text()).toBe(before);
    await wait(2000);
    expect(text()).toBe(longer);
    // Shown whole already: a live text that moves does not start again.
    await show("live-again", longer, true);
    await wait(2000);
    await show("moved", longer, true);
    expect(text()).toBe(longer);
  });

  it("shows another text whole, and everything at once under reduced motion", async () => {
    await show("a", start);
    await show("a", "Stopped.");
    expect(text()).toBe("Stopped.");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    await show("b", start, true);
    await show("b", longer, true);
    expect(text()).toBe(longer);
  });
});
