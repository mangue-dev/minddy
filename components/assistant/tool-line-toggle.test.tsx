// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import messages from "@/messages/en.json";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { ToolCallList } from "./tool-call-display";
import { ToolCallPresenterProvider, type ToolCallPresenter } from "./tool-call-presenter";

const command: ToolCallItem = { id: "a", name: "Bash", status: "complete", success: true };
const presenter: ToolCallPresenter = {
  label: () => "Ran the capture script",
  details: () => <pre>Command output</pre>,
  trailing: () => <span data-images />,
  groupTrailing: () => <span data-images />,
};

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = (items: ToolCallItem[]) => act(async () => root.render(
  <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
    <TooltipProvider>
      <ToolCallPresenterProvider value={presenter}><ToolCallList items={items} /></ToolCallPresenterProvider>
    </TooltipProvider>
  </NextIntlClientProvider>,
));

it.each([
  ["a command", [command]],
  ["a group of calls", [command, { ...command, id: "b" }]],
])("unfolds %s from a line of text, its images beside it (MIN-1432)", async (_name, items) => {
  await render(items);
  const toggle = host.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
  // A `Button` grows to a phone's touch size and never shrinks: it pushed the images out of the thread.
  expect(toggle.dataset.slot).toBeUndefined();
  expect(toggle.nextElementSibling?.hasAttribute("data-images")).toBe(true);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");

  await act(async () => toggle.click());
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(host.textContent).toContain(items.length === 1 ? "Command output" : "Ran the capture script");
});
