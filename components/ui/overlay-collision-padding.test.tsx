// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { APP_RAIL_WIDTH } from "@/lib/app-chrome-layout";
import { desktopTitleBarOverlay } from "@/lib/desktop/window-frame";

import {
  overlayCollisionPadding,
  useOverlayCollisionPadding,
  WINDOW_CONTROLS_SAFE_AREA,
} from "./overlay-collision-padding";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
const html = document.documentElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  // jsdom has no layout: Radix scrolls the selected option into view on open.
  Element.prototype.scrollIntoView = () => {};
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  html.removeAttribute("data-desktop-platform");
  html.removeAttribute("data-integrated-caption-controls");
  vi.unstubAllGlobals();
});

let seen: ReturnType<typeof useOverlayCollisionPadding> | null = null;
function Probe({ edge }: { edge?: number }) {
  seen = useOverlayCollisionPadding(edge);
  return null;
}

describe("overlay collision padding", () => {
  it("keeps the same margin on every edge when no window controls cover the page", () => {
    expect(overlayCollisionPadding(false)).toEqual({ top: 10, right: 10, bottom: 10, left: 10 });
    expect(overlayCollisionPadding(false, 12)).toEqual({ top: 12, right: 12, bottom: 12, left: 12 });
  });

  it("keeps the window-controls band clear at the top", () => {
    expect(overlayCollisionPadding(true)).toEqual({
      top: WINDOW_CONTROLS_SAFE_AREA + 10, right: 10, bottom: 10, left: 10,
    });
  });

  it("reserves the band in a browser only once the desktop shell marks the document", async () => {
    await act(async () => root.render(<Probe />));
    expect(seen?.top).toBe(10);

    // Windows and Linux with the integrated caption buttons.
    await act(async () => {
      html.setAttribute("data-desktop-platform", "win32");
      html.setAttribute("data-integrated-caption-controls", "");
    });
    expect(seen?.top).toBe(WINDOW_CONTROLS_SAFE_AREA + 10);

    // A native Windows frame draws its buttons outside the web view.
    await act(async () => html.removeAttribute("data-integrated-caption-controls"));
    expect(seen?.top).toBe(10);

    // macOS always draws its traffic lights over the page.
    await act(async () => html.setAttribute("data-desktop-platform", "darwin"));
    expect(seen?.top).toBe(WINDOW_CONTROLS_SAFE_AREA + 10);
  });

  it("keeps a wider edge chosen by the caller", async () => {
    html.setAttribute("data-desktop-platform", "darwin");
    await act(async () => root.render(<Probe edge={12} />));
    expect(seen).toEqual({ top: WINDOW_CONTROLS_SAFE_AREA + 12, right: 12, bottom: 12, left: 12 });
  });
});

describe("SelectContent position", () => {
  async function openSelect() {
    await act(async () =>
      root.render(
        <Select open value="30">
          <SelectTrigger aria-label="Period"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7</SelectItem>
            <SelectItem value="30">30</SelectItem>
          </SelectContent>
        </Select>,
      ),
    );
    return document.querySelector("[data-slot='select-content']");
  }

  it("aligns the selected option on its trigger in a browser", async () => {
    expect((await openSelect())?.getAttribute("data-align-trigger")).toBe("true");
  });

  it("hangs from its trigger when window controls cover the page", async () => {
    html.setAttribute("data-desktop-platform", "darwin");
    expect((await openSelect())?.getAttribute("data-align-trigger")).toBe("false");
  });
});

describe("floating side panel and the window controls (MIN-1104)", () => {
  const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
  // The declarations of the first rule whose selector line contains `selector`.
  const rule = (selector: string) => {
    const start = css.indexOf(selector);
    expect(start, selector).toBeGreaterThan(-1);
    return css.slice(css.indexOf("{", start), css.indexOf("}", start));
  };

  it("measures the band the desktop app gives its caption buttons", () => {
    expect(desktopTitleBarOverlay("win32").height).toBe(WINDOW_CONTROLS_SAFE_AREA);
    expect(desktopTitleBarOverlay("linux").height).toBe(WINDOW_CONTROLS_SAFE_AREA);
  });

  it("starts the panel below the band inside the app shell, on the content pane's box", () => {
    const shell = rule('&[data-app-shell]:not([data-first-run-open]) [data-slot="side-panel-content"] {');
    expect(shell).toContain(`top: ${WINDOW_CONTROLS_SAFE_AREA}px;`);
    expect(shell).toContain("border-radius: var(--app-pane-radius);");
    // The same box as the pane-mirroring wizards, which start at the rail's
    // edge and so cover the secondary sidebar (MIN-1207).
    expect(rule(".dialog-pane-mirror {")).toContain(`inset: ${WINDOW_CONTROLS_SAFE_AREA}px 12px 36px ${APP_RAIL_WIDTH}px !important;`);
  });

  it("starts the panel below the band outside the shell when the OS draws over the page", () => {
    const outside = rule(':root:is([data-desktop-platform="darwin"], [data-integrated-caption-controls]):not([data-app-shell]) [data-slot="side-panel-content"]');
    expect(outside).toContain(`top: calc(${WINDOW_CONTROLS_SAFE_AREA}px + 1rem);`);
  });
});
