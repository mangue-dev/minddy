import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Some `:has()` selectors make the browser restyle most of the page each time
 * anything on it changes, wherever they are meant to apply. Two rules of the
 * text editor cost a board drag three frames out of four this way (MIN-1314).
 */

/** The argument of every `:has()` of a selector, nested parentheses included. */
function hasArguments(selector: string): string[] {
  const found: string[] = [];
  for (let at = selector.indexOf(":has("); at >= 0; at = selector.indexOf(":has(", at + 1)) {
    const from = at + ":has(".length;
    let depth = 1;
    let end = from;
    while (end < selector.length && depth > 0) {
      if (selector[end] === "(") depth += 1;
      if (selector[end] === ")") depth -= 1;
      end += 1;
    }
    found.push(selector.slice(from, end - 1));
  }
  return found;
}

/** The selectors of a stylesheet that hold a `:has()`, nested rules included. */
function hasSelectors(css: string): string[] {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{/g)]
    .map((match) => match[1].trim())
    .filter((selector) => selector.includes(":has(") && !selector.startsWith("@"));
}

const watchesInlineStyle = (selector: string) =>
  hasArguments(selector).some((argument) => argument.includes("[style"));
const watchesAnyNode = (selector: string) =>
  hasArguments(selector).some((argument) => /:not\(\s*\[/.test(argument));
/** A Tailwind variant whose `:not(…:has())` is tested on every element. */
const testsEveryElement = (source: string) =>
  /\[&[^\s"'`]*[>_]:not\([^\s"'`]*:has\(/.test(source);

function sources(directory: string): string[] {
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => join(directory, file));
}

describe("the cost of :has() selectors", () => {
  const selectors = ["app/globals.css", "app/tokens.css"].flatMap((file) => hasSelectors(readFileSync(file, "utf8")));

  it("never looks for an inline style, which a drag changes each frame", () => {
    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter(watchesInlineStyle)).toEqual([]);
  });

  it("names what it looks for, rather than what it excludes", () => {
    expect(selectors.filter(watchesAnyNode)).toEqual([]);
  });

  it("is not evaluated on every element by a component's class", () => {
    const files = [...sources("components"), ...sources("app"), ...sources("lib")];
    expect(files.filter((file) => testsEveryElement(readFileSync(file, "utf8")))).toEqual([]);
  });

  it("recognizes the selectors that slowed the board down", () => {
    expect(hasSelectors("/* a:has(b) {} */ @media print { .x { color: red; &:has(> [data-y]) { top: 0 } } }"))
      .toEqual(["&:has(> [data-y])"]);
    expect(watchesInlineStyle('.selected:has([style*="--tone"])')).toBe(true);
    expect(watchesAnyNode("table:not(:has(> tr > :not([colwidth])))")).toBe(true);
    expect(watchesAnyNode("table:not(:has(> tr > [data-auto-width]))")).toBe(false);
    // Assembled, so that Tailwind does not generate the class from this file.
    expect(testsEveryElement(`"[&>*>${":not"}([data-type=a],:has([data-type=a]))]:underline"`)).toBe(true);
  });
});
