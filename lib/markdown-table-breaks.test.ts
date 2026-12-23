// @vitest-environment jsdom
//
// The read-only renderer shows what the editor's tables write (MIN-1260): a
// line break in a cell is `<br>`, while any other raw HTML stays out.
import type { JSONContent } from "@tiptap/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Markdown } from "@/components/markdown";
import { bodyFromMarkdown, bodyToMarkdown } from "@/lib/pages-markdown";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const render = (markdown: string) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(createElement(Markdown, null, markdown));
  return host;
};

describe("a table in read-only Markdown", () => {
  it("breaks a cell's line on <br>, in any spelling", () => {
    const cell = render("| A |\n| --- |\n| one<br>two<br/>three<BR />four |").querySelector("td");
    expect(cell?.querySelectorAll("br")).toHaveLength(3);
    expect(cell?.textContent?.replace(/\s/g, "")).toBe("onetwothreefour");
  });

  it("gives its columns the widths written above it, and shows no comment", () => {
    const sized = render("Text\n<!-- column widths: 120, 240 -->\n| A | B |\n| --- | --- |\n| 1 | 2 |");
    expect([...sized.querySelectorAll("col")].map((col) => col.style.width)).toEqual(["120px", "240px"]);
    expect(sized.querySelector("table")!.classList.contains("is-sized")).toBe(true);
    expect(sized.textContent).not.toContain("widths");
    const partly = render("<!-- column widths: 120, auto -->\n| A | B |\n| --- | --- |");
    expect(partly.querySelector("table")!.classList.contains("is-sized")).toBe(false);
    expect(render("| A |\n| --- |").querySelector("colgroup")).toBeNull();
  });

  it("keeps other tags out, and <br> in code as text", () => {
    const host = render("| A |\n| --- |\n| <img src=x onerror=alert(1)><br onclick=alert(1)>`<br>` |");
    expect(host.querySelector("td img, td br, [onclick], [onerror]")).toBeNull();
    expect(host.querySelector("td code")?.textContent).toBe("<br>");
  });

  it.each([
    ["text", { type: "text", text: "a\\|b" }, "a\\|b"],
    ["text with two backslashes", { type: "text", text: "a\\\\|b" }, "a\\\\|b"],
    ["code", { type: "text", text: "a|b", marks: [{ type: "code" }] }, "a|b"],
    ["code with a backslash", { type: "text", text: "a\\|b", marks: [{ type: "code" }] }, "a\\|b"],
    ["code with two backslashes", { type: "text", text: "a\\\\|b", marks: [{ type: "code" }] }, "a\\\\|b"],
    ["a link", { type: "text", text: "l", marks: [{ type: "link", attrs: { href: "https://example.com/a\\|b" } }] }, "l"],
  ])("keeps a pipe in its cell after a backslash: %s", (_, inline, text) => {
    const paragraph = (content: JSONContent) => [{ type: "paragraph", content: [content] }];
    const markdown = bodyToMarkdown({ type: "doc", content: [{ type: "table", content: [
      { type: "tableRow", content: [
        { type: "tableHeader", content: paragraph({ type: "text", text: "A" }) },
        { type: "tableHeader", content: paragraph({ type: "text", text: "B" }) },
      ] },
      { type: "tableRow", content: [
        { type: "tableCell", content: paragraph(inline) },
        { type: "tableCell", content: paragraph({ type: "text", text: "next" }) },
      ] },
    ] }] });
    const shown = [...render(markdown).querySelectorAll("td")].map((cell) => cell.textContent);
    expect(shown).toEqual([text, "next"]);
    // The editor reads the same cells, and nothing grows at each save.
    const reopened = bodyFromMarkdown(markdown);
    expect(reopened.content?.[0].content?.[1].content?.[0].content?.[0].content?.[0].text).toBe(text);
    const saved = bodyToMarkdown(reopened);
    expect(bodyToMarkdown(bodyFromMarkdown(saved))).toBe(saved);
  });

  it("writes the double bar of an equation without a pipe", () => {
    const written = bodyToMarkdown({ type: "doc", content: [{ type: "table", content: [
      { type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [
        { type: "inlineMath", attrs: { latex: "\\|\\|x\\| + |y|" } },
      ] }] }] },
    ] }] });
    expect(written).toContain("$\\Vert \\Vert x\\Vert  + \\|y\\|$");
    expect(render(written).querySelectorAll("th")).toHaveLength(1);
    expect(bodyToMarkdown(bodyFromMarkdown(written))).toBe(written);
  });
});
