import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { CodeSimpleIcon } from "@hugeicons/core-free-icons";

/**
 * Hover button glued to every heading in the WYSIWYG note: “send the section
 * to an agent” — the section = the heading + its content until the next
 * heading. Implemented as ProseMirror widget decorations (not NodeViews) so
 * they never touch the heading's editable content or the cursor. `onCopy`
 * gets the heading's 0-based index among all headings, which the caller maps
 * to the section markdown, and the button's rect, under which the caller
 * opens the agent menu.
 *
 * While the button is hovered/focused it also shows two pieces of shared "hover
 * chrome", both parented to the `.scratchpad-editor` container:
 * - a tinted box behind the exact section targeted (heading → the last block
 * before the next heading of the SAME or a shallower level, sub-sections
 * included), so the target is unmistakable;
 * - a styled tooltip on the button (matching the app's tooltips) instead of a
 * raw browser `title`.
 */
export interface SectionCopyOptions {
  onCopy: (headingIndex: number, anchor: DOMRect) => void;
  /** Read at each redraw, so the label follows the prompt's destination. */
  label: string | (() => string);
  /**
   * Draws the button's icon into it and returns its cleanup, or returns null
   * to keep the code glyph. The notebook draws the logo of the agent a
   * prompt is sent to (MIN-951).
   */
  renderIcon?: (host: HTMLElement) => (() => void) | null;
  /** Names what `renderIcon` draws: a new key redraws the buttons. */
  iconKey?: () => string;
}

/** Transaction meta that redraws the buttons, their label or icon having changed. */
export const SECTION_COPY_REFRESH = "sectionCopyRefresh";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * The fallback glyph, the code icon of the Agent menus, built as DOM nodes
 * from its Hugeicons data rather than parsed from markup.
 */
function codeGlyph(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  for (const [name, value] of Object.entries({ width: "14", height: "14", viewBox: "0 0 24 24", fill: "none" })) {
    svg.setAttribute(name, value);
  }
  for (const [tag, attributes] of CodeSimpleIcon) {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (name === "key") continue;
      element.setAttribute(name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`), String(value));
    }
    svg.append(element);
  }
  return svg;
}

/** Rank of a title (1–3 in the editor), 0 for any other block. */
const headingRank = (el: Element): number =>
  /^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0;

export const SectionCopy = Extension.create<SectionCopyOptions>({
  name: "sectionCopy",

  addOptions() {
    return { onCopy: () => {}, label: "Send the section to an agent", renderIcon: undefined, iconKey: undefined };
  },

  addProseMirrorPlugins() {
    const options = this.options;
    const editor = this.editor;

    // Shared hover chrome (one tinted box + one tooltip, reused across headings),
    // created lazily and parented to the positioned `.scratchpad-editor` so both
    // can be placed with container-relative coordinates.
    let chrome: {
      container: HTMLElement;
      box: HTMLElement;
      tip: HTMLElement;
    } | null = null;

    const ensureChrome = () => {
      if (chrome) return chrome;
      const container = editor.view.dom.closest(
        ".scratchpad-editor"
      ) as HTMLElement | null;
      if (!container) return null;
      const box = document.createElement("div");
      box.className = "scratchpad-section-box";
      box.setAttribute("aria-hidden", "true");
      const tip = document.createElement("div");
      tip.className = "scratchpad-section-tip";
      tip.setAttribute("role", "tooltip");
      container.append(box, tip);
      chrome = { container, box, tip };
      return chrome;
    };

    const showFor = (btn: HTMLElement, label: string) => {
      const c = ensureChrome();
      if (!c) return;
      const heading = btn.closest("h1, h2, h3") as HTMLElement | null;
      if (!heading) return;
      const cRect = c.container.getBoundingClientRect();

      // Tinted box spans the heading down to the last block before the next
      // heading of the same or a shallower level (or the document end): the
      // subsections are part of the section, and the gesture takes them away (cf.
      // scratchpadSectionSubtree) — the box should say the same thing.
      const rank = headingRank(heading);
      let last: HTMLElement = heading;
      for (
        let el = heading.nextElementSibling;
        el;
        el = el.nextElementSibling
      ) {
        const r = headingRank(el);
        if (r > 0 && r <= rank) break;
        last = el as HTMLElement;
      }
      const hRect = heading.getBoundingClientRect();
      const lRect = last.getBoundingClientRect();
      c.box.style.top = `${hRect.top - cRect.top}px`;
      c.box.style.height = `${lRect.bottom - hRect.top}px`;
      c.box.classList.add("is-visible");

      // Tooltip centered above the button.
      const bRect = btn.getBoundingClientRect();
      c.tip.textContent = label;
      c.tip.style.left = `${bRect.left - cRect.left + bRect.width / 2}px`;
      c.tip.style.top = `${bRect.top - cRect.top}px`;
      c.tip.classList.add("is-visible");
    };

    const hide = () => {
      if (!chrome) return;
      chrome.box.classList.remove("is-visible");
      chrome.tip.classList.remove("is-visible");
    };

    // The cleanup of each button's drawn icon, run when ProseMirror drops it.
    const iconCleanups = new WeakMap<Node, () => void>();

    return [
      new Plugin({
        key: new PluginKey("sectionCopy"),
        view() {
          return {
            destroy() {
              if (!chrome) return;
              chrome.box.remove();
              chrome.tip.remove();
              chrome = null;
            },
          };
        },
        props: {
          decorations: (state) => {
            // One action button (shared wiring: section chrome + tooltip + click).
            const makeButton = (
              className: string,
              icon: () => SVGSVGElement,
              label: string,
              onClick: (anchor: DOMRect) => void
            ): HTMLElement => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = className;
              btn.contentEditable = "false";
              btn.setAttribute("aria-label", label);
              btn.setAttribute("aria-haspopup", "menu");
              const cleanup = options.renderIcon?.(btn) ?? null;
              if (cleanup) iconCleanups.set(btn, cleanup);
              else btn.replaceChildren(icon());
              // Keep focus/selection in the editor; just act.
              btn.addEventListener("mousedown", (e) => {
                e.preventDefault();
                e.stopPropagation();
              });
              btn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                onClick(btn.getBoundingClientRect());
              });
              // Reveal the section target + tooltip while the button is the
              // pointer/keyboard focus.
              btn.addEventListener("mouseenter", () => showFor(btn, label));
              btn.addEventListener("mouseleave", hide);
              btn.addEventListener("focus", () => showFor(btn, label));
              btn.addEventListener("blur", hide);
              return btn;
            };

            const decorations: Decoration[] = [];
            const label = typeof options.label === "function" ? options.label() : options.label;
            const iconKey = options.iconKey?.() ?? "code";
            let headingIndex = -1;
            // FIRST LEVEL titles only: a section of the notebook is
            // a title of the note, not a `#` lost in a quote or a
            // list. This is also what keeps this index equal to that which counts
            // markdown (lib/scratchpad.ts) — a nested title is written there
            // “> #…” and does not count there, so the gesture would apply elsewhere.
            state.doc.forEach((node, pos) => {
              if (node.type.name !== "heading") return;
              headingIndex += 1;
              const index = headingIndex;
              decorations.push(
                Decoration.widget(
                  pos + 1,
                  () =>
                    makeButton("scratchpad-section-copy", codeGlyph, label, (anchor) =>
                      options.onCopy(index, anchor)
                    ),
                  {
                    side: -1,
                    ignoreSelection: true,
                    // A new label or icon makes a new widget, drawn afresh.
                    key: `section-copy-${index}-${iconKey}-${label}`,
                    destroy: (node) => iconCleanups.get(node)?.(),
                  }
                )
              );
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
