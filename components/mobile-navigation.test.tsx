// @vitest-environment jsdom
import { act, useLayoutEffect, useState, type MouseEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { SecondarySidebarProvider, useMobileSecondarySidebar } from "@/lib/secondary-sidebar-context";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MobileNavigation, type MobileMenuPanel } from "./mobile-navigation";
import type { Project } from "@/lib/types";
import { openMobileSidebar, setMobileSidebarOpen } from "@/lib/mobile-sidebar";

const navigation = vi.hoisted(() => ({ visit: vi.fn(), mobile: true, pathname: "/projects/aurora" }));
// With AI unless a test takes it away (MIN-851).
const ai = vi.hoisted(() => ({ numo: true }));
vi.mock("@/lib/use-ai-availability", async () => ({
  ...(await import("@/test/ai-available-mock")).aiAvailableModule,
  useNumoAvailable: () => ai.numo,
}));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname, useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/app-link", () => ({ default: ({ href, onClick, children, ...props }: {
  href: string; onClick?: () => void; children: ReactNode;
}) => <a {...props} href={href} onClick={(event: MouseEvent) => { event.preventDefault(); onClick?.(); navigation.visit(href); }}>{children}</a> }));
vi.mock("./app-sidebar", () => ({
  SidebarFrame: ({ children, onNavigate, focusRef }: { children: ReactNode; onNavigate: (link: HTMLAnchorElement) => void; focusRef: React.Ref<HTMLElement> }) => <aside ref={focusRef} tabIndex={-1} onClickCapture={(event) => { const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]"); if (link) onNavigate(link); }}>{children}</aside>,
  SidebarRows: ({ sections }: { sections: { label?: string; items: { key: string; href?: string; label: string; onClick: () => void; browseKey?: string }[] }[] }) => sections.map((section, index) => <section key={index}>{section.label && <h2>{section.label}</h2>}{section.items.map((item) => item.href
    ? <a key={item.key} href={item.href} onClick={(event) => { event.preventDefault(); navigation.visit(item.href); }}>{item.label}</a>
    : <button key={item.key} data-mobile-menu-branch={item.browseKey} onClick={item.onClick}><svg />{item.label}</button>)}</section>),
}));
vi.mock("./mobile-nav-actions", () => ({
  MobileNumoButton: () => <button aria-label="Numo" />,
  MobileCreateButton: () => <button aria-label="New" />,
}));
// The picker's own sheet is search-select's concern: here, one button per option.
vi.mock("@/components/search-select", () => ({ SearchSelect: ({ trigger, options, onChange, menuActions }: { trigger: ReactNode; options: { value: string; label: string }[]; onChange: (value: string) => void; menuActions?: { id: string; label: string; onSelect: () => void }[] }) => <div data-test-picker>
  {trigger}{options.map((option) => <button key={option.value} data-test-option={option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}
  {menuActions?.map((action) => <button key={action.id} data-test-action={action.id} onClick={action.onSelect}>{action.label}</button>)}
</div> }));
vi.mock("@/components/project-orb", () => ({ ProjectOrb: () => <span /> }));
vi.mock("@/components/icon", () => ({ AppIcon: (props: { className?: string }) => <svg aria-hidden className={props.className} /> }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => navigation.mobile }));
const activeElement = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)].find((node) => !node.closest("[inert]"))!;
const tab = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("[data-mobile-nav-tabs] button")].find((button) => button.textContent === label)!;
const activePanel = () => activeElement<HTMLElement>("[data-mobile-sidebar-panel]");
let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
/** Lets a closed sidebar slide out of sight, after which it starts afresh. */
const slideOut = () => act(() => { vi.advanceTimersByTime(400); });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  ai.numo = true;
  navigation.visit.mockClear();
  navigation.mobile = true;
  navigation.pathname = "/projects/aurora";
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  container = document.createElement("div"); container.className = "app-workspace"; document.body.appendChild(container); root = createRoot(container);
});
afterEach(async () => { await act(() => { setMobileSidebarOpen(false); root.unmount(); }); container.remove(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const messages = { Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", projects: "Projects", settings: "Settings", switchProject: "Switch project", searchPlaceholder: "Search" }, Creation: { searchProject: "Search projects" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } };
const aurora = { id: "aurora", name: "Aurora" } as Project;

it("lists every destination on one level, under a picker of the projects' sections", async () => {
  const objectives: MobileMenuPanel = { key: "aurora-objectives", title: "Objectives", sidebarRoute: "/projects/aurora/objectives", sections: [] };
  const auroraPanel: MobileMenuPanel = { key: "project-aurora", title: "Aurora", project: aurora, sections: [{ items: [
    { key: "tickets", label: "Issues", href: "/projects/aurora", active: true },
    { key: "objectives", label: "Objectives", panel: objectives },
    { key: "settings", label: "Project settings", panel: { key: "settings-aurora", title: "Project settings", sidebarRoute: "/projects/aurora/settings" } },
  ] }] };
  const beaconPanel: MobileMenuPanel = { key: "project-beacon", title: "Beacon", project: { id: "beacon", name: "Beacon" } as Project, sections: [{ items: [
    { key: "tickets", label: "Issues", href: "/projects/beacon" },
  ] }] };
  await act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={messages}>
    <MobileNavigation initialPanels={[auroraPanel]} sections={[
      { items: [{ key: "home", label: "Home", href: "/home" }, { key: "routines", label: "Routines", panel: { key: "routines", title: "Routines", sidebarRoute: "/routines" } }] },
      { items: [{ key: "project-aurora", label: "Aurora", href: "/projects/aurora", panel: auroraPanel }, { key: "project-beacon", label: "Beacon", href: "/projects/beacon", panel: beaconPanel },
        { key: "new-project", label: "New project" }] },
    ]} onSearch={() => {}} />
  </NextIntlClientProvider></div>));
  const dialog = () => document.querySelector('[role="dialog"]');
  await act(() => openMobileSidebar());
  // The current project's sections, as links, the page's own one marked.
  const tiles = [...document.querySelectorAll<HTMLAnchorElement>("[data-mobile-project-tiles] a")];
  // Its settings come first, beside the picker, named for screen readers.
  expect(tiles.map((tile) => [tile.getAttribute("aria-label") ?? tile.textContent, tile.getAttribute("href")])).toEqual([
    ["Project settings", "/projects/aurora/settings"], ["Issues", "/projects/aurora"], ["Objectives", "/projects/aurora/objectives"],
  ]);
  expect(tiles[1].getAttribute("aria-current")).toBe("page");
  // Nothing opens a level below, and the projects are in the picker only.
  expect(dialog()?.querySelector("[data-mobile-menu-branch], button[aria-label=\"Back\"]")).toBeNull();
  expect(dialog()?.querySelector("[data-mobile-project-picker]")?.textContent).toContain("Aurora");
  expect(dialog()?.querySelectorAll('[data-sidebar-navigation-item], a[href="/projects/beacon"]')).toHaveLength(3);
  expect(dialog()?.textContent).not.toContain("New project");
  // Without a list of its own, the page gives the sidebar no second tab.
  expect(document.querySelector("[data-mobile-nav-tabs]")).toBeNull();
  // Picking a project changes the tiles, not the page.
  await act(() => activeElement<HTMLButtonElement>('[data-test-option="beacon"]').click());
  expect([...document.querySelectorAll<HTMLAnchorElement>("[data-mobile-project-tiles] a")].map((tile) => tile.getAttribute("href"))).toEqual(["/projects/beacon"]);
  expect(navigation.visit).not.toHaveBeenCalled();
  await act(() => activeElement<HTMLAnchorElement>('a[href="/projects/beacon"]').click());
  expect(navigation.visit).toHaveBeenCalledExactlyOnceWith("/projects/beacon");
  expect(dialog()).toBeNull();
  // The next opening starts again on the page's project.
  await slideOut();
  await act(() => openMobileSidebar());
  expect(document.querySelector("[data-mobile-project-picker]")?.textContent).toContain("Aurora");
  await act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  await slideOut();
  await act(() => openMobileSidebar());
  await act(() => activeElement<HTMLAnchorElement>('a[href="/routines"]').click());
  expect(navigation.visit).toHaveBeenLastCalledWith("/routines");
});

it("creates a project from the picker, unless the plan allows no more", async () => {
  const create = vi.fn();
  const panel: MobileMenuPanel = { key: "project-aurora", title: "Aurora", project: aurora, sections: [] };
  const render = (disabled: boolean) => act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={messages}>
    <MobileNavigation initialPanels={[panel]} sections={[{ items: [{ key: "project-aurora", label: "Aurora", href: "/projects/aurora", panel },
      { key: "new-project", label: "New project", onClick: create, disabled }] }]} onSearch={() => {}} />
  </NextIntlClientProvider></div>));
  await render(true);
  await act(() => openMobileSidebar());
  expect(document.querySelector("[data-test-action]")).toBeNull();
  await render(false);
  await act(() => activeElement<HTMLButtonElement>('[data-test-action="new-project"]').click());
  expect(create).toHaveBeenCalledOnce();
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});

it("holds the page's own list in a second tab, and opens on it", async () => {
  const collection: MobileMenuPanel = { key: "collection", title: "Collection", sidebarRoute: "/projects/aurora" };
  function RouteList() {
    const secondary = useMobileSecondarySidebar()!;
    const [query, setQuery] = useState("");
    useLayoutEffect(() => secondary.register(), [secondary.register]);
    return secondary.mobileHost ? <>
      {createPortal(<input aria-label="Collection filter" value={query} onChange={(event) => setQuery(event.target.value)} />, secondary.mobileHost.header)}
      {createPortal(<button>Collection item</button>, secondary.mobileHost.body)}
    </> : null;
  }
  await act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={messages}>
    <SecondarySidebarProvider><RouteList /><MobileNavigation initialPanel={collection} sections={[{ items: [{ key: "home", label: "Home", href: "/home" }] }]} onSearch={() => {}} /></SecondarySidebarProvider>
  </NextIntlClientProvider></div>));
  const open = () => act(() => openMobileSidebar());
  await open();
  expect(activePanel().dataset.mobileSidebarPanel).toBe("page");
  expect(activePanel().textContent).toContain("Collection item");
  // The route's list stays mounted while Go to shows: the page keeps its state.
  const input = activeElement<HTMLInputElement>('input[aria-label="Collection filter"]');
  await act(() => tab("Go to").click());
  expect(activePanel().dataset.mobileSidebarPanel).toBe("goTo");
  expect(input.closest("[inert]")).not.toBeNull();
  await act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  await slideOut();
  // Each opening starts again on the page's list.
  await open();
  expect(activePanel().dataset.mobileSidebarPanel).toBe("page");
  expect(navigation.visit).not.toHaveBeenCalled();
});

it("turns to the list of a destination that has one instead of closing", async () => {
  const objectives: MobileMenuPanel = { key: "aurora-objectives", title: "Objectives", sidebarRoute: "/projects/aurora/objectives",
    render: () => <a href="/projects/aurora/objectives?objective=1" onClick={(event) => event.preventDefault()}>Launch</a> };
  const settings: MobileMenuPanel = { key: "settings-aurora", title: "Project settings", sidebarRoute: "/projects/aurora/settings", render: () => <p>Members</p> };
  const auroraPanel: MobileMenuPanel = { key: "project-aurora", title: "Aurora", project: aurora, sections: [{ items: [
    { key: "tickets", label: "Issues", href: "/projects/aurora", active: true },
    { key: "objectives", label: "Objectives", panel: objectives },
    { key: "settings", label: "Project settings", panel: settings },
  ] }] };
  const routines: MobileMenuPanel = { key: "routines", title: "Routines", sidebarRoute: "/routines", render: () => <p>Daily digest</p> };
  const sections = [{ items: [{ key: "home", label: "Home", href: "/home" }, { key: "routines", label: "Routines", panel: routines }] },
    { items: [{ key: "project-aurora", label: "Aurora", href: "/projects/aurora", panel: auroraPanel }] }];
  // The shell gives the sidebar the new route's panels as the page changes.
  const render = (panels: MobileMenuPanel[]) => act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={messages}>
    <MobileNavigation initialPanels={panels} sections={sections} onSearch={() => {}} />
  </NextIntlClientProvider></div>));
  const dialog = () => document.querySelector('[role="dialog"]');
  const open = () => act(() => openMobileSidebar());
  await render([auroraPanel]);
  await open();
  await act(() => activeElement<HTMLAnchorElement>('[data-mobile-project-tiles] a[href="/projects/aurora/objectives"]').click());
  expect(navigation.visit).toHaveBeenLastCalledWith("/projects/aurora/objectives");
  // Still open until the page is there, then on its list.
  expect(dialog()).not.toBeNull();
  navigation.pathname = "/projects/aurora/objectives";
  await render([auroraPanel, objectives]);
  expect(dialog()).not.toBeNull();
  expect(activePanel().dataset.mobileSidebarPanel).toBe("page");
  expect(activePanel().textContent).toContain("Launch");
  // Picking from that list closes the sidebar as before.
  await act(() => activeElement<HTMLAnchorElement>('a[href="/projects/aurora/objectives?objective=1"]').click());
  expect(dialog()).toBeNull();
  // A Go to row with a list does the same.
  await open();
  await act(() => tab("Go to").click());
  await act(() => activeElement<HTMLAnchorElement>('a[href="/routines"]').click());
  expect(dialog()).not.toBeNull();
  navigation.pathname = "/routines";
  await render([routines]);
  expect(activePanel().textContent).toContain("Daily digest");
  // A destination without a list still closes the sidebar.
  await act(() => tab("Go to").click());
  await act(() => activeElement<HTMLAnchorElement>('[data-mobile-sidebar-panel] a[href="/home"]').click());
  expect(dialog()).toBeNull();
  navigation.pathname = "/home";
  await render([]);
  expect(dialog()).toBeNull();
});

it("opens on the page's list when a screen asks for it", async () => {
  const pages: MobileMenuPanel = { key: "aurora-pages", title: "Pages", sidebarRoute: "/projects/aurora/pages", render: () => <p>Roadmap</p> };
  navigation.pathname = "/projects/aurora/pages";
  await act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={messages}>
    <MobileNavigation initialPanels={[pages]} sections={[]} onSearch={() => {}} />
  </NextIntlClientProvider></div>));
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  await act(() => openMobileSidebar());
  expect(activePanel().dataset.mobileSidebarPanel).toBe("page");
  expect(activePanel().textContent).toContain("Roadmap");
});

it("orders the bottom bar as Home, search, the inbox, Numo and New", async () => {
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={{ Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", searchPlaceholder: "Search" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } }}>
    <MobileNavigation sections={[]} inboxCount={2} inboxBadgeLabel="2 unread items" onSearch={() => {}} />
  </NextIntlClientProvider>));
  const bar = container.querySelector("[data-mobile-navigation]")!;
  expect([...bar.querySelectorAll("a, button")].map((control) => control.getAttribute("aria-label")))
    .toEqual(["Home", "Search", "Inbox — 2 unread items", "Numo", "New"]);
  expect(bar.querySelector('[data-nav-slot="inbox"]')?.hasAttribute("data-nav-badge")).toBe(true);
  expect(bar.querySelector('[data-nav-slot="home"]')?.getAttribute("href")).toBe("/home");
  // The menu button is in the page's header, not here.
  expect(bar.querySelector("[data-mobile-menu-trigger]")).toBeNull();
});

it("leaves Numo out of the bar for an account without AI (MIN-851)", async () => {
  ai.numo = false;
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={{ Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", searchPlaceholder: "Search" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } }}>
    <MobileNavigation sections={[]} inboxCount={0} inboxBadgeLabel="" onSearch={() => {}} />
  </NextIntlClientProvider>));
  const bar = container.querySelector("[data-mobile-navigation]")!;
  expect([...bar.querySelectorAll("a, button")].map((control) => control.getAttribute("aria-label")))
    .toEqual(["Home", "Search", "Inbox", "New"]);
});

it("says on the Home slot what Home asks to complete", async () => {
  navigation.pathname = "/home";
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={messages}>
    <MobileNavigation sections={[]} homeAlertLabel="Assignment rules missing" onSearch={() => {}} />
  </NextIntlClientProvider>));
  const home = container.querySelector('[data-nav-slot="home"]')!;
  expect(home.getAttribute("aria-label")).toBe("Home — Assignment rules missing");
  expect(home.hasAttribute("data-nav-badge")).toBe(true);
  expect(home.getAttribute("aria-current")).toBe("page");
});

it("leaves the inbox slot without a badge when nothing waits", async () => {
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={{ Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", searchPlaceholder: "Search" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } }}>
    <MobileNavigation sections={[]} onSearch={() => {}} />
  </NextIntlClientProvider>));
  const inbox = container.querySelector('[data-nav-slot="inbox"]')!;
  expect(inbox.getAttribute("aria-label")).toBe("Inbox");
  expect(inbox.hasAttribute("data-nav-badge")).toBe(false);
});

it("gives the bar's buttons no focus style of their own", async () => {
  // The focus returns by script once a sheet closes; on a touch screen the
  // browser counts it as visible focus, so a `focus-visible:` style painted
  // the button gray. Keyboard focus comes from the global ring instead.
  await act(() => root.render(<div className="app-shell"><NextIntlClientProvider locale="en" messages={{ Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", searchPlaceholder: "Search" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } }}>
    <MobileNavigation sections={[]} onSearch={() => {}} />
  </NextIntlClientProvider></div>));
  const slots = [...container.querySelectorAll<HTMLButtonElement>("[data-mobile-navigation] button")];
  expect(slots.length).toBeGreaterThan(1);
  for (const slot of slots) expect(slot.className).not.toMatch(/focus-visible:/);
});

it("shows the bar again when a sheet leaves with the field that had the focus", async () => {
  await act(() => root.render(<NextIntlClientProvider locale="en" messages={{ Nav: { goTo: "Go to", mainNavigation: "Main navigation", home: "Home", inbox: "Inbox", searchPlaceholder: "Search" }, Common: { back: "Back", close: "Close", clearFilter: "Clear filter" }, Settings: { filterPlaceholder: "Filter {count} items" } }}>
    <MobileNavigation sections={[]} onSearch={() => {}} />
  </NextIntlClientProvider>));
  const bar = container.querySelector("[data-mobile-navigation]")!;
  const layer = document.body.appendChild(document.createElement("div"));
  const field = layer.appendChild(document.createElement("input"));
  await act(async () => { field.focus(); await Promise.resolve(); });
  expect(bar.hasAttribute("data-typing")).toBe(true);
  // WebKit sends no focusout when the focused field is removed.
  await act(async () => { layer.remove(); await Promise.resolve(); await Promise.resolve(); });
  expect(bar.hasAttribute("data-typing")).toBe(false);
});
