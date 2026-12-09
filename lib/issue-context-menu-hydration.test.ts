// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useState, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { IssueActionsMenu, IssueContextMenu } from "@/components/issue-context-menu";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/components/search-menu", () => ({
  DropdownSearchRow: ({ children }: { children: ReactNode }) => createElement("div", null, children),
  searchInputClass: "",
}));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

describe("pointer menu hydration", () => {
  it.each([null, { x: 120, y: 240 }])("hydrates without replacing the surrounding shell when position is %j", async (position) => {
    const onRecoverableError = vi.fn();
    const tree = createElement("section", null,
      createElement("button", null, "Existing sidebar row"),
      createElement(IssueContextMenu, {
        position,
        onClose: vi.fn(),
        actions: [{ id: "edit", label: "Edit", onSelect: vi.fn() }],
        searchable: false,
      }));
    const browserDocument = document;
    let html: string;
    vi.stubGlobal("document", undefined);
    try {
      html = renderToString(tree);
    } finally {
      vi.stubGlobal("document", browserDocument);
    }
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = html;
    const row = host.querySelector("button");
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(host, tree, { onRecoverableError });
        await nextFrame();
      });
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(host.querySelector("button")).toBe(row);
      // A menu that never opened leaves nothing in <body> (MIN-910).
      expect(Boolean(document.querySelector('[data-slot="dropdown-menu-trigger"]'))).toBe(Boolean(position));
      expect(Boolean(document.querySelector('[role="menu"]'))).toBe(Boolean(position));
    } finally {
      await act(() => root?.unmount());
      host.remove();
    }
  });

  it("mounts on its first opening and stays mounted once closed", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const render = (position: { x: number; y: number } | null) => act(async () => {
      root.render(createElement(IssueContextMenu, {
        position,
        onClose: vi.fn(),
        actions: [{ id: "edit", label: "Edit", onSelect: vi.fn() }],
        searchable: false,
      }));
      await nextFrame();
    });
    const trigger = () => document.querySelector('[data-slot="dropdown-menu-trigger"]');
    try {
      await render(null);
      expect(trigger()).toBeNull();
      await render({ x: 10, y: 20 });
      expect(trigger()).not.toBeNull();
      expect(document.querySelector('[role="menu"]')).not.toBeNull();
      await render(null);
      // Kept for the close animation and the next opening.
      expect(trigger()).not.toBeNull();
    } finally {
      await act(() => root.unmount());
      host.remove();
    }
  });

  it("retains pointer placement, keyboard selection, and Escape after hydration", async () => {
    const selected = vi.fn();
    function Surface() {
      const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
      return createElement("section", null,
        createElement("button", {
          onContextMenu: (event) => {
            event.preventDefault();
            setPosition({ x: event.clientX, y: event.clientY });
          },
        }, "Open actions"),
        createElement(IssueContextMenu, {
          position,
          onClose: () => setPosition(null),
          actions: [{ id: "edit", label: "Edit", onSelect: selected }],
        }));
    }
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const open = async () => {
      await act(() => {
        host.querySelector("button")!.dispatchEvent(new MouseEvent("contextmenu", {
          bubbles: true, clientX: 120, clientY: 240,
        }));
      });
      await act(nextFrame);
    };
    try {
      await act(() => root.render(createElement(Surface)));
      await open();
      const anchor = document.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')!;
      expect(anchor.style.left).toBe("120px");
      expect(anchor.style.top).toBe("240px");
      const input = document.querySelector("input")!;
      expect(document.activeElement).toBe(input);
      await act(() => {
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      });
      expect(document.activeElement?.getAttribute("role")).toBe("menuitem");
      await act(() => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      await act(nextFrame);
      expect(selected).toHaveBeenCalledTimes(1);
      expect(document.querySelector('[role="menu"]')).toBeNull();
      expect(document.activeElement).not.toBe(anchor);

      await open();
      await act(() => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      });
      expect(document.querySelector('[role="menu"]')).toBeNull();
      expect(selected).toHaveBeenCalledTimes(1);
      expect(document.querySelector('[data-slot="dropdown-menu-trigger"]')).toBe(anchor);
    } finally {
      await act(() => root.unmount());
      host.remove();
    }
  });
});


describe("button menu picker handoff", () => {
  it.each([
    { searchable: false, submenu: false, label: "Favorite" },
    { searchable: true, submenu: false, label: "Unlink PR" },
    { searchable: false, submenu: true, label: "Unlink PR" },
  ])("restores trigger focus after an ordinary action: %j", async ({ searchable, submenu, label }) => {
    const selected = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const leaf = { id: "ordinary", label, onSelect: selected };
    try {
      await act(() => root.render(createElement(IssueActionsMenu, {
        trigger: createElement("button", { type: "button" }, "More"),
        searchable,
        actions: submenu ? [{ id: "parent", label: "PR", children: [leaf] }] : [leaf],
      })));
      const trigger = host.querySelector("button")!;
      await act(() => {
        trigger.focus();
        trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      await act(nextFrame);
      if (searchable) {
        await act(() => {
          document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        });
      }
      if (submenu) {
        await act(() => {
          document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        });
        await act(nextFrame);
      }
      expect(document.activeElement?.textContent).toBe(label);
      await act(() => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      await act(nextFrame);
      await act(nextFrame);
      expect(selected).toHaveBeenCalledOnce();
      expect(document.querySelector('[role="menu"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    } finally {
      await act(() => root.unmount());
      host.remove();
    }
  });

  it("searches, closes before selection, and lets the next surface retain focus", async () => {
    const closed = vi.fn();
    const selected = vi.fn();
    function Surface() {
      const [pickerOpen, setPickerOpen] = useState(false);
      return createElement("section", null,
        createElement(IssueActionsMenu, {
          trigger: createElement("button", { type: "button" }, "More"),
          searchable: true,
          onOpenChange: (open) => { if (!open) closed(); },
          actions: [
            { id: "other", label: "Unrelated action" },
            { id: "due", label: "Set due date", transfersFocus: true, onSelect: () => {
              expect(closed).toHaveBeenCalledOnce();
              expect(document.querySelector('[role="menu"]')).toBeNull();
              selected();
              setPickerOpen(true);
            } },
          ],
        }),
        pickerOpen ? createElement("input", { "aria-label": "Date picker", autoFocus: true }) : null);
    }
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const open = async () => {
      await act(() => {
        host.querySelector("button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      await act(nextFrame);
    };
    try {
      await act(() => root.render(createElement(Surface)));
      await open();
      const input = document.querySelector<HTMLInputElement>('[aria-label="search"]')!;
      expect(document.activeElement).toBe(input);
      // Use the native setter so React observes the browser input event.
      await act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "due");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect([...document.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent)).toEqual(["Set due date"]);
      await act(() => {
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      await act(nextFrame);
      expect(selected).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(host.querySelector('[aria-label="Date picker"]'));
      await act(nextFrame);
      expect(document.activeElement).toBe(host.querySelector('[aria-label="Date picker"]'));

      await open();
      expect(document.querySelector<HTMLInputElement>('[aria-label="search"]')?.value).toBe("");
      await act(() => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      });
      expect(document.querySelector('[role="menu"]')).toBeNull();
      await act(nextFrame);
      expect(document.activeElement).toBe(host.querySelector("button"));
    } finally {
      await act(() => root.unmount());
      host.remove();
    }
  });
});
