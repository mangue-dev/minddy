// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ pathname: "/home", search: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => h.pathname,
  useSearchParams: () => new URLSearchParams(h.search),
}));
vi.mock("@/lib/app-tabs-context", () => ({
  useOptionalAppTabs: () => null,
  useAppTabs: () => { throw new Error("no tabs"); },
  useOptionalAppTabNavigation: () => null,
  AppTabNavigationScope: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/retained-board-title", () => ({ RetainedBoardTitle: () => null }));
vi.mock("@/components/route-loading-skeleton", () => ({
  RouteLoadingSkeleton: ({ pathname }: { pathname: string }) => <div data-skeleton={pathname} />,
}));

const {
  PENDING_NAVIGATION_DELAY_MS, PENDING_NAVIGATION_TIMEOUT_MS,
  beginPendingNavigation, clearPendingNavigation, useDisplayedPathname, useDisplayedSearchParam,
} = await import("./pending-navigation");
const { useAppTabRoute } = await import("./app-tab-route-context");
const { AppTabViewHost } = await import("@/components/app-tab-view-host");

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
// The host carries reads over when the startup page moves into its retained view.
const queries = new QueryClient();

function Shell() {
  return <QueryClientProvider client={queries}>
    <nav data-displayed={useDisplayedPathname()} data-objective={useDisplayedSearchParam("objective") ?? ""} />
    <AppTabViewHost><p data-page={h.pathname} /></AppTabViewHost>
  </QueryClientProvider>;
}
const render = () => act(() => root.render(<Shell />));
/** The router commits a route: the URL and `usePathname` move together. */
const commit = (pathname: string) => {
  window.history.pushState(null, "", pathname);
  h.pathname = pathname;
  render();
};
const displayed = () => host.querySelector("nav")!.getAttribute("data-displayed");
const skeleton = () => host.querySelector("[data-skeleton]")?.getAttribute("data-skeleton") ?? null;
const page = () => host.querySelector("[data-page]")?.getAttribute("data-page") ?? null;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  window.history.replaceState(null, "", "/library");
  h.pathname = "/library";
  host = document.createElement("div");
  root = createRoot(host);
  render();
});
afterEach(() => {
  act(() => { clearPendingNavigation(); root.unmount(); });
  vi.useRealTimers();
});

it("shows a cold destination's skeleton and sidebar location before the router commits", () => {
  act(() => beginPendingNavigation("/trash?view=1"));
  expect(displayed()).toBe("/library");
  act(() => { vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS); });
  expect(displayed()).toBe("/trash");
  expect(skeleton()).toBe("/trash");
  expect(page()).toBeNull();

  commit("/trash");
  expect(displayed()).toBe("/trash");
  expect(skeleton()).toBeNull();
  expect(page()).toBe("/trash");
});

it("reads the query from the same location as the displayed pathname", () => {
  h.search = "open=o1";
  render();
  act(() => beginPendingNavigation("/projects/p?objective=o1"));
  act(() => { vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS); });
  // The objectives page's query must not stand in for the board's.
  expect(displayed()).toBe("/projects/p");
  expect(host.querySelector("nav")!.getAttribute("data-objective")).toBe("o1");
  h.search = "objective=o1";
  commit("/projects/p");
  expect(host.querySelector("nav")!.getAttribute("data-objective")).toBe("o1");
  h.search = "";
});

it("never shows the pending state for a destination that commits within the delay", () => {
  act(() => beginPendingNavigation("/trash"));
  commit("/trash");
  act(() => { vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS * 2); });
  expect(skeleton()).toBeNull();
  expect(page()).toBe("/trash");
  // Coming back to the origin later must not revive the old destination.
  commit("/library");
  expect(displayed()).toBe("/library");
  expect(page()).toBe("/library");
});

it("treats a change on the current pathname as an in-page update", () => {
  act(() => {
    beginPendingNavigation("/library?tab=profile");
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });
  expect(displayed()).toBe("/library");
  expect(page()).toBe("/library");
});

it("renders the Home surface ahead instead of a skeleton", () => {
  act(() => {
    beginPendingNavigation("/home");
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });
  expect(displayed()).toBe("/home");
  expect(skeleton()).toBeNull();
  expect(page()).toBeNull();
  expect(host.querySelector("[data-retained-home-view]")?.getAttribute("data-app-view-active")).toBe("true");
});

it("releases the shell when the navigation never commits or history moves", () => {
  act(() => {
    beginPendingNavigation("/trash");
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });
  expect(skeleton()).toBe("/trash");
  act(() => { vi.advanceTimersByTime(PENDING_NAVIGATION_TIMEOUT_MS); });
  expect(skeleton()).toBeNull();
  expect(page()).toBe("/library");

  act(() => {
    beginPendingNavigation("/inbox");
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });
  expect(skeleton()).toBe("/inbox");
  act(() => { window.dispatchEvent(new PopStateEvent("popstate")); });
  expect(skeleton()).toBeNull();
  expect(displayed()).toBe("/library");
});

it("switches at once from one pending destination to the next", () => {
  act(() => {
    beginPendingNavigation("/trash");
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });
  act(() => beginPendingNavigation("/inbox"));
  expect(skeleton()).toBe("/inbox");
  expect(displayed()).toBe("/inbox");
});

it("follows a retained destination at once, ahead of its address", () => {
  act(() => {
    beginPendingNavigation("/trash", { immediate: true });
    // The tab session writes the address itself; the router commits later.
    window.history.pushState(null, "", "/trash");
  });
  expect(displayed()).toBe("/trash");

  // A second activation before the router has committed the first.
  act(() => {
    beginPendingNavigation("/inbox", { immediate: true });
    window.history.pushState(null, "", "/inbox");
  });
  expect(displayed()).toBe("/inbox");

  h.pathname = "/inbox";
  render();
  expect(displayed()).toBe("/inbox");
  expect(page()).toBe("/inbox");
});

it("draws a settings screen before the router commits, keeps it at the commit and drops it on leaving", async () => {
  const surfaces = await import("./app-tab-surfaces");
  let mounts = 0;
  function Settings() {
    const { pathname, searchParams } = useAppTabRoute();
    const [mount] = React.useState(() => ++mounts);
    return <p data-settings={`${pathname}?${searchParams}`} data-mount={mount} />;
  }
  const prepared = vi.spyOn(surfaces, "preparedSettingsSurface").mockReturnValue(Settings);
  const settings = () => host.querySelector("[data-settings]");
  const open = (href: string) => act(() => {
    beginPendingNavigation(href);
    vi.advanceTimersByTime(PENDING_NAVIGATION_DELAY_MS);
  });

  open("/settings?tab=security");
  expect(settings()?.getAttribute("data-settings")).toBe("/settings?tab=security");
  expect(skeleton()).toBeNull();
  h.search = "tab=security";
  commit("/settings");
  expect(settings()?.getAttribute("data-mount")).toBe("1");
  // The host owns the screen: the route's own copy never mounts beside it.
  expect(page()).toBeNull();
  h.search = "";

  open("/projects/a/settings");
  commit("/projects/a/settings");
  open("/projects/b/settings");
  expect(settings()?.getAttribute("data-settings")).toBe("/projects/b/settings?");
  expect(settings()?.getAttribute("data-mount")).toBe("3");
  commit("/projects/b/settings");

  // Nothing typed or revealed there stays mounted behind the next page.
  open("/trash");
  expect(settings()).toBeNull();
  commit("/settings");
  expect(settings()?.getAttribute("data-mount")).toBe("4");
  prepared.mockRestore();
});
