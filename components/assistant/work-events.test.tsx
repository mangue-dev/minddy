// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { WorkEvent } from "@/lib/work-event-groups";
import { KeepPlaceContext } from "@/components/ai-elements/conversation-history";
import { WorkEvents } from "./work-events";

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const LONG = 60;
const lines = (count: number): WorkEvent<ReactNode>[] => Array.from({ length: count }, (_, index) => ({
  key: `line-${index}`, kind: "text", content: <p>{index}</p>,
}));
const render = (events: WorkEvent<ReactNode>[], active: boolean, inConversation = false) => act(async () => root.render(
  <KeepPlaceContext.Provider value={inConversation ? () => {} : null}>
    <WorkEvents events={events} active={active} />
  </KeepPlaceContext.Provider>,
));
const shown = () => [...host.querySelectorAll("p")].map((line) => Number(line.textContent));
const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);
/** Each step schedules the next one, so time passes in small slices. */
const wait = async (ms: number) => {
  for (let passed = 0; passed < ms; passed += 20) await act(async () => vi.advanceTimersByTime(20));
};

it("unfolds a long finished turn with its first lines, then brings in the others in order", async () => {
  await render(lines(LONG), false);
  // One-line steps, 36 px apart, fill the window.
  const first = shown().length;
  expect(first).toBeLessThan(LONG);
  expect(first * 36).toBeGreaterThan(window.innerHeight * 0.85);
  expect(shown()).toEqual(upTo(first));
  // Nothing comes while the accordion animates to the height it measured.
  await wait(220);
  expect(shown()).toEqual(upTo(first));
  await wait(1000);
  expect(shown()).toEqual(upTo(LONG));
});

it("shows every line of a running turn, and keeps them when it ends", async () => {
  await render(lines(LONG), true);
  expect(shown()).toEqual(upTo(LONG));
  await render(lines(LONG), false);
  expect(shown()).toEqual(upTo(LONG));
});

it("shows every line at once when a turn resumes while it unfolds", async () => {
  await render(lines(LONG), false);
  await render(lines(LONG + 1), true);
  expect(shown()).toEqual(upTo(LONG + 1));
});

it("shows a one-time credential at once, wherever it is in the turn", async () => {
  const events = lines(LONG);
  events[LONG - 1].revealKey = "call-1";
  await render(events, false);
  expect(shown()).toEqual(upTo(LONG));
});

it("opens a running turn of a conversation on its last lines, and goes on once it ended", async () => {
  await render(lines(LONG), true, true);
  const [first] = shown();
  expect(first).toBeGreaterThan(0);
  expect(shown()).toEqual(upTo(LONG).slice(first));
  // The next line comes at the end at once.
  await render(lines(LONG + 1), true, true);
  expect(shown().at(-1)).toBe(LONG);
  await render(lines(LONG + 1), false, true);
  await wait(1000);
  expect(shown()).toEqual(upTo(LONG + 1));
});
