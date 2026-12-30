// @vitest-environment jsdom
//
// Equations in the read-only renderers (components/markdown-math.tsx): the same
// ones as in the editor, and prices, code and unclosed delimiters left as text.
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import type { JSONContent } from "@tiptap/core";
import { describe, expect, it, vi } from "vitest";
import { MessageResponse } from "@/components/ai-elements/message";
import { Markdown } from "@/components/markdown";
import { TooltipProvider } from "@/components/ui/tooltip";
import { bodyFromMarkdown } from "@/lib/pages-markdown";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
const loads = vi.hoisted(() => ({ count: 0 }));
vi.mock("katex", async (importOriginal) => {
  loads.count += 1;
  return importOriginal();
});

type Equation = `${"inline" | "block"}: ${string}`;

const lines = (latex: string) => latex.split("\n").map((line) => line.trim()).join("\n");

function inEditor(markdown: string): Equation[] {
  const found: Equation[] = [];
  const visit = (node: JSONContent) => {
    if (node.type === "inlineMath") found.push(`inline: ${lines(node.attrs?.latex)}`);
    if (node.type === "blockMath") found.push(`block: ${lines(node.attrs?.latex)}`);
    node.content?.forEach(visit);
  };
  visit(bodyFromMarkdown(markdown));
  return found;
}

function rendered(node: ReactNode): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(node);
  return host;
}

const equations = (host: HTMLElement): Equation[] =>
  [...host.querySelectorAll<HTMLElement>(".page-math")].map((element) =>
    `${element.dataset.type === "block-math" ? "block" : "inline"}: ${lines(element.dataset.latex ?? "")}` as Equation);

const inTooltips = (node: ReactNode) => rendered(createElement(TooltipProvider, null, node));
const comment = (markdown: string) => inTooltips(createElement(Markdown, null, markdown));
const answer = (markdown: string) => inTooltips(createElement(MessageResponse, null, markdown));

const EQUATIONS: [name: string, markdown: string, expected: Equation[]][] = [
  ["dollars", "Mass: $E = mc^2$, always.", ["inline: E = mc^2"]],
  ["two dollars in a line", "Then $$y = 2x$$ follows.", ["inline: y = 2x"]],
  ["parentheses", "So \\(x^2\\) and \\( \\frac{a}{(b)} \\).", ["inline: x^2", "inline: \\frac{a}{(b)}"]],
  ["characters Markdown would read", "$a_1 * b_1 * c$ and $x<y>z$ and \\(\\{a\\}\\)", ["inline: a_1 * b_1 * c", "inline: x<y>z", "inline: \\{a\\}"]],
  ["escapes inside", "$\\$5$ then \\(a \\\\) b\\)", ["inline: \\$5", "inline: a \\\\) b"]],
  ["an equation over two lines", "so $a +\nb$ holds", ["inline: a +\nb"]],
  ["a line that opens with a backslash", "\\\\ then $$x$$", ["inline: x"]],
  ["bold around it", "**so $x$**", ["inline: x"]],
  ["a fence", "$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$", ["block: \\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}"]],
  ["a one-line fence", "$$ x^2 $$", ["block: x^2"]],
  ["a fence that closes on a line of text", "$$x\n+ y$$", ["block: x\n+ y"]],
  ["lines that look like Markdown", "$$\na\n- b\n> c\n# d\n\n1. e\n$$\n\n- f", ["block: a\n- b\n> c\n# d\n\n1. e"]],
  ["brackets under a paragraph", "The sum:\n\\[\nx^2\n+ 1\n\\]\nholds.", ["block: x^2\n+ 1"]],
  ["a fence under a paragraph", "The sum:\n$$\nx\n$$\nholds.", ["block: x"]],
  ["a list item", "- A step\n\n  $$\n  x + 1\n  $$\n- $$\n  y\n  $$\n1. \\[\n   z\n   \\]", ["block: x + 1", "block: y", "block: z"]],
  ["a quote", "> $$\n> x\n> - y\n> $$\n>\n> > \\[\n> > z\n> > \\]", ["block: x\n- y", "block: z"]],
  ["Windows line endings", "$$\r\nx\r\n$$\r\n\r\n\\[\r\ny\r\n\\]", ["block: x", "block: y"]],
];

const TEXT: [name: string, markdown: string][] = [
  ["prices", "It costs $5 and $10 (or $20). Between $5 and $ 10."],
  ["a budget", "From $1,000 to $2,000."],
  ["an escaped dollar", "Write \\$x$ for math."],
  ["code", "`$x$` and `\\(x\\)`\n\n```sh\necho $$\n$$\n\\[\nx\n\\]\n```"],
  ["indented code", "    $$\n    x\n    $$"],
  ["a plain [x]", "Press \\[x\\]\n\n\\[x\\]\n\n\\[\n\ntext\n\n\\]"],
  ["parentheses", "f(x), \\\\(y\\\\) and \\(z"],
  ["an empty fence", "$$\n$$"],
  ["empty delimiters", "\\(\\) and $$$$"],
  ["a fence its list item does not close", "- $$\n  x\n\ny $$"],
  ["a fence its quote does not close", "> $$\n> x\n\n$$"],
];

describe("equations of a published text", () => {
  // First: once an equation loaded KaTeX, it stays.
  it("load KaTeX with the first one, and show their LaTeX meanwhile", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const show = (markdown: string) => act(async () => root.render(createElement(Markdown, null, markdown)));
    await show("It costs $5 and $10.");
    expect(loads.count).toBe(0);
    expect(comment("$$\nx^2\n$$").querySelector(".page-math-scroll")?.textContent).toBe("x^2");

    await show("So $x^2$ and $\\frac{$\n\n$$\ny\n$$");
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(host.querySelector(".page-math-inline .katex")).not.toBeNull();
    });
    expect(loads.count).toBe(1);
    expect(host.querySelector(".page-math-block .page-math-scroll .katex-display")).not.toBeNull();
    expect(host.querySelector(".page-math-inline .katex-error")).not.toBeNull();
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });

  it.each(EQUATIONS)("are those of the editor: %s", (_, markdown, expected) => {
    expect(inEditor(markdown)).toEqual(expected);
    expect(equations(comment(markdown))).toEqual(expected);
    expect(equations(answer(markdown))).toEqual(expected);
  });

  it.each(TEXT)("are not read in %s", (_, markdown) => {
    expect(inEditor(markdown)).toEqual([]);
    expect(equations(comment(markdown))).toEqual([]);
    expect(equations(answer(markdown))).toEqual([]);
  });

  it("are not read in a fence nothing closes, except while an answer is written", () => {
    const markdown = "$$\nx\n\n- a\n- b";
    expect(inEditor(markdown)).toEqual([]);
    expect(equations(comment(markdown))).toEqual([]);
    expect(comment(markdown).querySelectorAll("li")).toHaveLength(2);
    // Streamdown closes what the answer has not closed yet, as it does for bold.
    expect(equations(answer("So:\n\n$$\nx"))).toEqual(["block: x"]);
  });

  it("stay whole at the end of an answer", () => {
    for (const latex of ["x_1", "\\sum_{i=1}^n x_i", "a * b", "a_1 * b_{2}"]) {
      expect(equations(answer(`So \\(${latex}\\)`)), latex).toEqual([`inline: ${latex}`]);
      expect(answer(`So \\(${latex}\\)`).textContent, latex).toBe(`So ${latex}`);
      expect(answer(`So $${latex}$`).textContent, latex).toBe(`So ${latex}`);
      expect(answer(`\\[\n${latex}\n\\]`).textContent, latex).toBe(latex);
    }
  });

  it("leave the text around them as it was", () => {
    const host = comment("Before\n$$\nx\n$$\nafter *it*\n\n- $5\n- $y$");
    expect([...host.querySelector(".page-math")!.parentElement!.children].map((child) => child.tagName)).toEqual(["P", "DIV", "P", "UL"]);
    expect(host.querySelector("em")?.textContent).toBe("it");
  });

  it("keep the pipes a table cell escapes", () => {
    const markdown = "| a | b |\n| --- | --- |\n| $\\|x\\|$ | \\(y\\) |";
    expect(inEditor(markdown)).toEqual(["inline: |x|", "inline: y"]);
    expect(equations(comment(markdown))).toEqual(["inline: |x|", "inline: y"]);
  });

  it("are not searched for mentions, and carry no HTML of their own", () => {
    const host = rendered(createElement(Markdown, {
      members: [{ user_id: "u1", display_name: "Ada" } as never],
      allowRawHtml: true,
      children: "@Ada $@Ada$ $<img src=x>$",
    }));
    expect(equations(host)).toEqual(["inline: @Ada", "inline: <img src=x>"]);
    expect(host.querySelector("img[src='x']")).toBeNull();
  });
});
