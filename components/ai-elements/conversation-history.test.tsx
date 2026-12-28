// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConversationHistory, KeepPlaceContext } from "./conversation-history";

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const keepPlace = vi.fn();
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  keepPlace.mockClear();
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

const LONG = 80;
const messages = (count: number): ReactNode[] => Array.from({ length: count }, (_, index) => <p key={index}>{index}</p>);
const render = (conversationId: string | null, count: number, inConversation = true) => act(async () => root.render(
  <KeepPlaceContext.Provider value={inConversation ? keepPlace : null}>
    <ConversationHistory conversationId={conversationId}>{messages(count)}</ConversationHistory>
  </KeepPlaceContext.Provider>,
));
const shown = () => [...host.querySelectorAll("p")].map((message) => Number(message.textContent));
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, index) => from + index);
/** Each step schedules the next one, so time passes in small slices. */
const wait = async (ms: number) => {
  for (let passed = 0; passed < ms; passed += 20) await act(async () => vi.advanceTimersByTime(20));
};

it("opens on the last messages, then adds the earlier ones above, keeping the place", async () => {
  await render("a", LONG);
  const [first] = shown();
  expect(first).toBeGreaterThan(0);
  expect(shown()).toEqual(range(first, LONG));
  await wait(20);
  expect(shown()[0]).toBeLessThan(first);
  expect(keepPlace).toHaveBeenCalledTimes(1);
  expect(keepPlace.mock.calls[0][0].textContent).toBe(String(first));
  await wait(1000);
  expect(shown()).toEqual(range(0, LONG));
});

it("shows a message that comes meanwhile", async () => {
  await render("a", LONG);
  await render("a", LONG + 1);
  expect(shown().at(-1)).toBe(LONG);
});

it("opens another conversation on its last messages, read with it or after it", async () => {
  await render("a", LONG);
  await wait(1000);
  await render("b", LONG);
  expect(shown()[0]).toBeGreaterThan(0);
  await render("c", 0);
  await render("c", LONG);
  expect(shown()[0]).toBeGreaterThan(0);
  expect(shown().at(-1)).toBe(LONG - 1);
});

it("keeps a new conversation whole when it gets its id", async () => {
  await render(null, LONG);
  await wait(1000);
  await render("a", LONG);
  expect(shown()).toEqual(range(0, LONG));
});

it("mounts everything where nothing keeps the place", async () => {
  await render("a", LONG, false);
  expect(shown()).toEqual(range(0, LONG));
});
