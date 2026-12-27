// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLastingFlag } from "./use-lasting-flag";

let shown = false;
function Probe({ saving }: { saving: boolean }) {
  shown = useLastingFlag(saving, 1_000);
  return null;
}

beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it("ignores the short save of each keystroke and shows one that lasts", async () => {
  const root = createRoot(document.createElement("div"));
  const render = (saving: boolean) => act(async () => root.render(<Probe saving={saving} />));
  const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });
  for (let keystroke = 0; keystroke < 5; keystroke++) {
    await render(true);
    await wait(400);
    expect(shown).toBe(false);
    await render(false);
    await wait(100);
  }
  await render(true);
  await wait(1_000);
  expect(shown).toBe(true);
  await render(false);
  expect(shown).toBe(false);
  await act(async () => root.unmount());
});
