// @vitest-environment jsdom
//
// Bold, italic and strikethrough stuck to a letter (MIN-1426): CommonMark does
// not read their delimiters there, and the serializer used to move them into
// whatever came next (a tag, an equation, a mention).
import type { JSONContent } from "@tiptap/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Markdown } from "@/components/markdown";
import {
  bodyFromMarkdown,
  bodyToMarkdown,
  documentForEditor,
  type DocumentProfile,
} from "@/lib/pages-markdown";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const PROFILES: DocumentProfile[] = ["page", "document", "notebook"];

const text = (value: string, ...marks: string[]): JSONContent =>
  ({ type: "text", text: value, marks: marks.map((type) => ({ type })) });
const math = (latex: string, ...marks: string[]): JSONContent =>
  ({ type: "inlineMath", attrs: { latex }, marks: marks.map((type) => ({ type })) });
const doc = (...content: JSONContent[]): JSONContent =>
  ({ type: "doc", content: [{ type: "paragraph", content }] });

/** Each piece of the first paragraph with its marks, whatever their order. */
const pieces = (json: JSONContent) => (json.content?.[0].content ?? []).map((node) =>
  [node.text ?? node.attrs?.latex, (node.marks ?? []).map((mark) => mark.type).sort()]);

describe.each(PROFILES)("a mark stuck to a letter, in the %s editor", (profile) => {
  it.each<[string, JSONContent[], string]>([
    ["bold and underline", [text("a"), text("b", "bold", "underline"), text("c")], "a<strong><u>b</u></strong>c"],
    ["italic and underline", [text("a"), text("b", "italic", "underline"), text("c")], "a<em><u>b</u></em>c"],
    ["strikethrough and underline", [text("a"), text("b", "strike", "underline"), text("c")], "a<s><u>b</u></s>c"],
    ["bold and strikethrough", [text("a"), text("b", "bold", "strike"), text("c")], "a<strong>~~b~~</strong>c"],
    ["three marks", [text("a"), text("b", "bold", "italic", "underline"), text("c")], "a<strong>*<u>b</u>*</strong>c"],
    ["underline at the end of bold", [text("a", "bold"), text("b", "bold", "underline"), text("c")], "<strong>a<u>b</u></strong>c"],
    ["underline at the start of bold", [text("a"), text("b", "bold", "underline"), text("c", "bold")], "a<strong><u>b</u>c</strong>"],
    ["a bold equation", [text("a"), math("x", "bold"), text("c")], "a<strong>$x$</strong>c"],
    ["bold punctuation", [text("a"), text("(b)", "bold"), text("c")], "a<strong>(b)</strong>c"],
    ["a bold escaped tag", [text("a"), text("<b", "bold"), text("c")], "a<strong>&lt;b</strong>c"],
  ])("writes and reads back %s", (_, content, markdown) => {
    expect(bodyToMarkdown(doc(...content), profile)).toBe(markdown);
    const read = bodyFromMarkdown(markdown, profile);
    expect(pieces(read)).toEqual(pieces(doc(...content)));
    expect(bodyToMarkdown(read, profile)).toBe(markdown);
  });

  it("keeps a bold mention stuck to a letter", () => {
    const markdown = "a<strong>[@Bob](mention:member/11111111-1111-4111-8111-111111111111)</strong>c";
    const read = bodyFromMarkdown(markdown, profile);
    expect(read.content?.[0].content?.map((node) => node.type)).toEqual(["text", "mention", "text"]);
    expect(bodyToMarkdown(read, profile)).toBe(markdown);
  });

  it("keeps delimiters wherever they are read", () => {
    for (const markdown of [
      "a**b**c *d*e f~~g~~",
      "a **<u>b</u>** c",
      "**a<u>b</u>c** (**<u>d</u>**)",
      "a***b***c",
      "# **<u>a</u>**",
      "- **(a)** b\n- *~~c~~*",
      "> **a**\n>\n> **b**",
      "| **a** | b |\n| --- | --- |\n| *<u>c</u>* | ~~d~~ |",
    ]) expect(bodyToMarkdown(bodyFromMarkdown(markdown, profile), profile)).toBe(markdown);
  });

  it("writes the tags in headings, quotes and tables", () => {
    for (const markdown of [
      "# a<strong><u>b</u></strong>c",
      "> a\n>\n> <strong><u>b</u></strong>c",
      "| a<em>$x$</em>b | c |\n| --- | --- |\n| d | e<s><u>f</u></s> |",
    ]) {
      const normal = bodyToMarkdown(bodyFromMarkdown(markdown, profile), profile);
      expect(bodyToMarkdown(bodyFromMarkdown(normal, profile), profile)).toBe(normal);
      expect(normal).not.toMatch(/<\*|\*u>|~u>/);
      expect(normal).toMatch(/<(strong|em)>/);
    }
  });

  it("leaves the spaces at the edge of a mark outside it", () => {
    expect(bodyToMarkdown(doc(text("a"), text(" b ", "bold", "underline"), text("c")), profile))
      .toBe("a **<u>b</u>** c");
  });

  it("writes nothing for a mark around an empty equation", () => {
    expect(bodyToMarkdown(doc(text("a "), math("", "bold", "italic"), text("b")), profile)).toBe("a b");
  });
});

describe("a document saved while its Markdown was damaged", () => {
  const stored = doc(text("a"), text("b", "bold", "underline"), text("c"));

  it("opens as it was, not as its Markdown says", () => {
    expect(documentForEditor("a<**u>b</u**>c", stored)).toBe(stored);
  });

  it("still gives way to a Markdown somebody rewrote", () => {
    const opened = documentForEditor("a<**u>b</u**>c and more", stored) as JSONContent;
    expect(opened).not.toBe(stored);
    expect(JSON.stringify(opened)).toContain("and more");
  });
});

describe("the read-only renderer", () => {
  it("shows the tags as the marks they stand for", () => {
    const html = renderToStaticMarkup(createElement(Markdown, null,
      "a<strong><u>b</u></strong>c d<em>$x$</em>e f<s>**g**</s>h"));
    expect(html).toMatch(/a<strong[^>]*><u>b<\/u><\/strong>c/);
    expect(html).toMatch(/d<em>.+<\/em>e/s);
    expect(html).toMatch(/f<s><strong[^>]*>g<\/strong><\/s>h/);
  });
});
