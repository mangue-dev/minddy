// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import messages from "@/messages/en.json";
import { useRailContextActions, type RailContextActions } from "./rail-context-actions";

let root: ReturnType<typeof createRoot>;
let menus: RailContextActions;
const navigate = vi.fn();
const markAllRead = vi.fn(async () => {});

type Options = Parameters<typeof useRailContextActions>[0];
function Probe(options: Options) {
  menus = useRailContextActions(options);
  return null;
}
const render = (options: Partial<Options> = {}) => act(async () => root.render(
  <NextIntlClientProvider locale="en" messages={messages}>
    <Probe navigate={navigate} unread markAllRead={markAllRead} createIssue={() => {}} createProject={() => {}} {...options} />
  </NextIntlClientProvider>,
));
const run = (menu: keyof RailContextActions, label: string) =>
  act(async () => menus[menu].find((action) => action.label === label)!.onSelect!());
const disabled = () => Object.values(menus).flat().filter((action) => action.disabled).map((action) => action.label);

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it.each([
  ["home", "My issues", "/all"],
  ["inbox", "Inbox settings", "/settings?tab=inbox"],
  ["codeReview", "Git settings", "/settings?tab=git"],
  ["agents", "New conversation", "/agents?session=new"],
  ["agents", "Code agent settings", "/settings?tab=code"],
] as const)("opens from %s: %s", async (menu, label, href) => {
  await render();
  await run(menu, label);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(href);
});

it("marks every notification as read", async () => {
  await render();
  await run("inbox", "Mark all as read");
  expect(markAllRead).toHaveBeenCalledOnce();
});

it("turns off what cannot be done now", async () => {
  await render();
  expect(disabled()).toEqual([]);
  await render({ unread: false, createIssue: null, createProject: null });
  expect(disabled()).toEqual(["New issue", "New project", "Mark all as read"]);
});
