// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PANEL_LEAVE_MS,
  SidebarPanelSwap,
  panelTravel,
  usePanelDirection,
  useSlideIn,
  type PanelDirection,
} from "@/components/sidebar-panel-transition";

beforeEach(() => vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("sidebar panel swaps", () => {
  async function swap(run: (tools: {
    show: (name: string | null) => Promise<void>;
    panel: (name: string) => HTMLElement | null;
    select: () => void;
  }) => Promise<void>) {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const select = vi.fn();
    const show = (name: string | null) => act(async () => root.render(createElement(SidebarPanelSwap, {
      panelKey: name, className: "panel", direction: 1,
      children: createElement("button", { onClick: select, "data-panel": name }, name),
    })));
    try {
      await run({ show, select, panel: (name) => host.querySelector<HTMLElement>(`[data-panel="${name}"]`)?.parentElement ?? null });
    } finally {
      await act(async () => root.unmount());
      host.remove();
    }
  }

  it("disables outgoing controls immediately while the next panel accepts focus and clicks", () => swap(async ({ show, panel, select }) => {
    await show("old");
    await show("new");
    expect(panel("old")!.hasAttribute("inert")).toBe(true);
    expect(panel("old")!.getAttribute("aria-hidden")).toBe("true");
    const incoming = panel("new")!.querySelector("button")!;
    expect(panel("new")!.hasAttribute("inert")).toBe(false);
    incoming.focus();
    incoming.click();
    expect(document.activeElement).toBe(incoming);
    expect(select).toHaveBeenCalledOnce();
  }));

  // MIN-1297: an animation that never ran left the sidebar empty.
  it("is visible at rest without any animation having run", () => swap(async ({ show, panel }) => {
    await show("old");
    expect(panel("old")!.hasAttribute("data-arriving")).toBe(false);
    await show("new");
    // Nothing hides the panel but the browser's own starting style.
    expect(panel("new")!.hasAttribute("data-leaving")).toBe(false);
    expect(panel("new")!.style.opacity).toBe("");
    expect(panel("new")!.style.transform).toBe("");
  }));

  it("removes the panel that left on a timer, not on the end of a transition", () => swap(async ({ show, panel }) => {
    await show("old");
    await show(null);
    expect(panel("old")!.hasAttribute("data-leaving")).toBe(true);
    await act(async () => vi.advanceTimersByTime(PANEL_LEAVE_MS));
    expect(panel("old")).toBeNull();
  }));

  it("brings a panel back in its own element when it is called again while leaving", () => swap(async ({ show, panel }) => {
    await show("old");
    const element = panel("old");
    await show("new");
    await show("old");
    expect(panel("old")).toBe(element);
    expect(element!.hasAttribute("inert")).toBe(false);
    await act(async () => vi.advanceTimersByTime(PANEL_LEAVE_MS));
    expect(panel("new")).toBeNull();
    expect(panel("old")).toBe(element);
  }));
});

describe("another page in the panel on screen", () => {
  it("slides in without ever writing a hidden style, and cancels what it started", async () => {
    const node = document.createElement("div");
    const cancel = vi.fn();
    node.animate = vi.fn(() => ({ cancel }) as unknown as Animation);
    const element = { current: node };
    function Probe({ name }: { name: string }) {
      useSlideIn(element, name, true);
      return null;
    }
    const root = createRoot(document.createElement("div"));
    await act(async () => root.render(createElement(Probe, { name: "a" })));
    expect(node.animate).not.toHaveBeenCalled();
    await act(async () => root.render(createElement(Probe, { name: "b" })));
    expect(node.animate).toHaveBeenCalledTimes(2);
    expect(node.style.opacity).toBe("");
    await act(async () => root.unmount());
    expect(cancel).toHaveBeenCalledTimes(2);
  });
});

describe("level swap direction (MIN-877)", () => {
  const seen: PanelDirection[] = [];
  function Probe({ depth, panelKey }: { depth: number; panelKey: string }) {
    seen.push(usePanelDirection(depth, panelKey));
    return null;
  }

  async function sequence(steps: [number, string][]) {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const root = createRoot(document.createElement("div"));
    const directions: (PanelDirection | undefined)[] = [];
    try {
      for (const [depth, panelKey] of steps) {
        seen.length = 0;
        await act(() => root.render(createElement(Probe, { depth, panelKey })));
        directions.push(seen.at(-1));
      }
    } finally {
      await act(() => root.unmount());
    }
    return directions;
  }

  it("descends and climbs back in opposite directions", async () => {
    expect(await sequence([
      [0, "home"], [1, "project-a"], [2, "secondary"], [1, "project-a"], [0, "home"],
    ])).toEqual([0, 1, 1, -1, -1]);
  });

  it("marks a lateral swap and keeps the direction while the panel stays", async () => {
    // A re-render on the same panel (a badge update) replays nothing.
    expect(await sequence([
      [0, "home"], [1, "project-a"], [1, "project-a"], [1, "project-b"],
    ])).toEqual([0, 1, 1, 0]);
  });
});

describe("panel travel", () => {
  it("slides every swap, a lateral one forward like a descent", () => {
    expect([panelTravel(1), panelTravel(0), panelTravel(-1)]).toEqual([1, 1, -1]);
  });
});
