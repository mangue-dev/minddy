// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Category, Member, Objective } from "@/lib/types";

vi.mock("next-intl", () => ({
  useTranslations: (namespace: keyof typeof en) => (key: string) =>
    (en[namespace] as Record<string, string>)[key] ?? key,
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
// The real hook counts each objective's issues from the query cache; the menu
// only needs the list back in some order.
vi.mock("@/lib/use-ordered-objectives", () => ({ useOrderedObjectives: <T,>(objectives: T[]) => objectives }));
vi.mock("@/components/objective-label", () => ({
  OBJECTIVE_PILL_TRIGGER: "", objectivePickerOption: () => ({}),
  ObjectivePill: ({ objective }: { objective: Objective }) => <span>{objective.name}</span>,
  ObjectiveName: ({ objective }: { objective: Objective }) => <span>{objective.name}</span>,
}));
vi.mock("@/components/search-select", () => ({ SearchSelect: () => null, SearchMultiSelect: () => null }));
vi.mock("@/components/date-time-picker", () => ({ DateTimePicker: () => null }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/lib/use-picker-create", () => ({ useCategoryCreateOption: () => null, useObjectiveCreateOption: () => null }));

import { SmartFillCompact, type SmartFillManualFields } from "@/components/issue-compact-fields";

const bug = { id: "cat-bug", name: "Bug", color: "red" } as Category;
const ux = { id: "cat-ux", name: "UX", color: "blue" } as Category;
const launch = { id: "obj-launch", name: "Launch", project_id: "p1", status: "planned" } as Objective;
const camille = { user_id: "user-camille", full_name: "Camille Roy", email: "camille@example.com" } as Member;

let host: HTMLDivElement;
let root: Root;

function manualFields(overrides: Partial<SmartFillManualFields> = {}): SmartFillManualFields {
  return {
    priority: "none", onPriorityChange: vi.fn(),
    effort: null, onEffortChange: vi.fn(),
    categories: [bug, ux], categoryIds: [], onCategoryIdsChange: vi.fn(),
    objectives: [launch], objectiveId: null, onObjectiveChange: vi.fn(),
    ...overrides,
  };
}

function render(element: React.ReactElement) {
  act(() => root.render(<TooltipProvider>{element}</TooltipProvider>));
}

function key(target: Element, name: string) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
  });
}

function menuItem(role: string, name: string): HTMLElement {
  const item = [...document.querySelectorAll<HTMLElement>(`[role="${role}"]`)]
    .find((element) => element.textContent?.trim() === name);
  if (!item) throw new Error(`No ${role} named ${name}`);
  return item;
}

/** A chosen entry runs once the menu has closed, on the next frame. */
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

/** Opens the chevron menu, then the submenu of one property, by keyboard. */
function openSubmenu(label: string) {
  const chevron = host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!;
  key(chevron, "Enter");
  const trigger = menuItem("menuitem", label);
  act(() => trigger.focus());
  key(trigger, "ArrowRight");
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Wide viewport: submenus are Radix flyouts, not the mobile inline rows.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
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

describe("SmartFillCompact split button (MIN-809)", () => {
  it("keeps the left half a toggle", () => {
    const onChange = vi.fn();
    render(<SmartFillCompact value onChange={onChange} manual={manualFields()} />);
    const toggle = host.querySelector<HTMLButtonElement>("[aria-pressed]")!;
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    act(() => toggle.click());
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("says the project still assigns the issue when Smart Fill is off (MIN-1251)", () => {
    const tooltip = (fields: SmartFillManualFields) => {
      render(<SmartFillCompact value={false} onChange={vi.fn()} manual={fields} />);
      vi.useFakeTimers();
      act(() => {
        host.querySelector("[aria-pressed]")!.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
        vi.advanceTimersByTime(1_000);
      });
      vi.useRealTimers();
      const text = document.querySelector('[role="tooltip"]')?.textContent ?? "";
      act(() => root.unmount());
      root = createRoot(host);
      return text;
    };
    const { smartFillOffHint: off, smartFillAssignHint: assigns } = en.IssueUI;
    expect(tooltip(manualFields({ smartAssign: true }))).toContain(`${off} ${assigns}`);
    // Someone is already chosen, or the project does not assign.
    expect(tooltip(manualFields({ smartAssign: true, assigneeId: camille.user_id }))).not.toContain(assigns);
    const plain = tooltip(manualFields());
    expect(plain).toContain(off);
    expect(plain).not.toContain(assigns);
  });

  it("is a toggle alone without values to set by hand", () => {
    render(<SmartFillCompact value onChange={vi.fn()} />);
    expect(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)).toBeNull();
  });

  it("sets the priority from its submenu, without offering no priority", async () => {
    const fields = manualFields();
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.priority);
    expect(() => menuItem("menuitem", en.Priority.none)).toThrow();
    const high = menuItem("menuitem", en.Priority.high);
    key(high, "Enter");
    await settle();
    expect(fields.onPriorityChange).toHaveBeenCalledWith("high");
  });

  it("names each effort once", async () => {
    const fields = manualFields();
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.effort);
    const m = menuItem("menuitem", "M");
    key(m, "Enter");
    await settle();
    expect(fields.onEffortChange).toHaveBeenCalledWith("m");
  });

  it("adds a category and keeps the others, with the menu still open", () => {
    const fields = manualFields({ categoryIds: [bug.id] });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.categories);
    expect(menuItem("menuitem", "Bug").hasAttribute("data-checked")).toBe(true);
    key(menuItem("menuitem", "UX"), "Enter");
    expect(fields.onCategoryIdsChange).toHaveBeenCalledWith([bug.id, ux.id]);
    expect(menuItem("menuitem", "Bug")).toBeTruthy();
  });

  it("finds a value inside the submenus from the search field", () => {
    render(<SmartFillCompact value onChange={vi.fn()} manual={manualFields()} />);
    key(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!, "Enter");
    const search = document.querySelector<HTMLInputElement>('[role="menu"] input')!;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(search, "Launch");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect([...document.querySelectorAll('[role="menuitem"]')].some((item) => item.textContent?.includes("Launch"))).toBe(true);
  });

  it("sets the objective and hides its submenu when the project has none", async () => {
    const fields = manualFields();
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.objective);
    key(menuItem("menuitem", "Launch"), "Enter");
    await settle();
    expect(fields.onObjectiveChange).toHaveBeenCalledWith(launch.id);

    act(() => root.unmount());
    root = createRoot(host);
    render(<SmartFillCompact value onChange={vi.fn()} manual={manualFields({ objectives: [] })} />);
    key(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!, "Enter");
    expect(() => menuItem("menuitem", en.Field.objective)).toThrow();
  });

  it("offers the title only while Smart Fill writes it, then hands it the caret (MIN-813)", async () => {
    const chevron = () => host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!;
    render(<SmartFillCompact value onChange={vi.fn()} manual={manualFields()} />);
    key(chevron(), "Enter");
    expect(() => menuItem("menuitem", en.Field.title)).toThrow();

    act(() => root.unmount());
    document.body.innerHTML = "";
    document.body.append(host);
    root = createRoot(host);
    const onTitleFocus = vi.fn();
    const fields = manualFields({ onTitleRequest: vi.fn(), onTitleFocus });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    key(chevron(), "Enter");
    key(menuItem("menuitem", en.Field.title), "Enter");
    await settle();
    expect(fields.onTitleRequest).toHaveBeenCalledOnce();
    // The closing menu does not take the caret back to the chevron; Radix
    // restores focus on the task after the menu unmounts.
    await settle();
    expect(document.activeElement).not.toBe(chevron());
    expect(onTitleFocus).toHaveBeenCalledOnce();
  });

  it("opens from ⌘⇧F while on, then returns the caret where it was", async () => {
    const input = document.createElement("input");
    input.value = "Fix the login";
    document.body.append(input);
    render(<SmartFillCompact value shortcut onChange={vi.fn()} manual={manualFields()} />);
    expect(host.textContent).toContain("F");
    act(() => {
      input.focus();
      input.setSelectionRange(4, 4);
    });
    act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", {
        key: "f", metaKey: true, shiftKey: true, bubbles: true, cancelable: true,
      }));
    });
    expect(menuItem("menuitem", en.Field.priority)).toBeTruthy();
    key(document.activeElement ?? document.body, "Escape");
    await settle();
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(4);
  });

  it("sets the status, which Smart Fill never fills", async () => {
    const fields = manualFields({ status: "todo", onStatusChange: vi.fn() });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.status);
    expect(menuItem("menuitem", en.Status.todo).hasAttribute("data-checked")).toBe(true);
    key(menuItem("menuitem", en.Status.in_progress), "Enter");
    await settle();
    expect(fields.onStatusChange).toHaveBeenCalledWith("in_progress");
  });

  it("assigns a member or hands the ticket back to Smart Fill, and hides the assignee without members", async () => {
    const fields = manualFields({ assigneeId: null, members: [camille], onAssigneeChange: vi.fn() });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    openSubmenu(en.Field.assignee);
    expect(menuItem("menuitem", en.Field.unassigned).hasAttribute("data-checked")).toBe(true);
    key(menuItem("menuitem", "Camille Roy"), "Enter");
    await settle();
    expect(fields.onAssigneeChange).toHaveBeenCalledWith(camille.user_id);

    act(() => root.unmount());
    root = createRoot(host);
    const assigned = manualFields({
      assigneeId: camille.user_id, members: [camille], onAssigneeChange: vi.fn(), smartAssign: true,
    });
    render(<SmartFillCompact value onChange={vi.fn()} manual={assigned} />);
    openSubmenu(en.Field.assignee);
    expect(menuItem("menuitem", "Camille Roy").hasAttribute("data-checked")).toBe(true);
    key(menuItem("menuitem", en.Field.smartAssign), "Enter");
    await settle();
    expect(assigned.onAssigneeChange).toHaveBeenCalledWith(null);

    act(() => root.unmount());
    root = createRoot(host);
    render(<SmartFillCompact value onChange={vi.fn()} manual={manualFields({ members: [], onAssigneeChange: vi.fn() })} />);
    key(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!, "Enter");
    expect(() => menuItem("menuitem", en.Field.assignee)).toThrow();
  });

  it("opens the due date picker once the menu has closed", async () => {
    const fields = manualFields({ onDueDateRequest: vi.fn() });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    key(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!, "Enter");
    key(menuItem("menuitem", en.Field.dueDate), "Enter");
    expect(fields.onDueDateRequest).not.toHaveBeenCalled();
    await settle();
    expect(fields.onDueDateRequest).toHaveBeenCalledOnce();
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("lists the properties in the order of the form row", () => {
    const fields = manualFields({
      onTitleRequest: vi.fn(),
      status: "todo", onStatusChange: vi.fn(),
      assigneeId: null, members: [camille], onAssigneeChange: vi.fn(),
      relations: { kinds: ["blocks"], onRequest: vi.fn() },
      onDueDateRequest: vi.fn(),
    });
    render(<SmartFillCompact value onChange={vi.fn()} manual={fields} />);
    key(host.querySelector(`[aria-label="${en.IssueUI.smartFillManualAria}"]`)!, "Enter");
    const labels = [...document.querySelectorAll('[role="menu"] [role="menuitem"]')]
      .map((item) => item.textContent?.trim());
    expect(labels).toEqual([
      en.Field.title, en.Field.status, en.Field.priority, en.Field.effort, en.Field.categories,
      en.Field.assignee, en.Relations.relations, en.Field.dueDate, en.Field.objective,
    ]);
  });

  it("ignores ⌘⇧F while Smart Fill is off", () => {
    render(<SmartFillCompact value={false} shortcut onChange={vi.fn()} manual={manualFields()} />);
    const event = new KeyboardEvent("keydown", {
      key: "f", metaKey: true, shiftKey: true, bubbles: true, cancelable: true,
    });
    act(() => { document.body.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});
