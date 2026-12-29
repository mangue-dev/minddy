// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SettingsShell } from "./settings-shell";

const replace = vi.hoisted(() => vi.fn());
const trackEvent = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const pending = vi.hoisted(() => vi.fn());
const filter = vi.hoisted(() => ({ value: "" }));
const search = vi.hoisted(() => ({ value: "" }));
/** The location the router has committed, which can trail the screen. */
const live = vi.hoisted(() => ({ pathname: "/settings" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => live.pathname,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("framer-motion", () => ({ useReducedMotion: () => false }));
vi.mock("@/lib/analytics", () => ({ trackEvent }));
vi.mock("@/lib/pending-navigation", () => ({ beginPendingNavigation: pending }));
vi.mock("@/components/icon", () => ({ AppIcon: () => null }));
vi.mock("@/components/app-content-header", () => ({ AppContentHeader: () => null }));
vi.mock("@/components/secondary-sidebar", () => ({
  CollectionSidebar: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/lib/mobile-collection-state", () => ({
  useMobileCollectionState: (_path: string, slot: string, initial: string) => [slot === "query" ? filter.value : initial, () => {}],
}));
vi.mock("@/lib/use-scroll-fade", () => ({ useScrollFade: () => ({ ref: () => {}, scrollProps: { onScroll: () => {} } }) }));
vi.mock("@/lib/settings-sections", () => ({
  SETTINGS_SECTION_PARAM: "section",
  settingsSectionAnchor: (id: string) => id,
  settingsSectionHref: () => "/settings?tab=inbox&section=account-theme",
  useSettingsSections: () => [{ id: "account-theme", scope: "account", tab: "inbox", title: "Theme", tabLabel: "Inbox", keywords: [] }],
}));
vi.mock("@/lib/settings-section-focus", () => ({ takeSettingsSectionFocus: () => null }));
vi.mock("@/components/sidebar-filter-field", () => ({ matchesFilter: () => true }));
vi.mock("@/lib/app-tab-route-context", () => ({
  AppTabRouteBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAppTabRoute: () => ({ pathname: "/settings", searchParams: new URLSearchParams(search.value) }),
}));
vi.mock("@/components/sidebar-nav-rail", () => ({
  SidebarNavRail: ({ items, onValueChange, onIntent }: { items: { value: string; label: string }[]; onValueChange: (v: string) => void; onIntent: (v: string) => void }) => (
    <div>{items.map((item) => <button key={item.value} onFocus={() => onIntent(item.value)} onClick={() => onValueChange(item.value)}>{item.label}</button>)}</div>
  ),
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  replace.mockClear();
  push.mockClear();
  pending.mockClear();
  live.pathname = "/settings";
  trackEvent.mockClear();
  search.value = filter.value = "";
  window.history.replaceState(null, "", "/settings");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const readInbox = vi.fn(async () => "inbox data");
const render = (client = new QueryClient()) => act(() => root.render(
  <QueryClientProvider client={client}><SettingsShell
    title="Settings"
    defaultTab="general"
    filterPlaceholder={() => "Filter"}
    tabs={[
      { value: "general", label: "General", content: "general content" },
      { value: "inbox", label: "Inbox", content: "inbox content" },
    ]}
    tabReads={(tab) => tab === "inbox" ? [{ queryKey: ["inbox"], queryFn: readInbox, staleTime: 60_000 }] : []}
  /></QueryClientProvider>,
));

describe("SettingsShell tab switching", () => {
  it("rewrites the query in place instead of asking the router for a server round trip", () => {
    render();
    const spy = vi.spyOn(window.history, "replaceState");
    act(() => host.querySelectorAll("button")[1].click());
    expect(spy).toHaveBeenCalledWith(null, "", "/settings?tab=inbox");
    expect(replace).not.toHaveBeenCalled();
    expect(trackEvent).toHaveBeenCalledWith("settings_tab_switched", { scope: "account", tab: "inbox" });
  });

  it("omits the default tab from the URL", () => {
    search.value = "tab=inbox";
    window.history.replaceState(null, "", "/settings?tab=inbox");
    render();
    act(() => host.querySelectorAll("button")[0].click());
    expect(window.location.search).toBe("");
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("SettingsShell tab preparation", () => {
  it("starts a tab's reads when its row is reached, once while they are fresh", async () => {
    const client = new QueryClient();
    render(client);
    expect(readInbox).not.toHaveBeenCalled();
    await act(async () => host.querySelectorAll("button")[1].focus());
    expect(client.getQueryData(["inbox"])).toBe("inbox data");
    await act(async () => host.querySelectorAll("button")[0].focus());
    await act(async () => host.querySelectorAll("button")[1].focus());
    expect(readInbox).toHaveBeenCalledTimes(1);
  });
});

describe("SettingsShell background reads", () => {
  beforeEach(() => { vi.useFakeTimers(); readInbox.mockClear(); });
  afterEach(() => { vi.useRealTimers(); });

  it("reads the other tabs behind the open one", async () => {
    const client = new QueryClient();
    render(client);
    expect(readInbox).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(client.getQueryData(["inbox"])).toBe("inbox data");
  });

  it("leaves the open tab to its own queries", async () => {
    search.value = "tab=inbox";
    render();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(readInbox).not.toHaveBeenCalled();
  });
});

describe("SettingsShell before the router commits its address", () => {
  beforeEach(() => {
    live.pathname = "/all";
    window.history.replaceState(null, "", "/all");
  });

  it("opens a tab with a navigation of its own, so the page being left keeps its history entry", () => {
    render();
    act(() => host.querySelectorAll("button")[1].click());
    expect(pending).toHaveBeenCalledWith("/settings?tab=inbox");
    expect(push).toHaveBeenCalledWith("/settings?tab=inbox", { scroll: false });
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/all");
  });

  it("opens a filter result the same way", () => {
    filter.value = "theme";
    render();
    act(() => host.querySelector<HTMLButtonElement>("[data-sidebar-filter-result]")!.click());
    expect(push).toHaveBeenCalledWith("/settings?tab=inbox&section=account-theme", { scroll: false });
    expect(replace).not.toHaveBeenCalled();
  });

  it("removes ?section= from the address once, after the commit", () => {
    search.value = "tab=inbox&section=account-theme";
    render();
    expect(replace).not.toHaveBeenCalled();
    live.pathname = "/settings";
    render();
    render();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/settings?tab=inbox", { scroll: false });
  });
});
