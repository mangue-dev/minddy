// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FloatingOutline } from "./floating-outline";

vi.mock("./ui/app-tooltip", () => ({ AppTooltip: ({ children }: { children: ReactNode }) => children }));

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("lists its sections under its name, marks the current one and reports a choice", async () => {
  const chosen = vi.fn();
  await act(() => root.render(
    <FloatingOutline
      data-outline=""
      label="Months"
      activeId="b"
      onSelect={chosen}
      entries={[{ id: "a", text: "November 2026", level: 1 }, { id: "b", text: "October 2026", level: 1 }]}
    />,
  ));
  const list = container.querySelector('nav[aria-label="Months"]')!;
  const buttons = [...list.querySelectorAll("button")];
  expect(buttons.map((button) => button.textContent)).toEqual(["November 2026", "October 2026"]);
  // The current section reads in the foreground color, the others muted.
  expect(buttons[1].querySelector("span")!.className).toContain("text-foreground");
  expect(buttons[0].querySelector("span")!.className).toContain("text-muted-foreground");
  await act(async () => buttons[0].click());
  expect(chosen).toHaveBeenCalledWith("a");
  // The caller's attributes land on the root, where the page's own tests look.
  expect(container.querySelector("[data-outline]")).not.toBeNull();
});
