// @vitest-environment jsdom
import { act } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaletteConfigProvider, buildCategoryOrder } from "../config";
import { createTranslate } from "../i18n";
import { createActionRegistry } from "../registry/ActionRegistry";
import { ItemActionsProvider } from "../registry/providers/ItemActionsProvider";
import type { ActionExecutionContext } from "../registry/types";
import { usePaletteStore } from "../store";
import type { PaletteItem } from "../types";
import type { ResultsListProps } from "../components/ResultsList";
import { SearchView } from "./SearchView";
vi.mock("../styles/SearchView.module.css", () => ({ default: {} }));
vi.mock("../components/SearchBar", () => ({ SearchBar: () => null }));
vi.mock("../components/Footer", () => ({ Footer: () => null }));
vi.mock("../components/ActionsPopover", () => ({ ActionsPopover: () => null }));
// Render every result instead of relying on virtual-list measurements in jsdom.
vi.mock("../components/ResultsList", () => ({
  ResultsList: ({ groups, onSelect, typeLabelOf }: ResultsListProps) => (
    <div role="listbox">
      {groups.map((group) => (
        <section key={group.category ?? ""} aria-label={group.category ?? "(no heading)"}>
          {group.items.map((item) => (
            <button key={item.id} data-item-id={item.id} data-type-label={typeLabelOf?.(item)} onClick={() => onSelect(item)}>
              {item.title}
            </button>
          ))}
        </section>
      ))}
    </div>
  ),
}));

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
const categories = [{ id: "commands", label: "Commands" }, { id: "issues", label: "Issues" }];
const items: PaletteItem[] = [
  { id: "issue-1", title: "Create issue report", filterCategory: "issues" },
  { id: "command-1", title: "Create issue", filterCategory: "commands" },
  { id: "issue-2", title: "Create issue", filterCategory: "issues" },
];
const translate = createTranslate("en");
const context: ActionExecutionContext = { locale: "en", translate, closeMenu: vi.fn(), meta: {} };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  usePaletteStore.getState().reset();
  localStorage.clear();
  localStorage.setItem("minddy-cp:favorites", JSON.stringify(["issue-1"]));
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

async function render(supplemental?: { items: PaletteItem[]; categories?: string[] }) {
  const registry = createActionRegistry();
  registry.register(ItemActionsProvider);
  const allCategories = [...categories, { id: "semantic-issues", label: "Related by meaning" }];
  await act(() => root.render(
    <PaletteConfigProvider value={{ t: translate, locale: "en", categories: allCategories, categoryOrder: buildCategoryOrder(allCategories), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
      <SearchView items={items} supplemental={supplemental} actionContext={context} onClose={vi.fn()} />
    </PaletteConfigProvider>
  ));
}

function resultIds() {
  return [...container.querySelectorAll("[data-item-id]")].map((row) => row.getAttribute("data-item-id"));
}

describe("command palette without favorites", () => {
  it("keeps legacy favorites in their original groups and preserves category navigation", async () => {
    await render();
    expect(resultIds()).toEqual(["command-1", "issue-1", "issue-2"]);
    expect([...container.querySelectorAll("section")].map((group) => group.getAttribute("aria-label"))).toEqual(["Commands", "Issues"]);
    await act(() => usePaletteStore.getState().setCategoryFilter("issues"));
    expect(resultIds()).toEqual(["issue-1", "issue-2"]);
  });

  it("ranks matching issues by relevance without reading legacy favorites", async () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    await render();
    await act(() => usePaletteStore.getState().setQuery("Create issue"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    expect(resultIds()).toEqual(["command-1", "issue-2", "issue-1"]);
    expect(getItem.mock.calls.some(([key]) => key.endsWith(":favorites"))).toBe(false);
    getItem.mockRestore();
  });

  it("offers only the open action even when a legacy caller supplies favorite callbacks", async () => {
    const toggleFavorite = vi.fn();
    const legacyContext = { ...context, isFavorite: () => true, toggleFavorite };
    const item = { ...items[0], execute: vi.fn(() => false as const) };
    const actions = ItemActionsProvider.getActions(item, legacyContext);
    expect(actions.map((action) => action.id)).toEqual(["item.execute"]);
    expect(ItemActionsProvider.getActions(items[0], legacyContext)).toEqual([]);
    expect(await actions[0].execute!(item, legacyContext)).toEqual({ success: true, closeMenu: false });
    expect(item.execute).toHaveBeenCalledOnce();
    expect(toggleFavorite).not.toHaveBeenCalled();
  });
});

describe("command palette supplemental results (MIN-718)", () => {
  const meaning: PaletteItem[] = [
    { id: "issue-9", title: "Enterprise identity federation", filterCategory: "semantic-issues" },
    // Already a text result: never shown twice.
    { id: "issue-2", title: "Create issue", filterCategory: "semantic-issues" },
  ];

  it("appends them after every ranked result, under their own heading, and keeps the active row", async () => {
    await render({ items: [], categories: ["issues"] });
    await act(() => usePaletteStore.getState().setQuery("Create issue"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    const before = usePaletteStore.getState().activeIndex;
    await render({ items: meaning, categories: ["issues"] });
    expect(resultIds()).toEqual(["command-1", "issue-2", "issue-1", "issue-9"]);
    expect([...container.querySelectorAll("section")].map((group) => group.getAttribute("aria-label")))
      .toEqual(["(no heading)", "Related by meaning"]);
    expect(usePaletteStore.getState().activeIndex).toBe(before);
  });

  it("shows nothing extra without a query, or under a tab it was not offered for", async () => {
    await render({ items: meaning, categories: ["issues"] });
    expect(resultIds()).not.toContain("issue-9");
    await act(() => usePaletteStore.getState().setQuery("Create issue"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    await act(() => usePaletteStore.getState().setCategoryFilter("commands"));
    expect(resultIds()).not.toContain("issue-9");
    await act(() => usePaletteStore.getState().setCategoryFilter("issues"));
    expect(resultIds()).toContain("issue-9");
  });
});

describe("issue order in the palette (MIN-726)", () => {
  it("orders issues by tier while browsing, and by relevance once a query is typed", async () => {
    const registry = createActionRegistry();
    registry.register(ItemActionsProvider);
    const tiered: PaletteItem[] = [
      { id: "i-done", title: "Login fails", filterCategory: "issues", searchTier: 2, searchBoost: -0.18, keywords: ["MIN-1"], exactKeywords: ["MIN-1"] },
      { id: "i-todo", title: "Login copy", filterCategory: "issues", searchTier: 1, keywords: ["MIN-3"], exactKeywords: ["MIN-3"] },
      { id: "i-review", title: "Login redirect", filterCategory: "issues", searchTier: 0, searchBoost: 0.04, keywords: ["MIN-4"], exactKeywords: ["MIN-4"] },
      { id: "cmd", title: "Login settings", filterCategory: "commands" },
    ];
    await act(() => root.render(
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories, categoryOrder: buildCategoryOrder(categories), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView items={tiered} actionContext={context} onClose={vi.fn()} />
      </PaletteConfigProvider>
    ));
    expect(resultIds()).toEqual(["cmd", "i-review", "i-todo", "i-done"]);
    await act(() => usePaletteStore.getState().setQuery("login"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    expect(resultIds()).toEqual(["i-review", "i-todo", "cmd", "i-done"]);
    await act(() => usePaletteStore.getState().setQuery("min-1"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    expect(resultIds()[0]).toBe("i-done");
  });
});

describe("ranked results (MIN-1417)", () => {
  const typed = [
    { id: "commands", label: "Commands", searchBoost: 0.1 },
    { id: "pages", label: "Pages", resultLabel: "Pages" },
    { id: "issues", label: "Issues" },
  ];
  const rows: PaletteItem[] = [
    { id: "cmd-inbox", title: "Open the inbox", filterCategory: "commands" },
    { id: "page-notes", title: "Notes on inbox zero", filterCategory: "pages" },
    { id: "issue-inbox", title: "Inbox zero", filterCategory: "issues" },
  ];

  let opening = 0;
  /** Each call is a new opening of the palette. */
  async function renderRows(list = rows) {
    const registry = createActionRegistry();
    registry.register(ItemActionsProvider);
    await act(() => root.render(
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories: typed, categoryOrder: buildCategoryOrder(typed), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView key={++opening} items={list} actionContext={context} onClose={vi.fn()} />
      </PaletteConfigProvider>
    ));
  }

  async function type(query: string) {
    await act(() => usePaletteStore.getState().setQuery(query));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
  }

  it("mixes categories in one list, each row naming its type where asked", async () => {
    await renderRows();
    expect(container.querySelectorAll("section")).toHaveLength(3);
    expect(container.querySelector("[data-type-label]")).toBeNull();
    await type("inbox zero");
    expect(resultIds()).toEqual(["issue-inbox", "page-notes"]);
    expect(container.querySelectorAll("section")).toHaveLength(1);
    expect(container.querySelector("[data-item-id=page-notes]")?.getAttribute("data-type-label")).toBe("Pages");
    expect(container.querySelector("[data-item-id=issue-inbox]")?.hasAttribute("data-type-label")).toBe(false);
  });

  it("ranks a chosen row higher the next time, unless its id is not stable", async () => {
    const twins: PaletteItem[] = [
      { id: "a", title: "Weekly report", filterCategory: "issues", execute: () => {} },
      { id: "b", title: "Weekly review", filterCategory: "issues", execute: () => {} },
      { id: "c", title: "Weekly recap", filterCategory: "issues", execute: () => {}, trackUsage: false },
    ];
    await renderRows(twins);
    await type("weekly re");
    expect(resultIds()).toEqual(["a", "b", "c"]);
    for (const id of ["b", "c"]) {
      await act(async () => { container.querySelector<HTMLButtonElement>(`[data-item-id=${id}]`)!.click(); });
    }
    expect(Object.keys(JSON.parse(localStorage.getItem("minddy-cp:usage")!))).toEqual(["b"]);
    await renderRows(twins);
    await type("weekly re");
    expect(resultIds()[0]).toBe("b");
  });
});

describe("recent rows (MIN-1417)", () => {
  const typed = [
    { id: "commands", label: "Commands" },
    { id: "issues", label: "Issues", recent: true },
    { id: "pull-requests", label: "Pull requests", resultLabel: "Pull requests", recent: true },
  ];
  const command: PaletteItem = { id: "cmd-new", title: "New issue", filterCategory: "commands" };
  const issues: PaletteItem[] = ["a", "b", "c"].map((name) => ({ id: `issue-${name}`, title: `Issue ${name}`, filterCategory: "issues" }));
  const pullRequest: PaletteItem = { id: "pull-request-1", title: "Rank results", filterCategory: "pull-requests", searchOnly: true };

  function used(...ids: string[]) {
    localStorage.setItem("minddy-cp:usage", JSON.stringify(Object.fromEntries(
      ids.map((id, index) => [id, { count: 1, lastUsed: 1_000 - index }]),
    )));
  }

  async function open(list: PaletteItem[], isOnScreen?: (id: string) => boolean) {
    const registry = createActionRegistry();
    await act(() => root.render(
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories: typed, categoryOrder: buildCategoryOrder(typed), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView items={list} actionContext={context} onClose={vi.fn()} isOnScreen={isOnScreen} />
      </PaletteConfigProvider>
    ));
  }

  const headings = () => [...container.querySelectorAll("section")].map((group) => group.getAttribute("aria-label"));

  it("come first, latest first, once each, and leave commands in their group", async () => {
    used("cmd-new", "pull-request-1", "issue-c", "issue-a", "issue-deleted");
    await open([command, ...issues, pullRequest]);
    expect(headings()).toEqual(["Recent", "Commands", "Issues"]);
    expect(resultIds()).toEqual(["pull-request-1", "issue-c", "issue-a", "cmd-new", "issue-b"]);
    expect(container.querySelector("[data-item-id=pull-request-1]")?.getAttribute("data-type-label")).toBe("Pull requests");
  });

  it("give way to a query and to a category tab", async () => {
    used("issue-c");
    await open([command, ...issues]);
    await act(() => usePaletteStore.getState().setCategoryFilter("issues"));
    expect(resultIds()).toEqual(["issue-a", "issue-b", "issue-c"]);
    await act(() => usePaletteStore.getState().setCategoryFilter("all"));
    await act(() => usePaletteStore.getState().setQuery("issue"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    expect(headings()).toEqual(["(no heading)"]);
  });

  it("are at most five, without the record already on screen", async () => {
    const many: PaletteItem[] = Array.from({ length: 8 }, (_, index) => ({ id: `issue-${index}`, title: `Issue ${index}`, filterCategory: "issues" }));
    used(...many.map((item) => item.id));
    await open(many, (id) => id === "issue-0");
    expect(resultIds()).toEqual(["issue-1", "issue-2", "issue-3", "issue-4", "issue-5", "issue-0", "issue-6", "issue-7"]);
  });

  it("keep the highlight on the first row when a more recent one loads late", async () => {
    used("pull-request-1", "issue-b");
    await open([command, ...issues]);
    expect(resultIds()[0]).toBe("issue-b");
    await open([command, ...issues, pullRequest]);
    expect(resultIds()[usePaletteStore.getState().activeIndex]).toBe("pull-request-1");
  });
});

describe("search-only rows (MIN-725)", () => {
  it("leave the default list alone but answer a query and their own tab", async () => {
    const registry = createActionRegistry();
    registry.register(ItemActionsProvider);
    const withTasks = [...categories, { id: "tasks", label: "Task notebook" }];
    const rows: PaletteItem[] = [
      { id: "cmd", title: "Invoice settings", filterCategory: "commands" },
      { id: "task-1", title: "Send the invoice", filterCategory: "tasks", searchOnly: true },
    ];
    await act(() => root.render(
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories: withTasks, categoryOrder: buildCategoryOrder(withTasks), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView items={rows} actionContext={context} onClose={vi.fn()} />
      </PaletteConfigProvider>
    ));
    expect(resultIds()).toEqual(["cmd"]);
    await act(() => usePaletteStore.getState().setQuery("invoice"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    expect(resultIds()).toEqual(["cmd", "task-1"]);
    await act(() => usePaletteStore.getState().setQuery(""));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
    await act(() => usePaletteStore.getState().setCategoryFilter("tasks"));
    expect(resultIds()).toEqual(["task-1"]);
  });
});

describe("highlight across late rows", () => {
  async function renderItems(list: PaletteItem[]) {
    const registry = createActionRegistry();
    await act(() => root.render(
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories, categoryOrder: buildCategoryOrder(categories), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView items={list} actionContext={context} onClose={vi.fn()} />
      </PaletteConfigProvider>
    ));
  }

  it("keeps the highlighted row when rows load above it", async () => {
    const issues: PaletteItem[] = [
      { id: "issue-a", title: "Alpha", filterCategory: "issues" },
      { id: "issue-b", title: "Beta", filterCategory: "issues" },
    ];
    await renderItems(issues);
    await act(() => usePaletteStore.getState().setActiveIndex(1));
    // A group that ranks first arrives late.
    await renderItems([{ id: "command-a", title: "Gamma", filterCategory: "commands" }, ...issues]);
    const ids = resultIds();
    expect(ids[usePaletteStore.getState().activeIndex]).toBe("issue-b");
  });
});

describe("the key that opens the palette", () => {
  it("is not handled by the palette it opened", async () => {
    const onSelectItem = vi.fn();
    const registry = createActionRegistry();
    const palette = (
      <PaletteConfigProvider value={{ t: translate, locale: "en", categories, categoryOrder: buildCategoryOrder(categories), registry, shortcuts: { actionsKey: ";" }, storagePrefix: "minddy-cp" }}>
        <SearchView items={items} actionContext={context} onClose={vi.fn()} onSelectItem={onSelectItem} />
      </PaletteConfigProvider>
    );
    await act(() => root.render(<button type="button">Sub-issue of</button>));
    const menuRow = container.querySelector("button")!;
    // A menu row whose Enter opens the palette (R's relation types). React
    // handles a portaled menu's keys below the document, so the palette's
    // document listeners are attached while that same Enter still bubbles up.
    menuRow.addEventListener("keydown", () => flushSync(() => root.render(palette)));
    const opening = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    // The key was pressed before the palette existed.
    await new Promise((resolve) => setTimeout(resolve, 5));
    act(() => { menuRow.dispatchEvent(opening); });
    expect(onSelectItem).not.toHaveBeenCalled();
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); });
    expect(onSelectItem).toHaveBeenCalledTimes(1);
  });
});
