import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * `:has()` rules that slow the whole app down (MIN-1383).
 *
 * In `A:has(B) C`, the browser marks each element it tries as `A`. A node then
 * added anywhere under a marked element restyles everything below that element
 * which any `:has()` rule of the page could reach: about a thousand elements
 * for each piece of text an agent writes. An `A` that names one component is
 * fine. The document, the shell, or no name at all marks every ancestor.
 *
 * Say it the other way around instead: a `~` or `+` selector, or an attribute
 * the component that knows sets.
 */

const SHEETS = readdirSync(join(process.cwd(), "app")).filter((name) => name.endsWith(".css"));

const source = (name: string) => readFileSync(join(process.cwd(), "app", name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The selectors of a sheet, one per item of each list. */
function selectors(css: string): string[] {
  return [...css.matchAll(/([^{};]+)\{/g)].flatMap(([, prelude]) => splitTopLevel(prelude.trim(), ",")).filter((item) => !item.startsWith("@"));
}

/** `text` cut at each `separator` outside of parentheses and brackets. */
function splitTopLevel(text: string, separator: "," | " "): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = "";
  for (const char of text.replace(/\s+/g, " ")) {
    if (char === "(" || char === "[") depth += 1;
    if (char === ")" || char === "]") depth -= 1;
    if (char === separator && depth === 0) {
      parts.push(part.trim());
      part = "";
    } else part += char;
  }
  return [...parts, part.trim()].filter(Boolean);
}

/** Matches the document or the shell whatever else the compound says. */
const WIDE = /^(?::root|html|body|main|\*|\.app-shell|\.app-workspace)(?![\w-])/;

/** The compounds of a selector whose `:has()` marks every ancestor of what is under them. */
function wideHas(selector: string): string[] {
  return splitTopLevel(selector, " ").slice(0, -1)
    .filter((compound) => compound.includes(":has(") && (compound.startsWith(":has(") || WIDE.test(compound)));
}

describe(":has() rules", () => {
  it.each(SHEETS)("%s keeps them on the component they are about", (name) => {
    expect(selectors(source(name)).filter((selector) => wideHas(selector).length > 0)).toEqual([]);
  });

  it("knows a wide rule from a narrow one", () => {
    expect(wideHas(":root:has([data-open]:hover) .badge")).toHaveLength(1);
    expect(wideHas(".app-shell main :has(> [data-dock]) .column::after")).toHaveLength(1);
    expect(wideHas("[role=\"menu\"]:has([data-highlighted]) .row")).toHaveLength(0);
    expect(wideHas("div:has(> table)")).toHaveLength(0);
  });
});
