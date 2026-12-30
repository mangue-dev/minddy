// @vitest-environment jsdom
//
// Five syntaxes agents and other apps write all the time, and that minddy's
// blocks do not have as such (MIN-1421): each is read as the closest thing
// minddy has, in every editor, and nothing that only looks like them changes.
import { Editor, type JSONContent } from "@tiptap/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Markdown } from "@/components/markdown";
import { pageExtensions } from "@/components/pages/page-extensions";
import { pasteScratchpadMarkdown } from "@/components/scratchpad/paste-markdown";
import { ScratchpadParagraph } from "@/components/scratchpad/scratchpad-paragraph";
import { bodyFromMarkdown, bodyToMarkdown, type DocumentProfile } from "@/lib/pages-markdown";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const PROFILES: DocumentProfile[] = ["page", "document", "notebook"];

const LINES = (...lines: string[]) => lines.join("\n");

function types(markdown: string, profile?: DocumentProfile): string[] {
  return (bodyFromMarkdown(markdown, profile).content ?? []).map((node) => node.type ?? "");
}

function textOf(node: JSONContent): string {
  return node.text ?? (node.content ?? []).map(textOf).join("");
}

describe.each(PROFILES)("a common syntax read by the %s editor", (profile) => {
  /** What `markdown` becomes, checked to be stable once written. */
  const written = (markdown: string) => {
    const once = bodyToMarkdown(bodyFromMarkdown(markdown, profile), profile);
    expect(bodyToMarkdown(bodyFromMarkdown(once, profile), profile)).toBe(once);
    return once;
  };

  it("reads headings 4 to 6 as the smallest heading", () => {
    expect(written("### a\n\n#### b\n\n##### c\n\n###### d **e**")).toBe("### a\n\n### b\n\n### c\n\n### d **e**");
    expect(written("####### seven")).toBe("####### seven");
  });

  it("reads a numbered task list as a task list", () => {
    expect(types("1. [ ] a\n2. [x] b", profile)).toEqual(["taskList"]);
    expect(written("1. [ ] a\n2. [x] b\n3. [~] c\n4. [-] d")).toBe("- [ ] a\n- [x] b\n- [~] c\n- [-] d");
    expect(written("1. [ ] alone")).toBe("- [ ] alone");
    expect(written("3) [ ] a\n\n4) [ ] b")).toBe("- [ ] a\n- [ ] b");
  });

  it("keeps the kind and the number of plain items among numbered tasks", () => {
    expect(written("1. a\n2. [ ] b\n3. [x] c\n4. d\n5. e")).toBe("1. a\n\n- [ ] b\n- [x] c\n\n4. d\n5. e");
    expect(written("5. [ ] a\n6. b")).toBe("- [ ] a\n\n6. b");
  });

  it("reads numbered tasks nested in a list, and a list nested in them", () => {
    expect(written("- a\n  1. [ ] b\n  2. [x] c")).toBe("- a\n  - [ ] b\n  - [x] c");
    expect(written("1. [ ] a\n   1. b\n   2. c\n2. [ ] d")).toBe("- [ ] a\n  1. b\n  2. c\n- [ ] d");
  });

  it("keeps superscript and subscript", () => {
    const markdown = "x<sup>2</sup> and H<sub>2</sub>O, a<sup>**b**</sup>";
    expect(written(markdown)).toBe(markdown);
    const marks = bodyFromMarkdown(markdown, profile).content?.[0].content
      ?.flatMap((node) => (node.marks ?? []).map((mark) => `${mark.type}:${node.text}`));
    expect(marks).toEqual(expect.arrayContaining(["superscript:2", "subscript:2", "superscript:b", "bold:b"]));
  });

  it("keeps superscript next to bold, italic, strikethrough and links", () => {
    const markdown = "a<sup>**b**</sup>c **d**<sup>**1**</sup>e *f*<sub>2</sub>g ~~h~~<sup>3</sup> [i<sup>4</sup>](https://example.com)";
    expect(written(markdown)).toBe(markdown);
    expect(written("a **b<sup>c</sup>** d")).toBe("a **b**<sup>**c**</sup> d");
  });

  it("reads \\(…\\) as an inline equation", () => {
    expect(written("So \\(x^2\\) and \\( \\frac{a}{(b)} \\).")).toBe("So $x^2$ and $\\frac{a}{(b)}$.");
  });

  it("writes \\(…\\) where dollars would not read back", () => {
    for (const markdown of ["\\(n\\)5 times", "\\(\\text{if $x$}\\) holds"]) {
      expect(written(markdown)).toBe(markdown);
    }
  });

  it("reads \\[ and \\] alone on their lines as a block equation", () => {
    expect(written("The sum:\n\\[\nx^2\n+ 1\n\\]\nholds.")).toBe("The sum:\n\n$$\nx^2\n+ 1\n$$\n\nholds.");
    expect(written("- a\n\n  \\[\n  x\n  \\]")).toBe("- a\n\n  $$\n  x\n  $$");
  });

  it("reads a YAML header as a yaml code block", () => {
    const yaml = LINES("title: x", "tags: [a, b]", "aliases:", "  - y", "- z", "", "# note", "\"créé le\": 2026-12-30");
    expect(written(`---\n${yaml}\n---\n\n# Title`)).toBe(`\`\`\`yaml\n${yaml}\n\`\`\`\n\n# Title`);
    expect(types("---\r\ntitle: x\r\n---\r\ntext", profile)).toEqual(["codeBlock", "paragraph"]);
  });
});

describe.each(PROFILES)("what only looks like one, in the %s editor", (profile) => {
  it.each([
    ["a plain [x]", "Press \\[x\\] to close"],
    ["a line that says [x]", "\\[x\\]"],
    ["brackets in paragraphs of their own", "\\[\n\ntext\n\n\\]"],
    ["prices", "It costs $5 and $10 (or $20)."],
    ["parentheses", "f(x) and (y)"],
    ["a typed backslash", "\\\\(x\\\\) and \\\\\\[y\\\\\\]"],
    ["an ordinary numbered list", "3. a\n4. b"],
    ["a marker that is not first", "1. a \\[ \\] b"],
    ["a typed tag", "x&lt;sup>2&lt;/sup>"],
    ["a divider that opens the text", "---\n\ntitle: x\n\n---\n\ntext"],
    ["code", "`\\(x\\)` `x<sup>2</sup>` `1. [ ] a`"],
    ["a code block", "```md\n#### a\n1. [ ] b\n\\(x\\)\n\\[\ny\n\\]\n---\nk: v\n---\n```"],
  ])("leaves %s alone", (_, markdown) => {
    expect(bodyToMarkdown(bodyFromMarkdown(markdown, profile), profile)).toBe(markdown);
  });

  it.each([
    ["a sentence between two dividers", "---\nNote: read this\nbefore you start.\n\n---\n\ntext"],
    ["an unclosed header", "---\ntitle: x\n\ntext"],
    ["a header that is not first", "text\n\n---\ntitle: x\n---"],
    ["a header in a quote", "> ---\n> title: x\n> ---"],
    ["an address", "---\nhttps://example.com\n---"],
  ])("does not read %s as YAML", (_, markdown) => {
    const json = bodyFromMarkdown(markdown, profile);
    expect(JSON.stringify(json)).not.toContain("codeBlock");
  });

  it("does not read an unclosed equation as one", () => {
    for (const markdown of ["a \\(x", "\\[\nx", "\\[\n\\]", "\\(\\)"]) {
      expect(JSON.stringify(bodyFromMarkdown(markdown, profile)), markdown).not.toContain("Math");
    }
  });
});

describe("a task whose text starts with a marker", () => {
  it("keeps it", () => {
    expect(textOf(bodyFromMarkdown("1. [ ] \\[x\\] a"))).toBe("[x] a");
  });
});

describe("pasted in the notebook beside its HTML", () => {
  const paste = (text: string) => {
    const editor = new Editor({
      element: document.createElement("div"),
      extensions: pageExtensions({
        headless: true,
        blocks: "document",
        extensions: { paragraph: ScratchpadParagraph },
      }),
    });
    try {
      return pasteScratchpadMarkdown(editor, text) ? bodyToMarkdown(editor.getJSON(), "notebook") : null;
    } finally {
      editor.destroy();
    }
  };

  it("reads the five syntaxes from the text", () => {
    expect(paste(LINES(
      "---", "title: x", "---", "", "#### Title", "", "1. [ ] a", "2. [x] b", "",
      "x<sup>2</sup> \\(y\\)", "", "\\[", "z", "\\]",
    ))).toBe(LINES(
      "```yaml", "title: x", "```", "", "### Title", "", "- [ ] a", "- [x] b", "",
      "x<sup>2</sup> $y$", "", "$$", "z", "$$",
    ));
  });

  it("knows LaTeX delimiters alone as Markdown, not a lone parenthesis", () => {
    expect(paste("so \\(\\frac{a}{b}\\) holds")).toBe("so $\\frac{a}{b}$ holds");
    expect(paste("\\[\nx\n\\]")).toBe("$$\nx\n$$");
    expect(paste("so (x) and \\(x")).toBeNull();
  });
});

describe("the read-only renderer", () => {
  const render = (markdown: string) => renderToStaticMarkup(createElement(Markdown, null, markdown));

  it("shows superscript, subscript and underline as the editor does", () => {
    const html = render("x<sup>2</sup>, H<sub>2</sub>O, <u>a **b**</u>, <sup>a<sub>b</sub></sup>");
    expect(html).toContain("x<sup>2</sup>, H<sub>2</sub>O, <u>a <strong");
    expect(html).toContain("<sup>a<sub>b</sub></sup>");
  });

  it("keeps every other tag out, and code as text", () => {
    const html = render("<sup onclick=\"a()\">1</sup> <sup>open <b>c</b> `<sup>2</sup>`");
    expect(html).not.toMatch(/<sup|<b>|onclick/);
    expect(html).toContain("&lt;sup&gt;2&lt;/sup&gt;");
  });
});
