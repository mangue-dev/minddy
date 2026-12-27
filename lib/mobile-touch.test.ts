import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { THEME_PRESETS } from "./theme-presets";

/**
 * MIN-284 — finger comfort, checked where it lives.
 *
 * The primitives of `components/ui/` carry their own touch behavior under a
 * coarse pointer (components/ui/touch-target.ts): 44 px targets, press
 * feedback, no tap delay. `app/globals.css` keeps what is page-wide: the safe
 * areas revealed by the root layout's `viewport-fit=cover`, the tap highlight
 * and the zoom-on-focus guard of hand-written fields.
 *
 * None of this is visible from a development workstation: a renamed
 * `data-slot`, a lost class or a changed size breaks nothing with a mouse, and
 * the app becomes difficult to use on a phone. This test rereads the sources
 * and fails the second they stop saying the same thing. The instruction is then
 * to UPDATE the code to keep the behavior, not to relax the test.
 */

const REPO = process.cwd();
const UI = (name: string) => join(REPO, `components/ui/${name}.tsx`);
const GLOBALS = join(REPO, "app/globals.css");
const TOKENS = join(REPO, "app/tokens.css");
const TOUCH = join(REPO, "components/ui/touch-target.ts");
const LAYOUT = join(REPO, "app/layout.tsx");

const read = (path: string) => readFileSync(path, "utf8");

describe("safe areas", () => {
  it("renders the page full bleed from the root layout", () => {
    const layout = read(LAYOUT);
    // Without `cover`, the window is confined to the safe area and all seven
    // `env(safe-area-inset-*)` values in the repository are 0. This line enables
    // all the safe-area work already written.
    expect(layout).toContain("export const viewport: Viewport");
    expect(layout).toContain('viewportFit: "cover"');
    // And the software keyboard shrinks the LAYOUT viewport, otherwise the
    // anchored composers (pull request, agent session) go behind it.
    expect(layout).toContain('interactiveWidget: "resizes-content"');
  });

  it("does not restrict zoom in the root layout", () => {
    // A `maximumScale` or `userScalable: false` slipped here would be a
    // accessibility flaw, and no MIN-284 patch needs it.
    // We are looking for the KEY, not the mention in this comment that explains
    // why it is intentionally absent.
    const layout = read(LAYOUT);
    expect(layout).not.toContain("maximumScale:");
    expect(layout).not.toContain("userScalable:");
  });

  it("caps centered dialogs above the notch and the home indicator", () => {
    // A tall box that reaches its ceiling must not end under the home
    // indicator once 100dvh extends under it: both insets come off the cap, and
    // the box stays centered (the `translate` is untouched).
    for (const file of ["dialog", "alert-dialog"]) {
      expect(read(UI(file))).toContain(
        "max-h-[calc(100dvh_-_2rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))]",
      );
    }
  });

  it("keeps announcing which edge a sheet is attached to", () => {
    // `data-side` is the only way to know WHICH edge a drawer is attached to,
    // and therefore which inset to apply.
    expect(read(UI("sheet"))).toContain("data-side={side}");
    const css = read(GLOBALS);
    expect(css).toContain('[data-slot="sheet-content"][data-side="bottom"]');
    expect(css).toContain('[data-slot="sheet-content"][data-side="top"]');
  });

  it("clears the notch and the landscape edges around the shell", () => {
    expect(read(GLOBALS)).toMatch(
      /\.app-shell \{\s*padding-top: env\(safe-area-inset-top\);/,
    );
  });
});

describe("bottom sheets on wide screens (MIN-841) and beside a side column", () => {
  const css = read(GLOBALS);
  const sheetSection = css.slice(
    css.indexOf("/* Mobile sheets share one breakpoint and viewport budget."),
    css.indexOf("/* Single-column boards snap from column to column"),
  );
  const wide = sheetSection.slice(
    sheetSection.indexOf("@media (min-width: 640px) {"),
    sheetSection.indexOf("/* A bottom sheet beside iPhone Duo's side column"),
  );

  it("anchors every bottom sheet to the bottom edge from 640 px", () => {
    // A width that follows the screen up to a reading measure and side
    // gutters that clear a landscape notch, but no gap under it: floating, an
    // open iPhone Duo showed its bottom edge in mid-screen. Never a centered
    // dialog.
    expect(wide).toContain("--mobile-sheet-float: 0px;");
    expect(wide).toContain("--mobile-sheet-bottom-radius: 0px;");
    expect(wide).toContain(":is(.mobile-bottom-sheet, .mobile-assistant-sheet)[data-slot=\"sheet-content\"]");
    expect(wide).toContain("[data-slot=\"alert-dialog-content\"]");
    expect(wide).toMatch(/width: min\(100% - 2 \* max\(1rem, env\(safe-area-inset-left\), env\(safe-area-inset-right\)\), 40rem\);/);
    // Centred with a margin written out, so a change of place can slide.
    expect(wide).toContain("margin-left: calc((100% - 2 * (var(--mobile-sheet-gutter) - var(--mobile-sheet-attach)) - var(--sheet-wide-width)) / 2);");
    expect(wide).toContain("transition: margin-left 350ms");
    expect(wide).not.toMatch(/\btop:|translate/);
  });

  it("overrides the full-width sheet rule rather than losing the cascade to it", () => {
    // Same specificity as the base rule: the wide one must come after it.
    const base = "border-radius: var(--mobile-sheet-radius) var(--mobile-sheet-radius) var(--mobile-sheet-bottom-right-radius) var(--mobile-sheet-bottom-left-radius);";
    expect(sheetSection).toContain(base);
    expect(sheetSection.indexOf("@media (min-width: 640px) {")).toBeGreaterThan(sheetSection.indexOf(base));
  });

  it("moves the close button to the foot of iPhone Duo's side column", () => {
    const side = sheetSection.slice(sheetSection.indexOf("/* A bottom sheet beside iPhone Duo's side column"));
    expect(side).toContain("@media (max-width: 639.98px) {");
    expect(side).toContain("--mobile-sheet-column: env(safe-area-inset-right);");
    expect(side).toContain("bottom: max(4px, min(var(--mobile-sheet-bottom-right-radius) * 0.95 - 22px, (var(--mobile-sheet-column) - 44px) / 2));");
    // Every sheet that sets its own padding keeps the column free.
    for (const sheet of [".mobile-picker-sheet", ".mobile-command-palette", ".creation-sheet", ".mobile-assistant-sheet", ".mobile-bottom-sheet"]) {
      const start = css.indexOf(`${sheet}[data-slot="sheet-content"] {`);
      expect(start, sheet).toBeGreaterThan(-1);
      const rule = css.slice(start, css.indexOf("}", start));
      expect(rule, sheet).toContain("var(--mobile-sheet-column)");
    }
    // Sheets built on `Dialog`, pane-sized ones (the changelog, the project
    // wizard) and confirmations reset their sides later in the file: they
    // used to give the column back.
    for (const selector of [
      ".mobile-bottom-sheet[data-mobile-dialog] {",
      ".mobile-bottom-sheet.dialog-pane-mirror[data-mobile-dialog] {",
      "  [data-slot=\"alert-dialog-content\"] {\n    border: 0;",
    ]) {
      const start = css.indexOf(selector);
      expect(start, selector).toBeGreaterThan(-1);
      expect(css.slice(start, css.indexOf("}", start)), selector).toContain("var(--mobile-sheet-column)");
    }
  });

  it("sizes every mobile sheet through the shared budget", () => {
    // A sheet that measured the viewport or the home indicator itself would
    // overflow the top, or pad twice.
    expect(sheetSection).toContain("inset: auto calc(var(--mobile-sheet-gutter) - var(--mobile-sheet-attach)) calc(var(--mobile-keyboard-room) + var(--mobile-sheet-float) - var(--mobile-sheet-attach));");
    const rules = sheetSection.slice(sheetSection.indexOf(":root[data-app-layout=\"mobile\"] {\n  .app-workspace"));
    // One ceiling for every sheet: what the keyboard and the editor's strip
    // leave (MIN-870), under the status bar with a margin. Only the shared
    // room measures the visible height; each sheet caps itself with it.
    const viewportCaps = css.split("\n").filter((line) => line.includes("var(--mobile-visible-height) -"));
    expect(viewportCaps.map((line) => line.trim())).toEqual([
      "--mobile-sheet-room: calc(var(--mobile-visible-height) - var(--mobile-sheet-top-gap) - var(--mobile-sheet-float) + var(--mobile-sheet-attach));",
    ]);
    expect(css).toContain("--mobile-sheet-top-gap: max(1rem, calc(env(safe-area-inset-top) + 0.625rem), calc(var(--window-controls-block-end, 0px) + 0.625rem));");
    // Sheets size themselves from that room, never from the visible height
    // directly: a sheet whose `height` and `max-height` both followed the
    // keyboard had them move apart, and its top dipped and came back.
    const roomUses = css.split("\n").filter((line) => line.includes("var(--mobile-sheet-room") && !line.includes("--mobile-sheet-room:"));
    expect(roomUses.length).toBeGreaterThan(5);
    // The sheets read the home indicator through the shared tokens only.
    const bottomInsets = rules.split("\n").filter((line) => line.includes("env(safe-area-inset-bottom)"));
    expect(bottomInsets).toEqual([]);
  });

  it("attaches a sheet's sides at once while the keyboard moves (MIN-1029)", () => {
    // The side border is rounded to device pixels and the width is not:
    // animated together, the content box changed width on every frame and a
    // description being opened for writing reflowed its lines.
    const transitions = css
      .split("\n")
      .filter((line) => line.trim().startsWith("transition-property:") && line.includes("clip-path"));
    expect(transitions.length).toBeGreaterThan(0);
    for (const line of transitions) {
      const properties = line.slice(line.indexOf(":") + 1).replace(";", "").split(",").map((p) => p.trim());
      for (const side of ["left", "right", "width", "border-width", "inset", "border-left-width", "border-right-width"]) {
        expect(properties, line).not.toContain(side);
      }
    }
  });
});

describe("touch targets", () => {
  it("keeps every button size under 44 px, so the hit area is still needed", () => {
    const button = read(UI("button"));
    // The six sizes of `buttonVariants`, in Tailwind units (1 = 0.25rem = 4px).
    // The day one of them reaches 11 (44px), the extended target becomes
    // unnecessary for that size: it is time to revisit the rule, not keep it
    // out of habit.
    // The phone layout raises text buttons to 44px itself (PHONE_TEXT_BUTTON);
    // the target is still needed for its 40px icon buttons and for a touch
    // screen in the desktop layout, where these heights apply.
    const heights = [
      /default:\s*\n?\s*`\$\{PHONE_TEXT_BUTTON\} h-9 /, // 36
      /sm: `\$\{PHONE_TEXT_BUTTON\} h-8 /, // 32
      /lg: `\$\{PHONE_TEXT_BUTTON\} h-10 /, // 40
      /icon: `\$\{PHONE_ICON_BUTTON\} size-9 p-0`/, // 36
      /"icon-sm": `\$\{PHONE_ICON_BUTTON\} size-8 p-0`/, // 32
      /"icon-lg": `\$\{PHONE_ICON_BUTTON\} size-10 p-0`/, // 40
    ];
    expect(button).toContain("app-mobile:not-data-[variant=link]:min-h-11");
    expect(button).toContain("app-mobile:min-h-10 app-mobile:min-w-10");
    for (const height of heights) expect(button).toMatch(height);
  });

  it("keeps the attributes the button's touch classes are keyed on", () => {
    const button = read(UI("button"));
    expect(button).toContain('data-slot="button"');
    // `data-variant` carries the exclusion for inline links, whose target would
    // otherwise overflow into the paragraph.
    expect(button).toContain("data-variant={variant}");
    expect(button).toContain("link:");
  });

  it("grows the button target without moving its drawing", () => {
    const touch = read(TOUCH);
    // `max()` does the sorting: values above 44 keep their size, and the rest
    // grow to it. No height is hard-coded, so a primitive size change needs no
    // adjustment — only the test above will notice it.
    expect(touch).toMatch(/COARSE_BUTTON_HIT_AREA =\s*"[^"]*not-data-\[variant=link\]:pointer-coarse:after:w-\[max\(100%,44px\)\]/);
    expect(touch).toContain("not-data-[variant=link]:pointer-coarse:after:h-[max(100%,44px)]");
    expect(read(UI("button"))).toMatch(/`\$\{COARSE_BUTTON_TOUCH_ACTION\} \$\{COARSE_BUTTON_HIT_AREA\} \$\{COARSE_BUTTON_PRESS\}/);
    // The button keeps the positioning supplied by its utilities: `relative` is
    // deliberately set in `@layer base`, so a Tailwind `absolute` can win — also
    // under a coarse pointer.
    const tokens = read(TOKENS);
    expect(tokens).toMatch(/@layer base \{[\s\S]*?\[data-slot="button"\] \{\s*position: relative;/);
    expect(tokens).not.toMatch(/@media \(pointer: coarse\) \{\s*\[data-slot="button"\]/);
  });

  it("keeps the geometry the isolated controls' targets are computed on", () => {
    // The checkbox REUSES its own pseudo-element: on a 16 px square, a -14 px
    // inset gives 16 + 2×14 = 44. If its base size changes, the inset no longer
    // produces 44 px.
    const checkbox = read(UI("checkbox"));
    expect(checkbox).toContain('data-slot="checkbox"');
    expect(checkbox).toMatch(/size-4 .*after:absolute after:-inset-x-3 after:-inset-y-2 pointer-coarse:after:-inset-\[14px\]/);

    // The slider thumb and the switch carry no `::after` of their own, so the
    // centered hit area is the only one.
    const slider = read(UI("slider"));
    expect(slider).toContain('data-slot="slider-thumb"');
    expect(slider).toMatch(/className=\{`relative block h-4 w-0 [^`]*\$\{COARSE_HIT_AREA\}/);
    const switchUi = read(UI("switch"));
    expect(switchUi).toContain('data-slot="switch"');
    expect(switchUi).toMatch(/h-5 w-\[34px\]/);
    expect(switchUi).toContain("${COARSE_HIT_AREA}");
    expect(switchUi.replace(/\$\{COARSE_HIT_AREA\}/g, "")).not.toContain("after:");
    expect(read(TOUCH)).toMatch(/COARSE_HIT_AREA =\s*"[^"]*pointer-coarse:after:w-\[max\(100%,44px\)\]/);
  });

  it("grows the tab target through `::before`, never `::after`", () => {
    // The active-tab indicator is drawn by an `after:` utility, so we do not put
    // ours in the same place.
    //
    // This trait MOVED: it is no longer on the
    // trigger but on an indicator that slides from one tab to another
    // (`data-slot="tabs-indicator"`, the `line` variant that minddy uses
    // everywhere). The trigger's `::after` is therefore free today. **We keep
    // `::before` anyway**: it costs nothing and keeps us resilient if the
    // indicator ever moves back.
    const tabs = read(UI("tabs"));
    expect(tabs).toContain('data-slot="tabs-indicator"');
    expect(tabs).toMatch(/after:absolute .*after:bg-foreground/);
    expect(tabs).toContain("pointer-coarse:before:absolute pointer-coarse:before:inset-y-1/2 pointer-coarse:before:inset-x-0 pointer-coarse:before:-my-[22px]");
  });

  it("grows list rows for real", () => {
    // A row cannot overflow onto its neighbor without expanding the actual
    // row: that is the only place where we change its real height.
    expect(read(TOUCH)).toContain('COARSE_ROW = "pointer-coarse:min-h-11 '); // 11 × 4 = 44 px
    const rows: Record<string, number> = { "dropdown-menu": 4, select: 1, command: 1 };
    for (const [file, count] of Object.entries(rows)) {
      expect(read(UI(file)).split("max-[1199px]:min-h-10 ${COARSE_ROW}").length - 1).toBe(count);
    }
  });

  it("keeps dropdown options compact in desktop layout", () => {
    // The rows keep their touch height until 1200 px; in the desktop layout
    // (a touch-capable wide screen included) their padding stays dense, even
    // over a call site's own padding.
    const menu = read(UI("dropdown-menu"));
    expect(menu).toContain("max-[1199px]:min-h-10");
    expect(menu.split("${COARSE_ROW} app-desktop:py-1.5!").length - 1).toBe(4);
  });

  it("keeps an inset target on its own control", () => {
    // Without a containing block, the 48 px target of a select stretches over
    // the whole sheet that holds it, and every tap there opens that select.
    expect(read(TOUCH)).toMatch(/COARSE_INSET_HIT_AREA =\s*"coarse-inset-target /);
    expect(read(TOKENS)).toMatch(/\.coarse-inset-target \{\s*position: relative;/);
  });
});

describe("touch feedback", () => {
  it("presses the button down, and only under a finger", () => {
    // Under `pointer: coarse` only, so the mouse experience is unchanged, and
    // never when the user requests reduced motion (`motion-safe`).
    expect(read(TOUCH)).toContain(
      'data-[slot=button]:not-data-[variant=link]:pointer-coarse:motion-safe:not-disabled:not-aria-disabled:active:[scale:0.97]',
    );
    // And while a finger holds it, which `:active` alone misses in the iOS
    // WebView (lib/press-state.ts).
    expect(read(TOUCH)).toContain(
      'data-[slot=button]:not-data-[variant=link]:pointer-coarse:motion-safe:not-disabled:not-aria-disabled:data-pressed:[scale:0.97]',
    );
  });

  it("lets the button animate that press", () => {
    // `transition-all` comes from the primitive: without it, the `scale` would jump
    // instead of animating. Nothing in globals.css would provide that transition.
    expect(read(UI("button"))).toContain("transition-all");
  });

  it("turns off the browser's gray tap highlight", () => {
    // The browser highlight appears late and exceeds the border radius — it is
    // unnecessary now that a press has its own feedback.
    expect(read(GLOBALS)).toContain("-webkit-tap-highlight-color: transparent;");
  });

  it("lifts the double-tap delay on what gets tapped", () => {
    // …and ONLY there: the double-tap-to-zoom must remain available on
    // the content (a capture, a table, a block of code).
    expect(read(TOUCH)).toContain('COARSE_TOUCH_ACTION = "pointer-coarse:touch-manipulation"');
    for (const file of ["switch", "checkbox", "tabs", "select", "dropdown-menu", "command", "button"]) {
      expect(read(UI(file))).toMatch(/touch-manipulation|COARSE_(ROW|TOUCH_ACTION|BUTTON_TOUCH_ACTION)/);
    }
    expect(read(GLOBALS)).not.toMatch(/^(html|body)[^{]*\{[^}]*touch-action/m);
  });

  it("does not zoom on a double tap in a field or on the sign-in screens", () => {
    // On iPhone Duo two taps in the sign-in email field zoomed the page by a
    // third: the side insets leave the column narrower than the screen.
    const rule = read(GLOBALS).match(/\n\s*input,\n\s*textarea,\n\s*select,\n[^{]*\.auth-shell \{\s*touch-action: manipulation;/);
    expect(rule?.[0]).toContain('[contenteditable]:not([contenteditable="false"])');
  });

  it("leaves the primitives' touch behavior to the primitives", () => {
    // globals.css must not patch these slots from the outside again: change
    // the component instead.
    const css = read(GLOBALS).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const slot of ["button", "checkbox", "switch", "switch-thumb", "slider-thumb", "tabs-trigger", "select-item", "command-item", "dropdown-menu-item"]) {
      expect(css).not.toContain(`[data-slot="${slot}"]`);
    }
  });
});

describe("other touch pitfalls", () => {
  it("keeps every field at 16 px or more under a finger", () => {
    // Under 16 px, iOS zooms into a field and does not zoom back out when focus
    // ends. The primitives handle this for their fields; the rule covers fields in the
    // handwritten product and any future ones.
    expect(read(UI("input"))).toContain("text-base");
    // Compact in the desktop layout only, never from a width: an unfolded
    // iPhone Duo is 951px wide and still lays the app out for a finger.
    for (const name of ["input", "textarea", "select", "input-group", "combobox", "color-input", "slider"]) {
      expect(read(UI(name)), name).not.toMatch(/(^|[\s"`:])md:/);
    }
    expect(read(UI("input"))).toContain("app-desktop:text-sm");
    const css = read(GLOBALS);
    expect(css).toMatch(/textarea:not\(\.title-field\),\s*select,\s*\[contenteditable\]:not\(\[contenteditable="false"\], \.title-field\) \{\s*font-size: max\(16px, 1rem\);/);
    // iOS zooms into any focused editable element, not only form fields: the
    // home Numo composer and the compact rich editor are `text-sm` hosts
    // (MIN-841).
    expect(read(join(REPO, "components/assistant/chat-input.tsx"))).toContain("contentEditable={!disabled}");
    // Anything that has no text to enter stays out.
    for (const type of ["checkbox", "radio", "range", "submit"]) {
      expect(css).toContain(`[type="${type}"]`);
    }
  });

  it("leaves title fields out of the floor only because they are larger", () => {
    // The floor would shrink a title (a page title read 16 px on a phone):
    // every `title-field` must carry a size of 18 px (`text-lg`) or more.
    const files = execSync("git grep -l 'title-field' -- components", { encoding: "utf8" })
      .split("\n").filter(Boolean);
    for (const file of files) {
      // Any class string that holds `title-field`: a `className="…"`, or a
      // shared constant such as `PAGE_TITLE_FIELD` (components/page-heading.tsx).
      for (const match of read(file).matchAll(/"([^"\n]*\btitle-field\b[^"\n]*)"/g)) {
        // `text-lg` and up, or an arbitrary rem size from 1.125rem (18 px).
        expect(match[1], file).toMatch(/\btext-(lg|xl|[2-9]xl|\[(1\.(1[2-9]|[2-9])\d*|[2-9](\.\d+)?)rem\])(?![\w-])/);
      }
    }
  });

  it("disables app viewport bounce without changing public page scrolling", () => {
    const css = read(GLOBALS);
    // Scope the viewport policy to the app, including its portaled surfaces.
    expect(css).toMatch(
      /html\[data-app-shell\] \{\s*--app-overscroll: none;\s*overscroll-behavior: none;/,
    );
    expect(css).not.toMatch(/^(html|body)\s*\{[^}]*overscroll-behavior/m);
  });

  it("keeps `hover:` to a fine pointer and reveals hover-only controls on touch", async () => {
    // MIN-836. Tailwind's own `hover:` only checks `(hover: hover)`, which some
    // phones report with a coarse pointer: app/globals.css redefines it, and
    // its `touch:` complement shows what only a hover would reveal. Compiled
    // from the real definitions, so a rewrite of either is checked by outcome.
    const css = read(GLOBALS);
    const variant = (name: string) => {
      const start = css.indexOf(`@custom-variant ${name} {`);
      expect(start).toBeGreaterThanOrEqual(0);
      let depth = 0;
      for (let i = css.indexOf("{", start); i < css.length; i++) {
        if (css[i] === "{") depth++;
        if (css[i] === "}" && --depth === 0) return css.slice(start, i + 1);
      }
      throw new Error(`unterminated @custom-variant ${name}`);
    };
    const { compile } = await import("tailwindcss");
    const compiler = await compile(
      `${variant("hover")}\n${variant("touch")}\n@tailwind utilities;`,
      {},
    );
    const out = compiler.build([
      "hover:opacity-100",
      "group-hover/row:opacity-100",
      "touch:opacity-100",
    ]);
    const fine = out.split("@media (hover: hover) and (pointer: fine)");
    expect(fine).toHaveLength(2);
    expect(fine[1].split("@media")[0]).toContain(".hover\\:opacity-100:hover");
    expect(fine[1].split("@media")[0]).toContain(":where(.group\\/row):hover");
    expect(out).toMatch(
      /@media \(hover: none\), \(pointer: coarse\) \{\s*\.touch\\:opacity-100 \{/,
    );
  });

  it("keeps hand-written `:hover` rules to a fine pointer", () => {
    // A `:hover` written by hand in a stylesheet is not a Tailwind variant:
    // it sits inside the same media query, or it stays stuck after a tap.
    // Scrollbar thumbs are exempt: touch browsers draw no scrollbar to hover.
    // The blocks are walked by hand: `postcss` is not a direct dependency, so
    // pnpm does not install it where this test could import it.
    for (const path of [GLOBALS, TOKENS]) {
      const css = read(path).replace(/\/\*[\s\S]*?\*\//g, (comment) => " ".repeat(comment.length));
      const loose: string[] = [];
      const open: { header: string; start: number }[] = [];
      let statement = 0;
      for (let i = 0; i < css.length; i++) {
        if (css[i] === "{") {
          open.push({ header: css.slice(statement, i).trim(), start: i });
          statement = i + 1;
        } else if (css[i] === "}") {
          const block = open.pop();
          statement = i + 1;
          if (!block?.header.includes(":hover")) continue;
          if (/scrollbar/.test(block.header + css.slice(block.start, i))) continue;
          const guarded = open.some(({ header }) =>
            header === "@media (hover: hover) and (pointer: fine)" ||
            // The mobile layout resets a hover rather than painting one.
            header === ':root[data-app-layout="mobile"]',
          );
          if (!guarded) loose.push(block.header);
        } else if (css[i] === ";") {
          statement = i + 1;
        }
      }
      expect(open, path).toEqual([]);
      expect(loose, path).toEqual([]);
    }
  });

  it("never hides a control behind a hover alone", () => {
    // `opacity-0 … group-hover:opacity-100` leaves a control out of reach on a
    // touch screen. Each reveal carries a `touch:` counterpart, or is
    // decoration listed here.
    const decorative = new Set([
      "components/project-icon-picker.tsx", // a veil over a preview the row taps
      "components/floating-outline.tsx", // focus opens the panel on touch
    ]);
    const files = execSync(
      "git ls-files 'app/*.tsx' 'components/*.tsx'",
      { cwd: REPO, encoding: "utf8" },
    ).split("\n").filter((file) => file && !file.endsWith(".test.tsx") && !decorative.has(file)
      // The index still lists a file deleted in the working tree.
      && existsSync(join(REPO, file)));
    const offenders: string[] = [];
    for (const file of files) {
      const lines = read(join(REPO, file)).split("\n");
      lines.forEach((line, index) => {
        if (!/(^|[\s"'`])group-hover(\/[\w-]+)?:opacity-100/.test(line)) return;
        // A class list may span a few lines of a `cn(…)` call.
        const around = lines.slice(Math.max(0, index - 4), index + 5).join("\n");
        if (/(^|[\s"'`:])opacity-0([\s"'`]|$)/m.test(around) && !/touch:/.test(around)) {
          offenders.push(`${file}:${index + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("keeps the status bar on the actual theme, with colors that follow the tokens", () => {
    // The BODY of the pre-paint script lives in lib/theme-script.ts (pure
    // module); the component only injects it.
    const script = read(join(REPO, "lib/theme-script.ts"));
    expect(script).toContain('u("theme-color",');
    // The observer keeps the tag current when we switch themes or palettes.
    expect(script).toContain("MutationObserver");

    // The Minddy defaults are a manual CONVERSION of the design tokens,
    // which `theme-color` cannot read through `var()`. If a token changes,
    // these must be recalculated — this test prevents discovering that on a
    // phone. The other palettes' chrome colors are checked against
    // app/theme-presets.css by lib/theme-presets.test.ts.
    const tokens = read(join(REPO, "app/tokens.css"));
    expect(tokens).toContain("--background: oklch(0.975 0.006 266);"); // light
    expect(tokens).toContain("--background: oklch(0.135 0.003 250);"); // dark
    expect(THEME_PRESETS["minddy-light"].chromeColor).toBe("#f5f7fb");
    expect(THEME_PRESETS["minddy-dark"].chromeColor).toBe("#070809");
  });
});

describe("software keyboard (MIN-870)", () => {
  it("hands every dialog, side panel and confirmation to the shared sheet on a phone", () => {
    // The vaul drawers they fell back to below 480 px had no close button,
    // corners or keyboard tokens of their own; the shared sheet has them all.
    for (const name of ["dialog", "side-panel", "alert-dialog"]) {
      const source = read(UI(name));
      expect(source, name).not.toContain("vaul");
      expect(source, name).toContain("MobileSheetContent");
    }
  });

  it("lifts a workspace field by shrinking the shell, not by scrolling the document", () => {
    const css = read(GLOBALS);
    expect(css).toContain('&[data-mobile-keyboard="shell"] :is(.app-workspace, .app-workspace .app-shell) {');
    expect(read(join(REPO, "components/app-shell-chrome.tsx"))).toContain("useMobileViewport({ pinDocument: true });");
  });

  it("counts the editor's strip once, in the shared keyboard tokens", () => {
    const css = read(GLOBALS);
    expect(css).toContain("--mobile-keyboard-room: calc(var(--mobile-keyboard-inset, 0px) + var(--mobile-keyboard-strip));");
    expect(css).toContain("--mobile-visible-height: calc(var(--mobile-viewport-height, 100dvh) - var(--mobile-keyboard-strip));");
    // Only the strip token reads the editor's reserve, and only above an open
    // keyboard: a sheet that also padded or raised itself for it left the
    // strip's height empty twice.
    const uses = css.split("\n").filter((line) => line.includes("var(--mobile-editor-toolbar"));
    expect(uses.map((line) => line.trim())).toEqual(["--mobile-keyboard-strip: var(--mobile-editor-toolbar, 0px);"]);
    expect(css).toContain(':root[data-app-layout="mobile"]:not([data-mobile-keyboard]) [data-mobile-editor-toolbar] {');
  });

  it("gives the keyboard's room to the field being typed in", () => {
    const css = read(GLOBALS);
    // A docked comment composer steps aside while another field is focused.
    expect(css).toContain("&[data-mobile-keyboard] [data-keyboard-dock]:not(:focus-within) {");
    for (const path of ["components/triage/triage-page.tsx", "components/issue-side-panel.tsx", "components/objective-detail.tsx", "components/feedback/feedback-team-page.tsx"]) {
      expect(read(join(REPO, path))).toContain("data-keyboard-dock");
    }
    // Under iOS's floating form bar, the sheet continues instead of the page.
    expect(css).toContain("&[data-mobile-surface] body::after {");
  });
});
