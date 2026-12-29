// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import type { PageSummary } from "@/lib/pages-api";
import { TooltipProvider } from "@/components/ui/tooltip";

const h = vi.hoisted(() => ({
  pages: [] as unknown[],
  cellRenders: new Map<string, number>(),
  viewRenders: 0,
  updateView: vi.fn(),
  hidden: [] as string[],
  onOpen: vi.fn(),
  members: [] as never[],
  viewsReady: true,
  loading: false,
}));

// Three entries in manual order; each cell editor only counts its renders,
// which is how a row re-render shows from the outside.
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => false }));
vi.mock("@/lib/use-media-query", () => ({ useMediaQuery: () => false }));
vi.mock("@/lib/use-pages-query", () => ({
  usePagesQuery: () => {
    h.viewRenders += 1;
    return {
      pages: h.pages,
      loading: h.loading,
      createPage: vi.fn(),
      duplicatePage: vi.fn(),
      trashPage: vi.fn(),
      updatePage: vi.fn(),
      prefetchPage: vi.fn(),
    };
  },
}));
vi.mock("@/lib/use-members-query", () => ({ useMembersQuery: () => ({ members: h.members }) }));
vi.mock("@/lib/use-project-capabilities", () => ({
  useProjectCapabilities: () => ({ canWrite: true, canComment: true }),
}));
vi.mock("@/lib/use-page-database", () => ({
  usePageDatabase: () => ({ saveSchema: vi.fn(), pending: false }),
}));
const noFilter = { match: "and", conditions: [] };
vi.mock("@/lib/use-page-database-views", () => ({
  usePageDatabaseViews: () => ({
    views: [], active: null, config: { sort: "position", descending: false, filters: noFilter, hidden: h.hidden }, ready: h.viewsReady, update: h.updateView, select: vi.fn(), create: vi.fn(), rename: vi.fn(), remove: vi.fn(), move: vi.fn(),
  }),
}));
vi.mock("./page-promotion-context", () => ({ usePromotePage: () => vi.fn(), usePromotePages: () => vi.fn() }));
// The selection bar is its own surface (bulk-entity-actions tests).
vi.mock("@/components/bulk-entity-actions", () => ({ BulkEntityActions: () => null }));
vi.mock("@/lib/assistant-panel-context", () => ({ useAssistantPanelActions: () => ({ openIntent: vi.fn() }) }));
vi.mock("./page-database-properties", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  DatabasePropertyCell: ({ page }: { page: { id: string } }) => {
    h.cellRenders.set(page.id, (h.cellRenders.get(page.id) ?? 0) + 1);
    return null;
  },
}));

const { PageDatabaseView } = await import("./page-database-view");

const OWNER = "10000000-0000-4000-8000-000000000001";
const database = {
  id: "db",
  title: "Roadmap",
  database_schema: [{ id: OWNER, name: "Owner", type: "text" }],
  database_title_name: null,
} as unknown as PageSummary;
const entry = (id: string, position: string) => ({ id, title: `Entry ${id}`, parent_id: "db", position, icon: null, database_values: {} });

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  h.pages = [entry("a", "a0"), entry("b", "a1"), entry("c", "a2")];
  h.cellRenders.clear();
  h.onOpen.mockClear();
  h.updateView.mockClear();
  h.viewsReady = true;
  h.loading = false;
  h.hidden = [];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

async function render(onOpen: (id: string) => void = h.onOpen) {
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale="en" messages={en}>
        <TooltipProvider>
          <PageDatabaseView projectId="p1" database={database} onOpen={onOpen} />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
  });
}

const t = en.PageDatabase;
const checkbox = (id: string) => host.querySelector<HTMLElement>(`tr[data-entry-id="${id}"] [role="checkbox"]`)!;
const row = (id: string) => host.querySelector<HTMLElement>(`tr[data-entry-id="${id}"]`)!;

async function openMenu(id: string) {
  const trigger = row(id).querySelector<HTMLElement>(`[aria-label="${t.entryActions}"]`)!;
  await act(async () => {
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
  return document.querySelector<HTMLElement>('[role="menu"]')!;
}

it("re-renders only the entry whose selection changed (MIN-875)", async () => {
  await render();
  const before = new Map(h.cellRenders);
  await act(async () => checkbox("b").click());
  expect(row("b").getAttribute("aria-selected")).toBe("true");
  expect(h.cellRenders.get("a")).toBe(before.get("a"));
  expect(h.cellRenders.get("c")).toBe(before.get("c"));
  expect(h.cellRenders.get("b")).toBe((before.get("b") ?? 0) + 1);
});

it("selects a range with shift-click from the last checked entry", async () => {
  await render();
  await act(async () => checkbox("a").click());
  await act(async () => checkbox("c").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })));
  expect(["a", "b", "c"].map((id) => row(id).getAttribute("aria-selected"))).toEqual(["true", "true", "true"]);
});

it("offers Open for one entry and drops it when the menu acts on a selection", async () => {
  await render();
  let menu = await openMenu("a");
  expect(menu.textContent).toContain(t.openEntry);
  const open = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((item) => item.textContent?.includes(t.openEntry))!;
  // The shared actions menu closes first and runs the action on the next frame.
  await act(async () => {
    open.click();
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
  expect(h.onOpen).toHaveBeenCalledWith("a");

  await act(async () => checkbox("a").click());
  await act(async () => checkbox("b").click());
  menu = await openMenu("a");
  expect(menu.textContent).not.toContain(t.openEntry);
  expect(menu.textContent).toContain(t.duplicate);
});

it("shows no entry before the saved views, with their filters, arrive (MIN-1035)", async () => {
  h.viewsReady = false;
  await render();
  expect(host.querySelectorAll("tr[data-entry-id]")).toHaveLength(0);
  expect(host.textContent).not.toContain(t.noResults);
  expect(host.querySelectorAll("tr[data-loading-row]").length).toBeGreaterThan(0);
});

it("shows placeholder rows until the entries arrive, never an empty table", async () => {
  const pages = h.pages;
  h.pages = [];
  h.loading = true;
  await render();
  expect(host.querySelector("table")!.getAttribute("aria-busy")).toBe("true");
  expect(host.querySelectorAll("tr[data-loading-row]").length).toBeGreaterThan(0);
  expect(host.querySelector('[role="status"]')!.textContent).toBe(en.Common.loading);
  await act(() => root.unmount());

  h.pages = pages;
  h.loading = false;
  root = createRoot(host);
  await render();
  expect(host.querySelectorAll("tr[data-loading-row]")).toHaveLength(0);
  expect(host.querySelectorAll("tr[data-entry-id]")).toHaveLength(3);
});

it("re-renders no entry when a drag starts, and draws the drop line", async () => {
  await render();
  const before = new Map(h.cellRenders);
  const rows = ["a", "b", "c"].map(row);
  rows.forEach((element, index) => {
    element.getBoundingClientRect = () => new DOMRect(0, index * 40, 300, 40);
  });
  document.elementFromPoint = (_x, y) => rows[Math.floor(y / 40)] ?? null;
  // jsdom scrolls nothing, and the drag scrolls near the window's top.
  document.documentElement.scrollBy = () => {};
  const handle = row("a").querySelector<HTMLElement>(`[aria-label="${t.entryActions}"]`)!;
  const move = (y: number) => window.dispatchEvent(new MouseEvent("mousemove", { clientX: 5, clientY: y, bubbles: true, cancelable: true }));
  await act(async () => {
    handle.dispatchEvent(new MouseEvent("mousedown", { clientX: 5, clientY: 5, button: 0, bubbles: true, cancelable: true }));
    move(20);
  });
  expect(document.querySelector(".block-drag-ghost")).not.toBeNull();
  expect(h.cellRenders).toEqual(before);

  await act(async () => move(45));
  expect(row("b").className).toContain("after:top-0");
  expect(h.cellRenders.get("a")).toBe(before.get("a"));
  expect(h.cellRenders.get("c")).toBe(before.get("c"));
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  });
  expect(document.querySelector(".block-drag-ghost")).toBeNull();
  expect(row("b").className).not.toContain("after:top-0");
});

it("shows a column at its width while its edge is dragged, without rendering the view", async () => {
  await render();
  const edge = host.querySelector<HTMLElement>('[data-database-column-resizer="title"]')!;
  edge.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 240, 40);
  const pointer = (target: EventTarget, type: string, x: number) =>
    target.dispatchEvent(new MouseEvent(type, { clientX: x, button: 0, bubbles: true, cancelable: true }));
  const minWidth = () => Number.parseFloat(host.querySelector("table")!.style.minWidth);
  const width = minWidth();
  await act(async () => { pointer(edge, "pointerdown", 100); });
  const renders = h.viewRenders;
  await act(async () => { pointer(window, "pointermove", 130); });
  expect(minWidth()).toBe(width + 30);
  await act(async () => { pointer(window, "pointermove", 160); });
  expect(minWidth()).toBe(width + 60);
  expect(h.viewRenders).toBe(renders);
  await act(async () => { pointer(window, "pointerup", 160); });
  expect(h.updateView).toHaveBeenCalledWith({ widths: { title: 300 } });
});

it("re-renders no entry for a view that shows the same columns", async () => {
  await render();
  const before = new Map(h.cellRenders);
  // A new callback renders the view; the entries have nothing new to show.
  h.hidden = [];
  const views = h.viewRenders;
  await render(() => {});
  expect(h.viewRenders).toBeGreaterThan(views);
  expect(h.cellRenders).toEqual(before);

  const cells = row("a").querySelectorAll("td").length;
  h.hidden = [OWNER];
  await render(() => {});
  expect(row("a").querySelectorAll("td")).toHaveLength(cells - 1);
});
