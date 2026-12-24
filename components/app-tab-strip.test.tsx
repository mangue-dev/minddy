// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppTabStrip } from "@/components/app-tab-strip";

const mocks = vi.hoisted(() => {
  const session = {
    getActiveHref: () => null, activate: vi.fn(), close: vi.fn(() => Promise.resolve()), prefetch: vi.fn(),
    update: vi.fn(), move: vi.fn(), retry: vi.fn(), goHome: vi.fn(), getSnapshot: () => ({ activeId: "home-tab" }),
  };
  const tabs = [
    { id: "home-tab", href: "/home", pinned: false, custom_name: null },
    { id: "inbox-tab", href: "/inbox", pinned: false, custom_name: null },
  ];
  return {
    unread: 0,
    pending: null as { href: string } | null,
    renders: new Map<string, number>(),
    tabsValue: { tabs, activeId: "home-tab", session, busy: false, error: null, loading: false, loadError: false, reload: vi.fn() },
    none: [] as never[],
    noCounts: {},
    projects: { projects: [] as never[] },
    metadata: { pageById: new Map(), objectiveById: new Map(), prById: new Map(), routineById: new Map(), issueById: new Map(), sessionById: new Map() },
  };
});

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/app-tabs-context", () => ({ useAppTabs: () => mocks.tabsValue }));
vi.mock("@/lib/pending-navigation", () => ({ usePendingNavigation: () => mocks.pending }));
vi.mock("@/lib/projects-context", () => ({ useProjects: () => mocks.projects }));
vi.mock("@/lib/use-app-tab-metadata", () => ({ useAppTabMetadata: () => mocks.metadata }));
vi.mock("@/lib/use-pull-request-queries", () => ({ useOpenPullRequestCountQuery: () => 0 }));
vi.mock("@/lib/use-billing-query", () => ({ usePlanGates: () => ({ agentsAllowed: true }) }));
vi.mock("@/lib/use-notifications", () => ({ useNotifications: () => ({ unreadCount: mocks.unread }) }));
vi.mock("@/lib/use-invitations-query", () => ({ useMyInvitations: () => ({ invitations: mocks.none }) }));
vi.mock("@/lib/use-smart-assign-warnings-query", () => ({ useSmartAssignWarningsQuery: () => ({ warnings: mocks.none }) }));
vi.mock("@/lib/code-agent/code-activity", () => ({
  useCodeActivitySignals: () => ({ busy: false, unreadSessionId: null, awaitsAnswer: false }),
}));
vi.mock("@/lib/use-triage-counts-query", () => ({ useTriageCountsQuery: () => ({ counts: mocks.noCounts }) }));
vi.mock("@/lib/keyboard/use-mod-shortcut", () => ({ useModKey: () => "⌘" }));
vi.mock("@/lib/use-drag-announcements", () => ({ useDragAnnouncements: () => ({}), useStripInstructions: () => ({ draggable: "" }), dragAnnouncementHost: () => undefined }));
vi.mock("@/lib/app-tab-location", () => ({ appTabRoute: (href: string) => {
  const url = new URL(href, "https://minddy.invalid");
  return { section: url.pathname.slice(1), sessionId: url.searchParams.get("session") };
}  }));
vi.mock("@/components/drag-cursor", () => ({ DragCursor: () => null }));
vi.mock("@/components/app-tab-icon", () => ({ AppTabIcon: () => null }));
vi.mock("@/components/app-tab-item", () => ({
  AppTabItem: ({ tab, label, badge, width, onActivate, onClose }: {
    tab: { id: string }; label: string; badge?: ReactNode; width?: number; onActivate: () => void; onClose: () => void;
  }) => {
    mocks.renders.set(tab.id, (mocks.renders.get(tab.id) ?? 0) + 1);
    return <div data-width={width}>
      <button type="button" role="tab" data-app-tab-id={tab.id} onClick={onActivate}>{label}{badge}</button>
      <button type="button" data-close={tab.id} onClick={onClose}>close</button>
    </div>;
  },
}));

let container: HTMLDivElement;
let root: Root;
const render = () => act(async () => root.render(
  <TooltipProvider><AppTabStrip onNewTab={() => {}} /></TooltipProvider>,
));

beforeEach(() => {
  mocks.unread = 0;
  mocks.pending = null;
  mocks.renders.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

it("re-renders only the tab whose badge changed when the strip updates (MIN-875)", async () => {
  await render();
  const home = mocks.renders.get("home-tab");
  const inbox = mocks.renders.get("inbox-tab");
  expect(container.querySelector('[aria-label="inboxBadge"]')).toBeNull();

  // An unrelated strip update (same values) leaves every tab alone.
  await render();
  expect(mocks.renders.get("home-tab")).toBe(home);
  expect(mocks.renders.get("inbox-tab")).toBe(inbox);

  // A new unread notification only concerns the Inbox tab's badge.
  mocks.unread = 3;
  await render();
  expect(mocks.renders.get("home-tab")).toBe(home);
  expect(mocks.renders.get("inbox-tab")).toBe((inbox ?? 0) + 1);
  expect(container.querySelector('[data-app-tab-id="inbox-tab"] [aria-label="inboxBadge"]')).not.toBeNull();
});

it("keeps each memoized tab acting on its own tab", async () => {
  await render();
  mocks.unread = 1;
  await render();
  await act(async () => container.querySelector<HTMLElement>('[data-app-tab-id="inbox-tab"]')?.click());
  expect(mocks.tabsValue.session.activate).toHaveBeenLastCalledWith("inbox-tab");
  await act(async () => container.querySelector<HTMLElement>('[data-close="home-tab"]')?.click());
  expect(mocks.tabsValue.session.close).toHaveBeenLastCalledWith("home-tab");
});

it("names the pending destination on the active tab before the router commits it", async () => {
  await render();
  const tab = () => container.querySelector('[data-app-tab-id="home-tab"]')?.textContent;
  const inbox = () => container.querySelector('[data-app-tab-id="inbox-tab"]')?.textContent;
  const before = tab();
  mocks.pending = { href: "/routines" };
  await render();
  expect(tab()).not.toBe(before);
  expect(tab()).toContain("routines");
  // Other tabs keep their own location.
  expect(inbox()).toContain("inbox");
});

it("names the Agents tab after the open conversation once it has a title (MIN-1234)", async () => {
  mocks.pending = { href: "/agents?session=cs" };
  const tab = () => container.querySelector('[data-app-tab-id="home-tab"]')?.textContent;
  mocks.metadata = { ...mocks.metadata, sessionById: new Map([["cs", { id: "cs", title: null }]]) };
  await render();
  expect(tab()).toBe("agentsPage");
  mocks.metadata = { ...mocks.metadata, sessionById: new Map([["cs", { id: "cs", title: "Fix the sign-in redirect" }]]) };
  await render();
  expect(tab()).toBe("Fix the sign-in redirect");
});

it("stretches the tabs left on the rail up to the more-tabs menu when the tail overflows", async () => {
  const original = mocks.tabsValue;
  const tabs = ["home", "inbox", "trash", "library"].map((section) => (
    { id: `${section}-tab`, href: `/${section}`, pinned: false, custom_name: null }
  ));
  mocks.tabsValue = { ...original, tabs };
  // 532 px strip: three tabs fit at their 140 px floor, the fourth does not.
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(532);
  try {
    await render();
    const shown = [...container.querySelectorAll<HTMLElement>("[data-width]")];
    expect(shown).toHaveLength(3);
    expect(container.querySelector('[aria-label="moreTabs"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="newTab"]')).not.toBeNull();
    // (520 after the strip's side padding - 8 padding - 52 for the new-tab
    // button, its offset and margin - 32 for the menu button - 2 gaps) / 3,
    // rounded down.
    for (const tab of shown) expect(tab.dataset.width).toBe("140");
  } finally {
    width.mockRestore();
    mocks.tabsValue = original;
  }
});
