// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CodeActivitySignals } from "@/lib/code-agent/code-activity";
import messages from "@/messages/en.json";
import { AppRail } from "./app-rail";

const h = vi.hoisted(() => ({ signals: {} as CodeActivitySignals }));
vi.mock("@/lib/code-agent/code-activity", () => ({ useCodeActivitySignals: () => h.signals }));
vi.mock("@/components/app-sidebar", () => ({ AppRailFooter: () => null, BACK_BADGE_ALERT_CLASS: "" }));
vi.mock("@/components/app-link", () => ({
  default: ({ children, href, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("@/lib/pending-navigation", () => ({ useDisplayedPathname: () => "/home" }));
vi.mock("@/lib/secondary-sidebar-context", () => ({ useSecondarySidebar: () => ({ resetBack: () => {} }) }));
vi.mock("@/lib/keyboard/keyboard-context", () => ({ CHORD_PREFIX: "g", useChordPrefix: () => null }));
vi.mock("@/lib/keyboard/use-mod-shortcut", () => ({ useModKey: () => "⌘" }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it.each<[string, CodeActivitySignals, { name: string; shimmers: boolean; dot: boolean }]>([
  ["nothing at rest", { busy: false, unreadSessionId: null, awaitsAnswer: false },
    { name: "Agents", shimmers: false, dot: false }],
  ["an agent at work", { busy: true, unreadSessionId: null, awaitsAnswer: false },
    { name: "Agents — Working", shimmers: true, dot: false }],
  ["one that finished unseen while another works", { busy: true, unreadSessionId: "s1", awaitsAnswer: false },
    { name: "Agents — Unread conversation", shimmers: true, dot: true }],
  ["one that waits on an answer", { busy: false, unreadSessionId: "s1", awaitsAnswer: true },
    { name: "Agents — Waiting for your answer", shimmers: false, dot: true }],
])("says on the Agents button: %s (MIN-1300)", async (_case, signals, expected) => {
  h.signals = signals;
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider><AppRail inbox={{ key: "inbox", label: "Inbox" }} codeReview={{ disabled: false }} onSearch={() => {}} /></TooltipProvider>
    </NextIntlClientProvider>,
  ));
  const button = host.querySelector<HTMLElement>('a[href="/agents"]')!;
  expect({
    name: button.getAttribute("aria-label"),
    shimmers: button.querySelector("svg")!.classList.contains("icon-shimmer"),
    dot: button.querySelector("span.rounded-full") !== null,
  }).toEqual(expected);
});
