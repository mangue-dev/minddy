// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const layout = readFileSync(join(process.cwd(), "app/layout.tsx"), "utf8");
const styles = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

describe("desktop drag band", () => {
  it("is mounted by the root layout before every route surface", () => {
    const band = layout.indexOf('className="desktop-drag-band"');
    const children = layout.indexOf("{children}", band);

    expect(band).toBeGreaterThan(-1);
    expect(children).toBeGreaterThan(band);
    expect(layout).toContain("<DesktopChrome />");
  });

  it("covers the macOS titlebar and excludes interactive controls", () => {
    expect(styles).toContain(
      'html[data-desktop-platform="darwin"] .desktop-drag-band',
    );
    expect(styles).toMatch(/\.desktop-drag-band\s*\{[\s\S]*?height:\s*44px;[\s\S]*?-webkit-app-region:\s*drag;/);
    expect(styles).toMatch(/html\[data-desktop-platform="darwin"\][\s\S]*?:is\([\s\S]*?button,[\s\S]*?\)\s*\{\s*-webkit-app-region:\s*no-drag;/);
  });

  it("keeps creation controls non-draggable below the application bar", () => {
    expect(styles.includes('.sidebar-brand-row { -webkit-app-region: no-drag; }')).toBe(true);
    expect(styles).toMatch(/:root\[data-app-layout="desktop"\][\s\S]*?&\[data-desktop-app\]\[data-app-top-bar\] \.desktop-drag-band \{ display: none; \}/);
    expect(styles).toContain('html[data-integrated-caption-controls]:not([data-app-top-bar]) .desktop-drag-band');
    expect(styles).not.toContain(':has(.app-top-bar)');
  });

  // Chromium does not clip these regions to their scroll container: a control
  // scrolled out of view would cut the header and the tab bar above it.
  it("keeps the page's scrolled controls out of the drag regions", () => {
    const reset = styles.match(/([^{}]*)\{\s*-webkit-app-region: initial;\s*\}/)?.[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    expect(reset).toBeTruthy();
    document.documentElement.setAttribute("data-desktop-app", "");
    document.body.innerHTML = `
      <div class="app-top-bar"><button data-keeps="tab"></button></div>
      <div class="app-shell">
        <nav><a href="/home" data-keeps="rail"></a></nav>
        <div class="sidebar-nav-panel">
          <div class="secondary-sidebar-header"><button data-keeps="sidebar header"></button></div>
          <div role="button" tabindex="0" data-loses="sidebar row"></div>
        </div>
        <main tabindex="-1" data-keeps="main">
          <div class="app-content-header"><button data-keeps="page header"></button></div>
          <div role="log"><pre tabindex="0" data-loses="code block"></pre><button data-loses="work row"></button><a href="/x" data-loses="link"></a></div>
          <div role="dialog" tabindex="-1" data-keeps="dialog"><button data-keeps="dialog button"></button></div>
        </main>
      </div>
      <div role="menu" tabindex="-1" data-keeps="menu"></div>`;
    const lost = [...document.querySelectorAll<HTMLElement>("[data-keeps], [data-loses]")]
      .filter((element) => element.matches(reset!));
    expect(lost.map((element) => element.dataset.loses ?? `kept: ${element.dataset.keeps}`))
      .toEqual(["sidebar row", "code block", "work row", "link"]);
  });
});
