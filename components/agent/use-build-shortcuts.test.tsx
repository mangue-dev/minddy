// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useBuildShortcuts } from "./use-build-shortcuts";

vi.mock("@/lib/app-tab-route-context", () => ({ useAppTabActive: () => true }));

const actions = { launchAgent: vi.fn(), handOff: vi.fn() };
let root: ReturnType<typeof createRoot>;
function Page({ enabled }: { enabled: boolean }) {
  useBuildShortcuts(actions, enabled);
  return null;
}
const render = (enabled = true) => act(async () => root.render(<Page enabled={enabled} />));
const press = (init: KeyboardEventInit, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, shiftKey: true, ...init }));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

it("runs the page's record on ⇧A and ⇧P", async () => {
  await render();
  press({ key: "A", code: "KeyA" });
  press({ key: "P", code: "KeyP" });
  expect(actions.launchAgent).toHaveBeenCalledOnce();
  expect(actions.handOff).toHaveBeenCalledOnce();
});

it("leaves the keys to text fields, to ⌘ shortcuts and to a page with nothing to build", async () => {
  await render();
  const field = document.createElement("input");
  document.body.append(field);
  press({ key: "A", code: "KeyA" }, field);
  press({ key: "p", code: "KeyP", metaKey: true });
  await render(false);
  press({ key: "A", code: "KeyA" });
  expect([actions.launchAgent.mock.calls.length, actions.handOff.mock.calls.length]).toEqual([0, 0]);
});
