// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CreationMenuGroups } from "@/lib/creation-properties";
import type { Category, Member, Objective } from "@/lib/types";

const fixture = vi.hoisted(() => ({ mobile: false, createCategory: vi.fn(), createObjective: vi.fn() }));

vi.mock("next-intl", () => ({
  useTranslations: (namespace: keyof typeof en) => (key: string) =>
    (en[namespace] as Record<string, string>)[key] ?? key,
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => fixture.mobile }));
// The real hook counts each objective's issues from the query cache; the menu
// only needs the list back in some order.
vi.mock("@/lib/use-ordered-objectives", () => ({ useOrderedObjectives: <T,>(objectives: T[]) => objectives }));
vi.mock("@/components/objective-label", () => ({
  ObjectivePill: ({ objective }: { objective: Objective }) => <span>{objective.name}</span>,
  ObjectiveName: ({ objective }: { objective: Objective }) => <span>{objective.name}</span>,
}));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/lib/use-picker-create", () => {
  const labelFor = (name: string) => `Create “${name}”`;
  return {
    useCategoryCreateOption: () => ({ labelFor, onCreate: fixture.createCategory }),
    useObjectiveCreateOption: () => ({ labelFor, onCreate: fixture.createObjective }),
  };
});

import { AddPropertyMenu, SmartFillSwitch, type AddPropertyMenuProps } from "@/components/creation-properties";

const bug = { id: "cat-bug", name: "Bug", color: "red" } as Category;
const ux = { id: "cat-ux", name: "UX", color: "blue" } as Category;
const launch = { id: "obj-launch", name: "Launch", project_id: "p1", status: "planned" } as Objective;
const camille = { user_id: "user-camille", full_name: "Camille Roy", email: "camille@example.com" } as Member;
const SMART: CreationMenuGroups = {
  manual: ["assignee", "dueDate"],
  smartFill: ["title", "priority", "effort", "category", "relation", "objective"],
};
const MANUAL: CreationMenuGroups = {
  manual: ["assignee", "dueDate", "priority", "effort", "category", "relation", "objective"],
  smartFill: [],
};

let host: HTMLDivElement;
let root: Root;

type Fields = Omit<AddPropertyMenuProps, "open" | "onOpenChange">;
function fields(overrides: Partial<Fields> = {}): Fields {
  return {
    groups: SMART, onOpenPicker: vi.fn(), projectId: "p1",
    members: [camille], onAssigneeChange: vi.fn(),
    onPriorityChange: vi.fn(), onEffortChange: vi.fn(),
    categories: [bug, ux], categoryIds: [], onCategoryIdsChange: vi.fn(),
    objectives: [launch], onObjectiveChange: vi.fn(),
    relationKinds: ["blocks", "related"], onRelationRequest: vi.fn(),
    onTitleRequest: vi.fn(), onTitleFocus: vi.fn(),
    ...overrides,
  };
}

function Menu(props: Fields) {
  const [open, setOpen] = React.useState(false);
  return <AddPropertyMenu {...props} open={open} onOpenChange={setOpen} />;
}

function render(element: React.ReactElement) {
  act(() => root.render(<TooltipProvider>{element}</TooltipProvider>));
}

function key(target: Element, name: string, init: KeyboardEventInit = {}) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }));
  });
}

const button = () => host.querySelector<HTMLButtonElement>("[data-add-property]")!;
/** An entry's name, without its key. */
const nameOf = (element: Element) => element.querySelector(".truncate")?.textContent?.trim();
const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
function item(name: string): HTMLElement {
  const found = items().find((element) => nameOf(element) === name);
  if (!found) throw new Error(`No entry named ${name}`);
  return found;
}

/** A chosen entry runs once the menu has closed, on the next frame. */
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

function openMenu(props: Fields) {
  render(<Menu {...props} />);
  key(button(), "Enter");
}
function openSubmenu(name: string) {
  act(() => item(name).focus());
  key(item(name), "ArrowRight");
}
function search(query: string) {
  const input = document.querySelector<HTMLInputElement>('[role="menu"] input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, query);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  fixture.mobile = false;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Wide viewport: submenus are Radix flyouts, not the mobile inline rows.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView ??= () => {};
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("AddPropertyMenu (MIN-1250)", () => {
  it("separates what is up to the author from what Smart Fill fills, each with its key", () => {
    openMenu(fields());
    const groups = [...document.querySelectorAll('[role="group"]')].map((group) => ({
      name: document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent,
      entries: [...group.querySelectorAll('[role="menuitem"]')].map((entry) =>
        [nameOf(entry), entry.querySelector("kbd")?.textContent ?? null]),
    }));
    expect(groups).toEqual([
      { name: en.IssueUI.addPropertyManualGroup, entries: [[en.Field.assignee, "A"], [en.Field.dueDate, "D"]] },
      { name: en.IssueUI.addPropertySmartFillGroup, entries: [
        [en.Field.title, null], [en.Field.priority, "P"], [en.Field.effort, "E"],
        [en.Field.categories, "L"], [en.Relations.relations, "R"], [en.Field.objective, "O"],
      ] },
    ]);
  });

  it("is one unnamed list without Smart Fill", () => {
    openMenu(fields({ groups: MANUAL }));
    expect(document.querySelector('[role="group"]')).toBeNull();
    expect(items()).toHaveLength(7);
    expect(document.body.textContent).not.toContain(en.IssueUI.addPropertyManualGroup);
  });

  it("lists only what is unset, and leaves once everything is set", () => {
    openMenu(fields({ groups: { manual: ["dueDate"], smartFill: [] } }));
    expect(items().map(nameOf)).toEqual([en.Field.dueDate]);
    act(() => root.unmount());
    root = createRoot(host);
    render(<Menu {...fields({ groups: { manual: [], smartFill: [] } })} />);
    expect(button()).toBeNull();
  });

  it("sets a value from its submenu, without offering the unset one", async () => {
    const props = fields();
    openMenu(props);
    openSubmenu(en.Field.priority);
    expect(() => item(en.Priority.none)).toThrow();
    key(item(en.Priority.high), "Enter");
    await settle();
    expect(props.onPriorityChange).toHaveBeenCalledWith("high");
  });

  it("finds a value from the search field, without the group names", async () => {
    const props = fields();
    openMenu(props);
    search("camille");
    expect(document.querySelector('[role="group"]')).toBeNull();
    expect(items()).toHaveLength(1);
    key(items()[0], "Enter");
    await settle();
    expect(props.onAssigneeChange).toHaveBeenCalledWith(camille.user_id);
  });

  it("offers to create a category or an objective only when nothing matches", async () => {
    openMenu(fields());
    search("bug");
    expect(items().some((entry) => entry.textContent?.includes("Create"))).toBe(false);
    search("Payments");
    expect(items().map((entry) => entry.textContent)).toEqual([
      `${en.Field.categories}Create “Payments”`, `${en.Field.objective}Create “Payments”`,
    ]);
    key(items()[0], "Enter");
    await settle();
    expect(fixture.createCategory).toHaveBeenCalledWith("Payments");
  });

  it("keeps the menu open, and its categories listed, while several are ticked", () => {
    function Form() {
      const [categoryIds, setCategoryIds] = React.useState<string[]>([]);
      return <Menu {...fields({
        categoryIds, onCategoryIdsChange: setCategoryIds,
        groups: { manual: [], smartFill: categoryIds.length ? ["effort"] : ["effort", "category"] },
      })} />;
    }
    render(<Form />);
    key(button(), "Enter");
    openSubmenu(en.Field.categories);
    key(item("Bug"), "Enter");
    key(item("UX"), "Enter");
    expect(item("Bug").hasAttribute("data-checked")).toBe(true);
    expect(item("UX").hasAttribute("data-checked")).toBe(true);
  });

  it("opens the calendar, and an empty project's own pickers, once the menu has closed", async () => {
    const props = fields({ categories: [], objectives: [] });
    for (const [name, property] of [[en.Field.dueDate, "dueDate"], [en.Field.categories, "category"], [en.Field.objective, "objective"]]) {
      openMenu(props);
      key(item(name), "Enter");
      expect(props.onOpenPicker).not.toHaveBeenCalledWith(property);
      await settle();
      expect(props.onOpenPicker).toHaveBeenLastCalledWith(property);
      expect(document.querySelector('[role="menu"]')).toBeNull();
    }
  });

  it("opens the relation picker on the chosen type", async () => {
    const props = fields();
    openMenu(props);
    openSubmenu(en.Relations.relations);
    key(item(en.Relations.related), "Enter");
    await settle();
    expect(props.onRelationRequest).toHaveBeenCalledWith("related");
  });

  it("gives the title its field, then the caret (MIN-813)", async () => {
    const props = fields();
    openMenu(props);
    key(item(en.Field.title), "Enter");
    await settle();
    await settle();
    expect(props.onTitleRequest).toHaveBeenCalledOnce();
    expect(props.onTitleFocus).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(button());
  });

  it.each([["on", SMART], ["off", MANUAL]] as const)("opens from ⌘⇧F with Smart Fill %s, then returns the caret where it was", async (_, groups) => {
    const input = document.createElement("input");
    input.value = "Fix the login";
    document.body.append(input);
    render(<Menu {...fields({ groups })} />);
    act(() => {
      input.focus();
      input.setSelectionRange(4, 4);
    });
    key(input, "f", { metaKey: true, shiftKey: true });
    expect(item(en.Field.priority)).toBeTruthy();
    key(document.activeElement ?? document.body, "Escape");
    await settle();
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(4);
  });

  it("leaves ⌘⇧F to the dialog stacked above it", () => {
    render(<Menu {...fields()} />);
    host.setAttribute("aria-hidden", "true");
    key(document.body, "f", { metaKey: true, shiftKey: true });
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("opens a sheet on a phone, with the same groups and no keys", () => {
    fixture.mobile = true;
    render(<Menu {...fields()} />);
    act(() => button().click());
    expect(document.querySelector("kbd")).toBeNull();
    expect(document.querySelector<HTMLInputElement>("input[placeholder]")?.placeholder).toBe(en.IssueUI.addPropertySearch);
    expect([...document.querySelectorAll("[cmdk-group-heading]")].map((heading) => heading.textContent)).toEqual([
      en.IssueUI.addPropertyManualGroup, en.IssueUI.addPropertySmartFillGroup,
    ]);
  });
});

describe("SmartFillSwitch", () => {
  it("says what it does while on, and only its name while off", () => {
    const onChange = vi.fn();
    render(<SmartFillSwitch value onChange={onChange} hint="" />);
    const toggle = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(host.querySelector(`label[for="${toggle.id}"]`)?.textContent).toBe(en.IssueUI.smartFillRest);
    act(() => toggle.click());
    expect(onChange).toHaveBeenCalledWith(false);
    render(<SmartFillSwitch value={false} onChange={onChange} hint="" />);
    expect(host.textContent).toBe(en.IssueUI.smartFillChip);
  });
});
