// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STEADY_ACTION_MS, useLingeringCalls, useSteadyValue } from "./use-steady-actions";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const text = () => host.textContent;

describe("useLingeringCalls", () => {
  function Calls({ running, working = true }: { running: string[]; working?: boolean }) {
    return createElement("p", null, [...useLingeringCalls(running, working)].join(","));
  }
  const show = (running: string[], working?: boolean) =>
    act(async () => root.render(createElement(Calls, { running, working })));

  it("keeps a call that ended at once until it was on screen long enough", async () => {
    await show(["a"]);
    await wait(100);
    await show(["b"]);
    expect(text()).toBe("a");
    await wait(STEADY_ACTION_MS - 100);
    expect(text()).toBe("");
  });

  it("lets a long call go as it ends, and every call once the turn is over", async () => {
    await show(["a"]);
    await wait(STEADY_ACTION_MS);
    await show([]);
    expect(text()).toBe("");
    await show(["b"]);
    await show([]);
    expect(text()).toBe("b");
    await show([], false);
    expect(text()).toBe("");
  });
});

describe("useSteadyValue", () => {
  function Value({ value, id, hold = true }: { value: string; id: string; hold?: boolean }) {
    return createElement("p", null, useSteadyValue(value, id, hold).value);
  }
  const show = (value: string, id: string, hold?: boolean) =>
    act(async () => root.render(createElement(Value, { value, id, hold })));

  it("holds each value, skips those that pass, and updates the one on screen", async () => {
    await show("Searching…", "a");
    await show("Searching checkout…", "a");
    expect(text()).toBe("Searching checkout…");
    await show("Reading…", "b");
    await wait(100);
    await show("Thinking…", "c");
    expect(text()).toBe("Searching checkout…");
    await wait(STEADY_ACTION_MS);
    expect(text()).toBe("Thinking…");
  });

  it("shows the outcome at once when nothing runs any more", async () => {
    await show("Searching…", "a");
    await show("1 search", "done", false);
    expect(text()).toBe("1 search");
  });
});
