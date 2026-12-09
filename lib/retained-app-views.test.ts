// @vitest-environment jsdom
import { act, createElement, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createPortal } from "react-dom";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppTabPanel, AppTabViewHost } from "@/components/app-tab-view-host";
import { isRetainedDestination, retainAppView, retainedAppViewBudget, retainedAppViewKind } from "./retained-app-views";
import { useAppTabRoute } from "./app-tab-route-context";
import * as surfaces from "./app-tab-surfaces";

const state = vi.hoisted(() => ({
  path: "/all", search: "", activeId: "board", activeHref: "/all", mobile: false,
  tabs: [{ id: "board" }, { id: "pages" }, { id: "other" }, { id: "fourth" }] as { id: string; href?: string }[],
}));
vi.mock("next/navigation", () => ({
  usePathname: () => state.path,
  useSearchParams: () => new URLSearchParams(state.search),
  useParams: () => ({ id: state.path.split("/")[2] }),
}));
vi.mock("./runtime-config-provider", () => ({ useRuntimeConfig: () => ({ siteName: "minddy" }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("./app-tabs-context", () => ({
  useAppTabs: () => ({ tabs: state.tabs, activeId: state.activeId, session: state }),
  useOptionalAppTabs: () => state.mobile ? null : ({ tabs: state.tabs, activeId: state.activeId, session: state }),
  useOptionalAppTabNavigation: () => state.mobile ? null : ({ activeId: state.activeId, session: state }),
  AppTabNavigationScope: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/components/board-loading-skeleton", () => ({ BoardLoadingSkeleton: () => null }));
vi.mock("next/dynamic", () => ({ default: () => Board }));

let liveEffects = 0;
let mounts = 0;
let renders = 0;
let keyboardEvents = 0;
function Board() {
  renders++;
  const route = useAppTabRoute();
  const [draft] = useState(() => `draft-${++mounts}`);
  useEffect(() => {
    liveEffects++;
    const onKey = () => { keyboardEvents++; };
    window.addEventListener("keydown", onKey);
    return () => { liveEffects--; window.removeEventListener("keydown", onKey); };
  }, []);
  return createElement("section", { "data-board-path": route.pathname, "data-board-search": route.searchParams.toString() },
    createElement("input", { defaultValue: draft }),
    createPortal(createElement("span", { "data-board-portal": route.pathname }, draft), document.body),
  );
}
function PreparedBoard() {
  return createElement("div", { "data-prepared-board": true }, createElement(Board));
}
let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
/** Pins the earlier six-unit capacity (JS heap past half its limit) for weight-charging cases. */
const withEarlierCapacity = () => Object.defineProperty(performance, "memory", { configurable: true, value: { usedJSHeapSize: 60, jsHeapSizeLimit: 100 } });
const render = async (children = createElement("p", null, "Other screen")) => { await act(() => root.render(createElement(QueryClientProvider, { client }, createElement(AppTabViewHost, { children })))); };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.assign(state, {
    path: "/all", search: "", activeId: "board", activeHref: "/all", mobile: false,
    tabs: [{ id: "board" }, { id: "pages" }, { id: "other" }, { id: "fourth" }],
    getActiveHref: () => state.activeHref,
    getSnapshot: () => ({ activeId: state.activeId }),
  });
  liveEffects = mounts = keyboardEvents = renders = 0;
  client = new QueryClient();
  client.setQueryData(["me", "board"], { issues: [] });
  client.setQueryData(["views", "global"], []);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  client.clear();
  container.remove();
  Reflect.deleteProperty(performance, "memory");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("bounded retained board views", () => {
  it("shows a tab whose stored destination holds full ids while the address carries short codes", async () => {
    const project = "9e3d0c35-c1d7-4d2a-983d-8190638cc887", view = "9051fa69-0000-4000-8000-000000000001";
    state.tabs = [{ id: "board", href: "/all" }, { id: "project", href: `/projects/${project}?view=${view}` }];
    await render();
    // Navigation writes the short form into the address (MIN-875).
    Object.assign(state, { path: "/projects/aur-9e3d0c35", search: "view=9051fa69", activeId: "project", activeHref: `/projects/${project}?view=${view}` });
    await render();
    expect(container.querySelector('[data-board-path="/projects/aur-9e3d0c35"]')).not.toBeNull();
  });

  it.each(["/projects/p/routines", "/projects/p/objectives"])("mounts the prepared route for %s and preserves its draft while hidden", async (path) => {
    const prepared = vi.spyOn(surfaces, "preparedCollectionSurface").mockReturnValue(PreparedBoard);
    state.tabs = [{ id: "collection", href: path }, { id: "other", href: "/settings" }];
    Object.assign(state, { path, activeId: "collection", activeHref: path });
    await render();
    const input = container.querySelector('[data-prepared-board] input') as HTMLInputElement;
    expect(input).not.toBeNull(); input.value = "Unsent collection draft";
    prepared.mockReturnValue(undefined);
    Object.assign(state, { path: "/settings", activeId: "other", activeHref: "/settings" }); await render();
    expect(liveEffects).toBe(0);
    Object.assign(state, { path, activeId: "collection", activeHref: path }); await render();
    expect(container.querySelector('[data-prepared-board] input')).toBe(input);
    expect(input.value).toBe("Unsent collection draft"); expect(liveEffects).toBe(1);
  });

  it("isolates routine selections and objective project scopes without expanding the shared host budget", async () => {
    withEarlierCapacity();
    state.tabs = Array.from({ length: 8 }, (_, index) => ({ id: `collection-${index}` }));
    const routes = ["/projects/p/routines", "/projects/p/objectives", "/projects/q/objectives", "/projects/p/feedback", "/projects/p/triage", "/projects/p/pages/a", "/projects/r/objectives", "/projects/p/routines"];
    for (let index = 0; index < routes.length; index++) {
      Object.assign(state, { path: routes[index], search: index === 0 ? "routine=first" : index === 7 ? "routine=second" : "", activeId: `collection-${index}` });
      state.activeHref = state.path + (state.search ? `?${state.search}` : ""); await render();
      expect(container.querySelector('[data-app-view-active="true"] [data-board-path]')?.getAttribute("data-board-path")).toBe(routes[index]);
      expect(container.querySelectorAll('[data-retained-app-view]').length).toBeLessThanOrEqual(6);
      expect(liveEffects).toBe(1);
    }
    expect(container.querySelector('[data-app-view-active="true"] [data-board-search]')?.getAttribute("data-board-search")).toBe("routine=second");
    state.tabs = [{ id: "collection-7" }]; await render();
    expect(container.querySelectorAll('[data-retained-app-view]')).toHaveLength(1);
  });

  it("reconnects a retained board without replaying its unchanged renderer", async () => {
    vi.spyOn(surfaces, "preparedBoardSurface").mockReturnValue(Board);
    await render();
    const rendered = renders;
    const input = container.querySelector("input");
    Object.assign(state, { path: "/settings", activeId: "other", activeHref: "/settings" });
    await render();
    expect(liveEffects).toBe(0);
    Object.assign(state, { path: "/all", activeId: "board", activeHref: "/all" });
    await render();
    expect(container.querySelector("input")).toBe(input);
    expect(liveEffects).toBe(1);
    expect(renders).toBe(rendered);
  });
  it("allows query and route updates through the retained renderer's memo boundary", async () => {
    function ReactiveBoard() {
      const { pathname, searchParams } = useAppTabRoute();
      const { data } = useQuery({ queryKey: ["me", "board"], queryFn: async () => ({ issues: [] }), staleTime: Infinity });
      return createElement("p", { "data-reactive-board": true }, `${pathname}?${searchParams}:${data?.issues.length}`);
    }
    vi.spyOn(surfaces, "preparedBoardSurface").mockReturnValue(ReactiveBoard);
    await render();
    await act(async () => { client.setQueryData(["me", "board"], { issues: [{ id: "new" }] }); await new Promise((resolve) => setTimeout(resolve, 0)); });
    expect(container.querySelector('[data-reactive-board]')?.textContent).toBe("/all?:1");
    Object.assign(state, { path: "/settings", activeId: "other", activeHref: "/settings" });
    await render();
    await act(async () => { client.setQueryData(["me", "board"], { issues: [{ id: "new" }, { id: "hidden" }] }); await new Promise((resolve) => setTimeout(resolve, 0)); });
    Object.assign(state, { path: "/all", search: "view=second", activeId: "board", activeHref: "/all?view=second" });
    await render();
    expect(container.querySelector('[data-reactive-board]')?.textContent).toBe("/all?view=second:2");
  });
  it("mounts prepared board code directly and preserves that renderer and draft across later renders", async () => {
    const prepared = vi.spyOn(surfaces, "preparedBoardSurface").mockReturnValue(PreparedBoard);
    client.setQueryData(["projects"], []);
    await render();
    const input = container.querySelector('[data-prepared-board] input') as HTMLInputElement;
    expect(input).not.toBeNull();
    input.value = "Prepared board draft";
    prepared.mockReturnValue(undefined);
    state.search = "view=changed"; await render();
    expect(container.querySelector('[data-prepared-board] input')).toBe(input);
    expect(input.value).toBe("Prepared board draft");
  });
  it("does not replace an existing dynamic renderer when preparation finishes later", async () => {
    const prepared = vi.spyOn(surfaces, "preparedBoardSurface").mockReturnValue(undefined);
    await render();
    const input = container.querySelector("input") as HTMLInputElement;
    input.value = "Existing board draft";
    prepared.mockReturnValue(PreparedBoard);
    state.search = "view=changed"; await render();
    expect(container.querySelector("[data-prepared-board]")).toBeNull();
    expect(container.querySelector("input")).toBe(input);
    expect(input.value).toBe("Existing board draft");
  });
  it("recognizes a published PR selection without reconstructing the already mounted view", async () => {
    state.tabs = [{ id: "pr", href: "/pull-requests" }];
    Object.assign(state, { path: "/pull-requests", activeHref: "/pull-requests", activeId: "pr" });
    await render();
    const input = container.querySelector("input");
    state.tabs = [{ id: "pr", href: "/pull-requests?pr=selected" }];
    state.activeHref = "/pull-requests?pr=selected";
    await render();
    const session = state as typeof state & { isRetainedDestination: (tab: string, href: string) => boolean };
    expect(session.isRetainedDestination("pr", "/pull-requests?pr=selected")).toBe(true);
    expect(session.isRetainedDestination("pr", "/pull-requests?pr=another")).toBe(false);
    expect(container.querySelector("input")).toBe(input);
    expect(mounts).toBe(1);
  });
  it("preserves Home DOM and unfinished input across mobile and desktop layouts", async () => {
    Object.assign(state, { path: "/home", activeHref: "/home" });
    const children = createElement("input", { defaultValue: "" });
    await render(children);
    const input = container.querySelector("input")!;
    input.value = "Unfinished home draft";
    for (const mobile of [true, false, true]) {
      state.mobile = mobile;
      await render(children);
      expect(container.querySelector("input")).toBe(input);
      expect(input.value).toBe("Unfinished home draft");
    }
  });
  it("keeps Home ready across navigation, suspends its hidden effects and starts a different Home tab without the old draft", async () => {
    state.tabs = [{ id: "home" }, { id: "other-home" }, { id: "board" }];
    Object.assign(state, { path: "/home", activeHref: "/home", activeId: "home" });
    await render();
    const input = container.querySelector('[data-retained-home-view] input') as HTMLInputElement;
    input.value = "Unsent composer draft";
    Object.assign(state, { path: "/all", activeHref: "/all", activeId: "board" });
    await render();
    expect(input.closest('[inert][aria-hidden="true"]')).not.toBeNull();
    expect(liveEffects).toBe(1);
    Object.assign(state, { path: "/home", activeHref: "/home", activeId: "home" });
    await render();
    expect(container.querySelector('[data-retained-home-view] input')).toBe(input);
    expect(input.value).toBe("Unsent composer draft");
    Object.assign(state, { activeId: "other-home" }); await render();
    expect(container.querySelector('[data-retained-home-view] input')).not.toBe(input);
    expect((container.querySelector('[data-retained-home-view] input') as HTMLInputElement).value).not.toBe("Unsent composer draft");
  });
  it.each(["/home", "/settings"])("keeps unrelated host renders out of the retained Home surface at %s", async (path) => {
    state.tabs = [{ id: "home" }, { id: "board" }];
    Object.assign(state, { path: "/home", activeHref: "/home", activeId: "home" });
    await render();
    const input = container.querySelector('[data-retained-home-view] input');
    Object.assign(state, { path, activeHref: path });
    await render();
    const settled = renders;
    await render();
    await render();
    state.tabs = [...state.tabs, { id: "unrelated" }];
    await render();
    expect(renders).toBe(settled);
    expect(container.querySelector('[data-retained-home-view] input')).toBe(input);
  });
  it.each([true, false])("charges actual mounted windows with conservative full-tree fallback (%s)", async (windowed) => {
    withEarlierCapacity();
    client.setQueryData(["me", "board"], { issues: Array(636).fill({}) });
    client.setQueryData(["issues", "p"], Array(100).fill({}));
    await render();
    const global = container.querySelector('[data-retained-app-view]')!;
    const geometry = document.createElement("div");
    if (windowed) geometry.dataset.boardWindowed = "";
    const card = document.createElement("div"); card.dataset.issueId = "mounted"; geometry.append(card);
    global.append(geometry);
    Object.assign(state, { activeId: "other", path: "/projects/p", activeHref: "/projects/p" });
    await render();
    Object.assign(state, { activeId: "pages", path: "/projects/p/pages/a", activeHref: "/projects/p/pages/a" });
    await render();
    expect(container.querySelectorAll('[data-retained-app-view]').length).toBe(windowed ? 3 : 2);
    expect(container.querySelector('[data-retained-app-view="board:/all"]')).toBe(global);
  });
  it.each([true, false])("charges each retained document without expanding the shared budget (%s)", async (smallIncoming) => {
    withEarlierCapacity();
    const page = { database_schema: null, content: { type: "doc", content: [{ type: "paragraph" }] } };
    for (const id of ["p-a", "p-b", "q-a"]) client.setQueryData(["page", id], page);
    if (smallIncoming) client.setQueryData(["page", "q-b"], page);
    client.setQueryData(["me", "board"], { issues: Array(636).fill({}) });
    client.setQueryData(["issues", "p"], Array(100).fill({}));
    await render();
    const global = container.querySelector('[data-retained-app-view]')!;
    const geometry = document.createElement("div"); geometry.dataset.boardWindowed = "";
    const card = document.createElement("div"); card.dataset.issueId = "mounted";
    geometry.append(card); global.append(geometry);
    Object.assign(state, { activeId: "other", path: "/projects/p", activeHref: "/projects/p" });
    await render();
    for (const [project, tab] of [["p", "pages"], ["q", "fourth"]]) {
      Object.assign(state, { activeId: tab, path: `/projects/${project}/pages/${project}-a`, activeHref: `/projects/${project}/pages/${project}-a` });
      await render();
      const pane = container.querySelector('[data-app-view-active="true"]')!;
      const previous = document.createElement("div"); previous.dataset.retainedPageDocument = `${project}-a`;
      pane.append(previous);
      Object.assign(state, { path: `/projects/${project}/pages/${project}-b`, activeHref: `/projects/${project}/pages/${project}-b` });
      await render();
      const current = document.createElement("div"); current.dataset.retainedPageDocument = `${project}-b`;
      container.querySelector('[data-app-view-active="true"]')!.append(current);
    }
    expect(container.querySelectorAll('[data-retained-app-view]').length).toBe(smallIncoming ? 4 : 3);
    expect(container.querySelector('[data-retained-app-view="fourth:/projects/q/pages/q-a"]')).not.toBeNull();
  });
  it("does not evict frequent boards for an unmounted large PR diff", async () => {
    withEarlierCapacity();
    state.tabs = Array.from({ length: 12 }, (_, index) => ({ id: `t${index}` }));
    client.setQueryData(["me", "board"], { issues: Array(600).fill({}) });
    client.setQueryData(["issues", "p"], Array(100).fill({}));
    client.setQueryData(["pull-request", "large"], { files: Array(441).fill({}) });
    const routes = ["/all", "/projects/q/pages", "/projects/p/pages/a", "/pull-requests?pr=small", "/projects/p/feedback", "/projects/p/triage", "/projects/q", "/projects/p/pages", "/projects/p", "/projects/q/feedback", "/pull-requests?pr=large", "/projects/q/triage"];
    let board: Element | null = null;
    for (let run = 0; run < 4; run++) for (const index of [0, 10, 11, 9, 8, 2, 3, 5, 10, 7, 8, 0]) {
      const url = new URL(routes[index], "https://test.invalid");
      Object.assign(state, { activeId: `t${index}`, path: url.pathname, search: url.search.slice(1), activeHref: routes[index] });
      await render();
      if (index === 0 && run >= 2) {
        const current = container.querySelector('[data-app-view-active="true"] input');
        if (board) expect(current).toBe(board);
        board = current;
      }
      expect(container.querySelectorAll("[data-retained-app-view]").length).toBeLessThanOrEqual(6);
    }
  });
  it("keeps unknown nested destinations under the ordinary router", () => {
    expect(retainedAppViewKind("/projects/p/feedback/unknown")).toBeNull();
    expect(retainedAppViewKind("/projects/p/triage/unknown")).toBeNull();
    expect(retainedAppViewKind("/projects/p/pages/document")).toBe("pages");
  });
  it("retains mixed late destinations with scoped routes and evicts a closed editor", async () => {
    state.tabs = Array.from({ length: 12 }, (_, index) => ({ id: `t${index}` }));
    const routes = ["/pull-requests", "/projects/p/pages/document", "/projects/p/feedback", "/projects/p/triage"];
    let editor: HTMLInputElement | null = null;
    for (const index of [8, 9, 10, 11, 8, 11, 10, 9]) {
      Object.assign(state, { activeId: `t${index}`, path: routes[index - 8], activeHref: routes[index - 8] });
      await render();
      const active = container.querySelector('[data-app-view-active="true"]')!;
      expect(active.querySelector("[data-board-path]")?.getAttribute("data-board-path")).toBe(routes[index - 8]);
      if (index === 9) {
        const current = active.querySelector("input")!;
        if (editor) expect(current).toBe(editor);
        editor = current; editor.value = "Retained editor draft";
      }
      expect(liveEffects).toBe(1);
      expect(container.querySelectorAll("[data-retained-app-view]").length).toBeLessThanOrEqual(6);
    }
    expect(editor!.value).toBe("Retained editor draft");
    state.tabs = state.tabs.filter((tab) => tab.id !== "t9");
    Object.assign(state, { activeId: "t11", path: routes[3], activeHref: routes[3] });
    await render();
    expect(editor!.isConnected).toBe(false);
  });

  it("reuses the Pages shell within a tab while keeping other projects isolated", () => {
    const open = new Set(["pages"]);
    const first = retainAppView([], { pathname: "/projects/p/pages/a", search: "", projectSegment: "p" }, "pages", open);
    const next = retainAppView(first, { pathname: "/projects/p/pages/b", search: "", projectSegment: "p" }, "pages", open);
    expect(next).toHaveLength(1); expect(next[0].key).toBe(first[0].key);
    expect(next[0].route.pathname).toBe("/projects/p/pages/b");
    const other = retainAppView(next, { pathname: "/projects/q/pages/a", search: "", projectSegment: "q" }, "pages", open);
    expect(other).toHaveLength(2); expect(other[0].route.projectSegment).toBe("p");
  });

  it("updates document metadata on retained returns and reads project names from the owner cache", async () => {
    client.setQueryData(["projects"], [{ id: "p", name: "Project P" }]);
    await render();
    expect(document.title).toContain("all");
    state.path = "/projects/p"; state.activeHref = state.path; state.activeId = "other";
    await render();
    expect(document.title).toContain("Project P");
    state.path = "/all"; state.activeHref = state.path; state.activeId = "board";
    await render();
    expect(document.title).toContain("all");
    state.path = "/projects/p"; state.activeHref = state.path; state.activeId = "other";
    await render();
    expect(document.title).toContain("Project P");
    const oldTitle = document.title;
    document.title = "Issue panel title";
    await act(() => { client.setQueryData(["projects"], [{ id: "p", name: "Renamed P" }]); });
    expect(document.title).toBe("Issue panel title");
    await act(async () => { document.title = oldTitle; await Promise.resolve(); });
    expect(document.title).toContain("Renamed P");
  });

  it("preserves the exact DOM and input draft, suspends hidden effects and hides portals", async () => {
    await render();
    const input = container.querySelector("input")!;
    input.value = "Unsaved input";
    const board = container.querySelector<HTMLElement>("[data-retained-app-view]")!;
    board.scrollTop = 42;
    expect(liveEffects).toBe(1);
    state.path = "/settings";
    state.activeHref = state.path;
    state.activeId = "pages";
    await render();
    expect(liveEffects).toBe(0);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "@" }));
    expect(keyboardEvents).toBe(0);
    expect(board.style.display).toBe("none");
    expect(document.querySelector<HTMLElement>("[data-board-portal]")!.style.display).toBe("none");
    expect(container.querySelector("input")).toBe(input);
    state.activeId = "board";
    state.path = "/all";
    state.activeHref = state.path;
    await render();
    expect(liveEffects).toBe(1);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "@" }));
    expect(keyboardEvents).toBe(1);
    expect(container.querySelector("input")).toBe(input);
    expect(input.value).toBe("Unsaved input");
    expect(board.scrollTop).toBe(42);
    expect(mounts).toBe(1);
  });

  it("does not lend an outgoing board to an incoming tab before its route commits", async () => {
    await render();
    state.activeId = "other";
    state.activeHref = "/projects/another";
    await render();
    expect(container.querySelectorAll("input")).toHaveLength(1);
    state.path = "/projects/another";
    await render();
    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect(liveEffects).toBe(1);
  });

  it("reveals an activated retained destination before Next commits its location", async () => {
    await render();
    Object.assign(state, { activeId: "other", path: "/projects/p", activeHref: "/projects/p" });
    await render();
    const board = container.querySelector('[data-retained-app-view="board:/all"]')!;
    const project = container.querySelector('[data-retained-app-view="other:/projects/p"]')!;
    // The session expects /all while Next's pushState transition still reports the outgoing route.
    Object.assign(state, { activeId: "board", activeHref: "/all" });
    await render();
    expect(board.getAttribute("data-app-view-active")).toBe("true");
    expect(project.getAttribute("data-app-view-active")).toBe("false");
    expect(liveEffects).toBe(1);
    // Later renders in the same gap neither revert nor lend the outgoing route to the incoming tab.
    await render();
    expect(board.getAttribute("data-app-view-active")).toBe("true");
    state.path = "/all";
    await render();
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(2);
    expect(board.getAttribute("data-app-view-active")).toBe("true");
    expect(mounts).toBe(2);
  });

  it("holds an activated retained destination while Next commits an older activation", async () => {
    for (const [id, path] of [["board", "/all"], ["other", "/projects/p"], ["fourth", "/projects/q"]]) {
      Object.assign(state, { activeId: id, path, activeHref: path });
      await render();
    }
    Object.assign(state, { activeId: "board", activeHref: "/all" });
    await render();
    Object.assign(state, { activeId: "other", activeHref: "/projects/p" });
    await render();
    const active = () => [...container.querySelectorAll('[data-app-view-active="true"]')].map((node) => node.getAttribute("data-retained-app-view"));
    expect(active()).toEqual(["other:/projects/p"]);
    state.path = "/all";
    await render();
    expect(active()).toEqual(["other:/projects/p"]);
    state.path = "/projects/p";
    await render();
    expect(active()).toEqual(["other:/projects/p"]);
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(3);
    expect(mounts).toBe(3);
  });

  it("hides retained Home in the render that activates a retained board", async () => {
    state.tabs = [{ id: "home" }, { id: "board" }];
    Object.assign(state, { activeId: "board", path: "/all", activeHref: "/all" });
    await render();
    Object.assign(state, { activeId: "home", path: "/home", activeHref: "/home" });
    await render();
    const home = container.querySelector("[data-retained-home-view]")!;
    expect(home.getAttribute("data-app-view-active")).toBe("true");
    Object.assign(state, { activeId: "board", activeHref: "/all" });
    await render();
    expect(home.getAttribute("data-app-view-active")).toBe("false");
    expect(container.querySelector('[data-retained-app-view="board:/all"]')!.getAttribute("data-app-view-active")).toBe("true");
  });

  it("keeps a hidden board's in-flight read observed across switches", async () => {
    let finish!: (value: string[]) => void;
    const aborted = vi.fn();
    client.setQueryDefaults(["issues", "p"], { queryFn: ({ signal }) => new Promise<string[]>((resolve) => {
      signal.addEventListener("abort", aborted);
      finish = resolve;
    }) });
    client.setQueryData(["issues", "p"], ["old"]);
    for (const [id, path] of [["board", "/all"], ["other", "/projects/p"], ["fourth", "/projects/q"]]) {
      Object.assign(state, { activeId: id, path, activeHref: path });
      await render();
    }
    const read = client.invalidateQueries({ queryKey: ["issues", "p"] });
    expect(client.getQueryCache().find({ queryKey: ["issues", "p"] })?.getObserversCount()).toBe(1);
    Object.assign(state, { activeId: "board", path: "/all", activeHref: "/all" });
    await render();
    expect(aborted).not.toHaveBeenCalled();
    await act(async () => { finish(["fresh"]); await read; });
    expect(client.getQueryData(["issues", "p"])).toEqual(["fresh"]);
    state.tabs = [{ id: "board" }];
    await render();
    expect(client.getQueryCache().find({ queryKey: ["issues", "p"] })?.getObserversCount()).toBe(0);
  });

  it("labels the tab panel from the active tab around the retained host", async () => {
    const renderPanel = () => act(() => root.render(createElement(QueryClientProvider, { client }, createElement(AppTabPanel, { children: createElement("p") }))));
    await renderPanel();
    const panel = container.querySelector("#app-tab-content")!;
    expect(panel.getAttribute("role")).toBe("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe("app-tab-board");
    Object.assign(state, { activeId: "other", path: "/projects/p", activeHref: "/projects/p" });
    await renderPanel();
    expect(panel.getAttribute("aria-labelledby")).toBe("app-tab-other");
    expect(panel.querySelector('[data-app-view-active="true"]')?.getAttribute("data-retained-app-view")).toBe("other:/projects/p");
  });

  it("bounds retained weight and releases closed tabs", async () => {
    await render();
    for (const [id, path] of [["other", "/projects/p2"], ["fourth", "/projects/p3"], ["pages", "/projects/p4"]]) {
      Object.assign(state, { activeId: id, path, activeHref: path });
      await render();
    }
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(4);
    expect(liveEffects).toBe(1);
    state.tabs = [{ id: "pages" }];
    await render();
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(1);
  });

  it("keeps a rotation through ten restored light tabs hot, and shrinks under heap pressure", async () => {
    const routes = ["/home", "/all", "/projects/p", "/projects/p/pages/a", "/projects/q/pages/b", "/pull-requests?pr=one",
      "/projects/p/routines", "/projects/p/triage", "/projects/p/feedback", "/projects/p/objectives"];
    const smallPage = { database_schema: null, content: { type: "doc", content: [{ type: "paragraph" }] } };
    client.setQueryData(["page", "a"], smallPage); client.setQueryData(["page", "b"], smallPage);
    state.tabs = routes.map((href, index) => ({ id: `t${index}`, href }));
    const visit = async (index: number) => {
      const url = new URL(routes[index], "https://test.invalid");
      Object.assign(state, { activeId: `t${index}`, path: url.pathname, search: url.search.slice(1), activeHref: routes[index] });
      await render();
    };
    for (let index = 0; index < routes.length; index++) await visit(index);
    const firstVisits = mounts;
    for (let round = 0; round < 2; round++) for (let index = 0; index < routes.length; index++) await visit(index);
    expect(mounts).toBe(firstVisits);
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(routes.length - 1);
    expect(liveEffects).toBe(1);
    // Past half of the heap limit, the earlier five-unit capacity applies again.
    withEarlierCapacity();
    await visit(1);
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(5);
  });

  it("stages the weighted budget by JS heap use", () => {
    expect(retainedAppViewBudget(undefined)).toBe(10);
    expect(retainedAppViewBudget({ usedJSHeapSize: 40, jsHeapSizeLimit: 100 })).toBe(10);
    expect(retainedAppViewBudget({ usedJSHeapSize: 60, jsHeapSizeLimit: 100 })).toBe(6);
    expect(retainedAppViewBudget({ usedJSHeapSize: 80, jsHeapSizeLimit: 100 })).toBe(3);
  });

  it("keeps independent same-route selections through an incoming query transition", async () => {
    state.search = "view=first";
    state.activeHref = "/all?view=first";
    await render();
    const input = container.querySelector("input")!;
    state.activeId = "other";
    state.activeHref = "/all?view=second";
    await render();
    expect(container.querySelectorAll("input")).toHaveLength(1);
    expect(container.querySelector("input")).toBe(input);
    state.search = "view=second";
    await render();
    expect(container.querySelectorAll("input")).toHaveLength(2);
    expect([...container.querySelectorAll("[data-board-search]")].map((element) => element.getAttribute("data-board-search"))).toEqual(["view=first", "view=second"]);
    expect(liveEffects).toBe(1);
  });

  it("keeps the outgoing DOM until an active close commits its replacement route", async () => {
    await render();
    const input = container.querySelector("input");
    state.tabs = state.tabs.filter((tab) => tab.id !== "board");
    state.activeId = "pages";
    state.activeHref = "/settings";
    await render();
    expect(container.querySelector("input")).toBe(input);
    expect(mounts).toBe(1);
    state.path = state.activeHref;
    await render();
    expect(container.querySelectorAll("input")).toHaveLength(0);
    expect(liveEffects).toBe(0);
  });

  it("adopts the startup board after account-tab restoration without another key", () => {
    const route = { pathname: "/all", search: "", projectSegment: null };
    const startup = retainAppView([], route, null, new Set());
    const restored = retainAppView(startup, route, "board", new Set(["board"]));
    expect(restored).toHaveLength(1);
    expect(restored[0].key).toBe(startup[0].key);
    expect(restored[0].tabId).toBe("board");
  });

  it("qualifies only the exact retained tab and repeatable selection for local navigation", () => {
    const route = { pathname: "/all", search: "view=first", projectSegment: null };
    const views = retainAppView([], route, "board", new Set(["board"]));
    expect(isRetainedDestination(views, "board", "/all?view=first")).toBe(true);
    expect(isRetainedDestination(views, "other", "/all?view=first")).toBe(false);
    expect(isRetainedDestination(views, "board", "/all?view=second")).toBe(false);
    expect(isRetainedDestination(views, "board", "/projects/p/pages")).toBe(false);
    expect(isRetainedDestination(views, "board", "https://external.test/all")).toBe(false);
    const consumed = [{ ...views[0], route: { ...route, search: "" }, href: "/all?view=first" }];
    expect(isRetainedDestination(consumed, "board", "/all?view=first")).toBe(true);
    expect(isRetainedDestination(consumed, "board", "/all?view=second")).toBe(false);
  });

  it("measures each view once per recomputation and keeps an unchanged result", () => {
    const open = new Set(["a", "b", "c", "d", "e"]);
    const route = (id: string) => ({ pathname: `/projects/${id}`, search: "", projectSegment: id });
    const visits: string[] = [];
    let views: ReturnType<typeof retainAppView> = [];
    for (const id of ["a", "b", "c", "d", "e", "c"]) {
      visits.push(id);
      views = retainAppView(views, route(id), id, open, { budget: 6, limit: 6, visits, cost: () => 1 });
    }
    const cost = vi.fn((view: { key: string; tabId: string | null }) => view.tabId === "a" ? 3 : 1);
    const next = retainAppView(views, route("c"), "c", open, { budget: 4, limit: 6, visits, cost });
    const measured = cost.mock.calls.map(([view]) => view.key);
    expect(new Set(measured).size).toBe(measured.length);
    expect(next.map((view) => view.tabId)).toEqual(["b", "d", "e", "c"]);
    cost.mockClear();
    const same = retainAppView(next, route("c"), "c", open, { budget: 4, limit: 6, visits, cost });
    expect(same).toBe(next);
    expect(cost.mock.calls.length).toBeLessThanOrEqual(next.length);
    expect(retainAppView(next, { pathname: "/settings", search: "", projectSegment: null }, "c", open)).toBe(next);
  });

  it("measures retained views without searching the document", async () => {
    vi.spyOn(surfaces, "preparedBoardSurface").mockReturnValue(Board);
    const search = vi.spyOn(document, "querySelector");
    for (const [id, path] of [["board", "/all"], ["other", "/projects/p"], ["board", "/all"], ["other", "/projects/p"]]) {
      Object.assign(state, { activeId: id, path, activeHref: path });
      await render();
    }
    expect(search.mock.calls.filter(([selector]) => String(selector).startsWith("[data-retained-app-view"))).toEqual([]);
    expect(container.querySelectorAll("[data-retained-app-view]")).toHaveLength(2);
  });

  it.each([2, 4, 6])("adapts to late frequent visits across twelve tabs under budget %s", (budget) => {
    const open = new Set(Array.from({ length: 12 }, (_, i) => `t${i}`));
    let views: ReturnType<typeof retainAppView> = [];
    let visits: string[] = [];
    const sequence = [...Array.from({ length: 12 }, (_, i) => i), ...Array.from({ length: 10 }, (_, i) => [10, 11, i % 3]).flat()];
    let misses = 0;
    for (const index of sequence) {
      const tabId = `t${index}`;
      const route = { pathname: `/projects/p${index}`, search: "", projectSegment: `p${index}` };
      if (!views.some((view) => view.tabId === tabId)) misses++;
      visits = [...visits, tabId].slice(-32);
      views = retainAppView(views, route, tabId, open, { budget, limit: 6, visits, cost: () => 1 });
      expect(views.length).toBeLessThanOrEqual(budget);
      expect(views.at(-1)?.tabId).toBe(tabId);
    }
    if (budget >= 4) {
      expect(views.map((view) => view.tabId)).toContain("t10");
      expect(views.map((view) => view.tabId)).toContain("t11");
      // Twelve compulsory first visits plus fewer misses than the 30 returns
      // that a two-slot LRU would miss in this three-destination pattern.
      expect(misses).toBeLessThan(30);
    }
    // A new visit pattern replaces formerly frequent tabs rather than pinning them.
    for (let i = 0; i < 40; i++) {
      const tabId = `t${i % 3}`;
      visits = [...visits, tabId].slice(-32);
      views = retainAppView(views, { pathname: `/projects/p${i % 3}`, search: "", projectSegment: `p${i % 3}` }, tabId, open, { budget, limit: 6, visits, cost: () => 1 });
    }
    // An unused spare slot may retain one older view; neither old favourite can
    // displace the three newly frequent destinations when the budget fits them.
    if (budget === 4) expect(views.filter((view) => ["t10", "t11"].includes(view.tabId!)).length).toBeLessThanOrEqual(1);
    if (budget === 2) expect(views.filter((view) => ["t10", "t11"].includes(view.tabId!))).toHaveLength(0);
  });
});
