// @vitest-environment jsdom

import { act, createElement, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarVisibilityButton } from "@/components/sidebar-visibility-button";
import { SecondarySidebarDock } from "@/components/secondary-sidebar-dock";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarVisibilityProvider, useSidebarVisibility } from "./sidebar-visibility-context";
import en from "@/messages/en.json";

const viewport = vi.hoisted(() => ({ compact: false }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => false }));
vi.mock("@/lib/use-media-query", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useMediaQuery: () => viewport.compact,
}));
vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: ReactNode }) => children,
  Tooltip: ({ children }: { children: ReactNode }) => children,
  TooltipTrigger: ({ children }: { children: ReactNode }) => children,
  TooltipContent: () => null,
}));
vi.mock("@/lib/use-window-buttons", () => ({
  useHoldWindowButtons: vi.fn(),
  useWideLayout: () => true,
}));

/** The toggle, the dock holding one navigation row, and the rail. */
function Navigation() {
  const { hidden } = useSidebarVisibility();
  return createElement("div", null,
    createElement(SidebarVisibilityButton),
    createElement(SecondarySidebarDock, {
      hidden, children: createElement("a", { href: "/all" }, "My issues"),
    }),
    createElement("nav", { "data-app-rail": "" }, createElement("span", null, "Home")),
  );
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  // The choice persists in localStorage now; tests start from the docked state.
  window.localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false, addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  });
  viewport.compact = false;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function render() {
  const children: ReactNode = createElement(TooltipProvider, null,
    createElement(SidebarVisibilityProvider, {
      children: createElement(Navigation),
    }),
  );
  act(() => root.render(createElement(NextIntlClientProvider, {
    locale: "en", messages: { Nav: en.Nav }, children,
  })));
}

function button() {
  return container.querySelector<HTMLButtonElement>("button")!;
}

function isHidden() {
  return container.querySelector("[data-sidebar-hidden]")?.getAttribute("data-sidebar-hidden") === "true";
}

function panel() {
  return container.querySelector<HTMLElement>("[data-open]");
}

describe("sidebar visibility", () => {
  it("persists the toggle in localStorage across remounts", () => {
    render();
    expect(isHidden()).toBe(false);
    act(() => button().click());
    expect(isHidden()).toBe(true);
    expect(window.localStorage.getItem("minddy.sidebar-hidden")).toBe("true");
    act(() => button().click());
    expect(window.localStorage.getItem("minddy.sidebar-hidden")).toBe("false");
    expect(isHidden()).toBe(false);
  });

  it("applies the stored choice at first render and follows other tabs", () => {
    window.localStorage.setItem("minddy.sidebar-hidden", "true");
    render();
    expect(isHidden()).toBe(true);
    // Another tab's write lands in this tab's storage, then its `storage`
    // event replays the change here.
    window.localStorage.setItem("minddy.sidebar-hidden", "false");
    act(() => window.dispatchEvent(new StorageEvent("storage", {
      key: "minddy.sidebar-hidden",
    })));
    expect(isHidden()).toBe(false);
  });

  it("hydrates the stored choice without a server/client mismatch", async () => {
    window.localStorage.setItem("minddy.sidebar-hidden", "true");
    const children: ReactNode = createElement(NextIntlClientProvider, {
      locale: "en", messages: { Nav: en.Nav },
      children: createElement(TooltipProvider, null,
        createElement(SidebarVisibilityProvider, {
          children: createElement(Navigation),
        })),
    });
    container.innerHTML = renderToStaticMarkup(children);
    const problems: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      problems.push(args.map(String).join(" "));
    });
    let hydratedRoot: Root | null = null;
    await act(async () => { hydratedRoot = hydrateRoot(container, children); });
    spy.mockRestore();
    expect(problems.join("\n")).not.toMatch(/hydrat/i);
    expect(isHidden()).toBe(true);
    await act(async () => { hydratedRoot!.unmount(); });
  });

  it("folds the secondary sidebar out of reach and brings it back with the same toggle", () => {
    render();
    expect(button().getAttribute("aria-label")).toBe("Hide sidebar");
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(panel()?.dataset.open).toBe("true");
    expect(panel()?.hasAttribute("inert")).toBe(false);
    act(() => button().click());
    expect(button().getAttribute("aria-label")).toBe("Show sidebar");
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect(panel()?.dataset.open).toBe("false");
    // Folded, its rows leave the focus order and the accessibility tree.
    expect(panel()?.hasAttribute("inert")).toBe(true);
    expect(panel()?.getAttribute("aria-hidden")).toBe("true");
    act(() => button().click());
    expect(isHidden()).toBe(false);
    expect(panel()?.hasAttribute("inert")).toBe(false);
  });

  it("forces the sidebar hidden and disables the toggle below 1200 px", () => {
    viewport.compact = true;
    render();
    expect(panel()?.dataset.open).toBe("false");
    expect(isHidden()).toBe(true);
    expect(button().disabled).toBe(true);
    expect(button().className).toContain("cursor-not-allowed");
    act(() => button().click());
    expect(isHidden()).toBe(true);
    viewport.compact = false;
    render();
    expect(isHidden()).toBe(false);
    expect(button().disabled).toBe(false);
  });

  it("keeps the breakpoint authoritative after a wider-screen show choice", () => {
    render();
    act(() => button().click());
    act(() => button().click());
    expect(isHidden()).toBe(false);

    viewport.compact = true;
    render();
    expect(isHidden()).toBe(true);
    expect(button().disabled).toBe(true);

    viewport.compact = false;
    render();
    expect(isHidden()).toBe(false);
  });

  it("follows viewport defaults until a visibility preference is chosen", () => {
    render();
    expect(isHidden()).toBe(false);
    viewport.compact = true;
    render();
    expect(isHidden()).toBe(true);
    viewport.compact = false;
    render();
    expect(isHidden()).toBe(false);
  });

  it("keeps the navigation mounted across hide and show instead of remounting it", () => {
    render();
    const navigationPanel = panel();
    const row = container.querySelector("a");
    act(() => button().click());
    expect(panel()).toBe(navigationPanel);
    expect(container.querySelector("a")).toBe(row);
    act(() => button().click());
    expect(panel()).toBe(navigationPanel);
    expect(container.querySelector("a")).toBe(row);
  });

  it("gives the sidebar's width to the content while the panel keeps its own", () => {
    render();
    const reserve = container.querySelector<HTMLElement>("[data-sidebar-hidden]")!;
    expect(reserve.style.width).toBe("320px");
    act(() => button().click());
    expect(reserve.style.width).toBe("0px");
    // The rows do not reflow while the reserve travels.
    expect(panel()?.style.width).toBe("320px");
    act(() => button().click());
    expect(reserve.style.width).toBe("320px");
  });

  it("recalls the hidden sidebar over the content while the pointer is on the rail", () => {
    render();
    act(() => button().click());
    const reserve = container.querySelector<HTMLElement>("[data-sidebar-hidden]")!;
    expect(panel()?.dataset.open).toBe("false");
    expect(panel()?.hasAttribute("inert")).toBe(true);

    const rail = container.querySelector("[data-app-rail] span")!;
    act(() => { rail.dispatchEvent(new MouseEvent("pointerover", { bubbles: true })); });
    expect(panel()?.dataset.open).toBe("true");
    expect(panel()?.dataset.floating).toBe("true");
    expect(panel()?.hasAttribute("inert")).toBe(false);
    expect(document.body.getAttribute("data-sidebar-floating")).toBe("true");
    // Recalled, not docked: the content keeps the full width.
    expect(reserve.style.width).toBe("0px");

    // Off both the rail and the panel, it leaves again.
    act(() => { document.body.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 900, clientY: 400 })); });
    expect(panel()?.dataset.open).toBe("false");
    expect(panel()?.hasAttribute("inert")).toBe(true);
    expect(document.body.hasAttribute("data-sidebar-floating")).toBe(false);
  });

  it("does not float a docked sidebar when the pointer reaches the rail", () => {
    render();
    const rail = container.querySelector("[data-app-rail] span")!;
    act(() => { rail.dispatchEvent(new MouseEvent("pointerover", { bubbles: true })); });
    expect(panel()?.dataset.open).toBe("true");
    expect(panel()?.dataset.floating).toBe("false");
  });
});
