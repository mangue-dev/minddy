// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { Editor, type JSONContent } from "@tiptap/core";
import { pageExtensions } from "@/components/pages/page-extensions";
import {
  automaticCalloutColor,
  activeCalloutColor,
  blockById,
  setCalloutColor,
} from "@/components/pages/blocks";
import { normalizeNotionCalloutPaste } from "@/components/pages/blocks/callout";
import { turnBlocksInto } from "@/components/pages/block-actions";
import { insertAlertCalloutPaste, insertNotionCalloutPaste } from "@/lib/pages-callout-paste";
import { bodyFromMarkdown, bodyToMarkdown } from "@/lib/pages-markdown";

function editorWith(content: string) {
  return new Editor({
    element: document.createElement("div"),
    content,
    extensions: pageExtensions({ headless: true }),
  });
}

describe("page callouts", () => {
  it("derives an automatic background from familiar icon semantics", () => {
    expect(automaticCalloutColor("💡")).toBe("amber");
    expect(automaticCalloutColor("✅")).toBe("green");
    expect(automaticCalloutColor("❌")).toBe("red");
    expect(automaticCalloutColor("ℹ️")).toBe("blue");
    expect(automaticCalloutColor("📝")).toBe("gray");
  });

  it("imports Notion's compact escaped clipboard form", () => {
    const compactCopy = [
      "\\<aside>\\",
      "💡",
      "**Nom retenu : Parmi**",
      "**Signature : Des personnes qui te connaissent.**",
      "Ne plus demander à l’utilisateur de choisir un modèle, mais de choisir la personne avec laquelle il souhaite réfléchir.",
      "Le produit est une équipe de personnes IA persistantes qui partagent une compréhension commune de l’utilisateur et de ses projets.",
      "\\<aside/>",
      "\\<aside>\\",
      "✅",
      "**Décision de nommage — 30 août 2026**",
      "Le nom de travail officiel du projet est **Parmi**.",
      "Le nom exprime le fait d’être entouré de plusieurs personnes et place la relation avant la technologie.",
      "Ce choix reste soumis à une vérification juridique des marques et des domaines avant toute communication publique.",
      "\\</aside>",
    ].join("\n");

    const normalized = normalizeNotionCalloutPaste(compactCopy);
    expect(normalized).toContain("<aside>\n💡\n\n**Nom retenu : Parmi**");
    expect(normalized).not.toContain("\\<aside>");
    expect(normalized).not.toContain("<aside/>");

    const content = bodyFromMarkdown(compactCopy);
    expect(content.content).toHaveLength(2);
    expect(content.content?.[0]).toMatchObject({
      type: "callout",
      attrs: { icon: "💡", color: null },
    });
    expect(content.content?.[1]).toMatchObject({
      type: "callout",
      attrs: { icon: "✅", color: null },
    });
    expect(content.content?.[0]?.content).toHaveLength(4);
    expect(JSON.stringify(content)).not.toContain("**Nom retenu");
    expect(JSON.stringify(content)).toContain('"type":"bold"');

    const editor = editorWith("");
    expect(insertNotionCalloutPaste(editor, compactCopy)).toBe(true);
    expect(editor.getJSON().content?.slice(0, 2)).toMatchObject([
      { type: "callout", attrs: { icon: "💡" } },
      { type: "callout", attrs: { icon: "✅" } },
    ]);
    editor.destroy();
  });

  it("imports Notion's bare aside copy format and promotes its icon line", () => {
    const notionCopy = [
      "<aside>",
      "💡",
      "",
      "**Nom retenu : Parmi**",
      "",
      "**Signature : Des personnes qui te connaissent.**",
      "",
      "Ne plus demander à l’utilisateur de choisir un modèle, mais de choisir la personne avec laquelle il souhaite réfléchir.",
      "",
      "Le produit est une équipe de personnes IA persistantes.",
      "",
      "</aside>",
      "",
      "<aside>",
      "✅",
      "",
      "**Décision de nommage — 30 août 2026**",
      "",
      "Le nom de travail officiel du projet est **Parmi**.",
      "",
      "</aside>",
    ].join("\n");

    const content = bodyFromMarkdown(notionCopy);
    const blocks = content.content as unknown as Array<{
      type: string;
      attrs: { icon: string; color: string | null };
      textContent?: string;
    }>;
    expect(blocks).toHaveLength(2);
    expect(blocks.map((block) => block.type)).toEqual(["callout", "callout"]);
    expect(blocks.map((block) => block.attrs)).toEqual([
      expect.objectContaining({ icon: "💡", color: null }),
      expect.objectContaining({ icon: "✅", color: null }),
    ]);

    const markdown = bodyToMarkdown(content);
    expect(markdown).toContain(
      '<aside data-type="callout" data-page-callout-icon="💡">'
    );
    expect(markdown).toContain(
      '<aside data-type="callout" data-page-callout-icon="✅">'
    );
    expect(markdown).not.toContain("\n💡\n");
    expect(markdown).not.toContain("\n✅\n");
    expect(markdown).toContain("**Nom retenu : Parmi**");
    expect(markdown).toContain("**Décision de nommage — 30 août 2026**");
  });

  it("imports the HTML clipboard variant with an emoji paragraph", () => {
    const editor = editorWith(
      "<aside><p>✅</p><p>A decision copied from Notion.</p></aside>"
    );
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "callout",
      attrs: { icon: "✅", color: null },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "A decision copied from Notion." }],
        },
      ],
    });
    editor.destroy();
  });

  it("wraps existing content with the default icon", () => {
    const editor = editorWith("An important note");
    const callout = blockById.get("callout");
    expect(callout).toBeDefined();
    expect(turnBlocksInto(editor, callout!)).toBe(true);

    const node = editor.getJSON().content?.[0];
    expect(node).toMatchObject({
      type: "callout",
      attrs: { icon: "💡", color: null },
      content: [{ type: "paragraph" }],
    });
    expect(editor.getHTML()).toContain('data-page-callout-color="amber"');
    editor.destroy();
  });

  it("uses the block background palette without adding a text mark", () => {
    const editor = editorWith("An important note");
    const callout = blockById.get("callout")!;
    turnBlocksInto(editor, callout);

    expect(activeCalloutColor(editor)).toBeNull();
    expect(setCalloutColor(editor, "violet")).toBe(true);
    expect(activeCalloutColor(editor)).toBe("violet");
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "callout",
      attrs: { color: "violet" },
    });
    expect(JSON.stringify(editor.getJSON())).not.toContain(
      '"pageBackgroundColor"'
    );
    editor.destroy();
  });

  it("preserves its icon, color, and rich nested blocks through Markdown", () => {
    const markdown =
      '<aside data-type="callout" data-page-callout-color="amber" data-page-callout-icon="⚠️">\n\nPay attention.\n\n- First check\n- Second check\n\n</aside>';
    const content = bodyFromMarkdown(markdown);

    expect(content.content?.[0]).toMatchObject({
      type: "callout",
      attrs: { icon: "⚠️", color: "amber" },
      content: [
        { type: "paragraph" },
        { type: "bulletList" },
      ],
    });
    expect(bodyToMarkdown(content)).toBe(markdown);
  });

  it("preserves an intentionally removed icon", () => {
    const markdown =
      '<aside data-type="callout" data-page-callout-color="teal" data-page-callout-icon="">\n\nNo icon\n\n</aside>';
    const content = bodyFromMarkdown(markdown);
    expect(content.content?.[0]?.attrs?.icon).toBe("");
    expect(bodyToMarkdown(content)).toBe(markdown);
  });
});

/** A block as `type(children)`, text in quotes, bold text starred. */
function outline(node: JSONContent): string {
  if (node.type === "text") {
    return node.marks?.some((mark) => mark.type === "bold") ? `*${node.text}*` : `'${node.text}'`;
  }
  const icon = node.type === "callout" ? ` ${node.attrs?.icon}` : "";
  return `${node.type}${icon}(${(node.content ?? []).map(outline).join(" ")})`;
}

const read = (...lines: string[]) =>
  (bodyFromMarkdown(lines.join("\n")).content ?? []).map(outline).join(" ");

describe("> [!type] quotes", () => {
  it("reads the type as the icon and leaves the color automatic", () => {
    const block = bodyFromMarkdown("> [!warning]\n> Never on production.").content?.[0];
    expect(block).toMatchObject({ type: "callout", attrs: { icon: "⚠️", color: null } });
    expect(read("> [!warning]", "> Never on production.")).toBe(
      "callout ⚠️(paragraph('Never on production.'))"
    );
  });

  it("puts the title first, in bold, on the marker's line only", () => {
    expect(read("> [!warning] Attention", "> Never on production.")).toBe(
      "callout ⚠️(paragraph(*Attention*) paragraph('Never on production.'))"
    );
    expect(read("> [!tip] **Already** bold")).toBe("callout 💡(paragraph(*Already bold*))");
    expect(read("> [!note] Title", "> ---", "> Body")).toBe(
      "callout ℹ️(paragraph(*Title*) horizontalRule() paragraph('Body'))"
    );
  });

  it.each([
    ["[!NOTE]", "ℹ️"],
    ["[!Tip]", "💡"],
    ["[!IMPORTANT]", "❗"],
    ["[!CAUTION]", "⛔"],
    ["[!success]", "✅"],
    ["[!faq]", "❓"],
    ["[!quote]", "💬"],
    ["[!todo]", "📋"],
    ["[!my-own-type]", "ℹ️"],
    ["[!constructor]", "ℹ️"],
    ["[!warning]-", "⚠️"],
    ["[!warning]+", "⚠️"],
    ["[!warning|right]", "⚠️"],
  ])("reads %s as %s", (marker, icon) => {
    expect(read(`> ${marker}`, "> Body")).toBe(`callout ${icon}(paragraph('Body'))`);
    expect(read(`> ${marker} Title`)).toBe(`callout ${icon}(paragraph(*Title*))`);
  });

  it("keeps lists, tasks, links and code", () => {
    const markdown = [
      "> [!todo] Release",
      "> - One",
      "> - [Docs](https://example.com)",
      ">",
      "> - [x] Done",
      "> - [ ] Left",
      ">",
      "> ```sh",
      "> npm test",
      "> ```",
    ].join("\n");
    const block = bodyFromMarkdown(markdown).content?.[0];
    expect(block?.content?.map((child) => child.type)).toEqual([
      "paragraph",
      "bulletList",
      "taskList",
      "codeBlock",
    ]);
    expect(JSON.stringify(block)).toContain('"href":"https://example.com"');
    expect(JSON.stringify(block)).toContain('"state":"completed"');
  });

  it("reads one inside a quote, a list or another callout", () => {
    expect(read("> Said:", ">", "> > [!tip]", "> > Nested")).toBe(
      "blockquote(paragraph('Said:') callout 💡(paragraph('Nested')))"
    );
    expect(read("> [!note]", "> > [!tip]", "> > Nested")).toBe(
      "callout ℹ️(callout 💡(paragraph('Nested')))"
    );
    expect(read("- Item", "", "  > [!tip]", "  > Nested")).toBe(
      "bulletList(listItem(paragraph('Item') callout 💡(paragraph('Nested'))))"
    );
  });

  it("keeps an empty callout and a line that follows without its mark", () => {
    expect(read("> [!note]")).toBe("callout ℹ️(paragraph())");
    expect(read("> [!note]", "Below")).toContain("paragraph('Below')");
  });

  it.each([
    ["an ordinary quote", "> Just a quote"],
    ["a marker further down", "> Quote\n> [!note]"],
    ["a marker in the middle of a line", "> See [!note]"],
    ["an escaped marker", "> \\[!note\\] literal"],
    ["a link", "> [!note](https://example.com)"],
    ["a fenced block", "```md\n> [!note]\n> Body\n```"],
    ["a fence in a quote", "> ```\n> [!note]\n> ```"],
    ["inline code", "> `[!note]` is the syntax"],
    ["a marker outside a quote", "[!note] Text"],
  ])("leaves %s alone", (_name, markdown) => {
    expect(JSON.stringify(bodyFromMarkdown(markdown))).not.toContain('"callout"');
  });

  it("keeps a quote that literally says [!note] a quote after a round trip", () => {
    const written = bodyToMarkdown({
      type: "doc",
      content: [
        {
          type: "blockquote",
          content: [{ type: "paragraph", content: [{ type: "text", text: "[!note] literal" }] }],
        },
      ],
    });
    expect(read(written)).toBe("blockquote(paragraph('[!note] literal'))");
  });

  it.each(["page", "document", "notebook"] as const)(
    "is written back as an aside that reads the same (%s)",
    (profile) => {
      const content = bodyFromMarkdown("> [!warning] Attention\n> - One\n> - Two", profile);
      const markdown = bodyToMarkdown(content, profile);
      expect(markdown).toBe(
        '<aside data-type="callout" data-page-callout-icon="⚠️">\n\n**Attention**\n\n- One\n- Two\n\n</aside>'
      );
      expect(bodyToMarkdown(bodyFromMarkdown(markdown, profile), profile)).toBe(markdown);
    }
  );
});

describe("pasting a > [!type] quote that also has HTML", () => {
  const editors: Editor[] = [];
  afterEach(() => {
    while (editors.length) editors.pop()?.destroy();
  });
  function liveEditor(content = "") {
    const editor = new Editor({
      element: document.createElement("div"),
      content,
      extensions: pageExtensions({ trailingNode: false }),
    });
    editors.push(editor);
    return editor;
  }
  const text = "Before\n\n> [!warning] Attention\n> Never on **production**.\n\nAfter";
  const html = "<p>Before</p><blockquote><p>[!warning] Attention</p></blockquote><p>After</p>";
  const pasted = (editor: Editor) => (editor.getJSON().content ?? []).map(outline).join(" ");

  it("reads the Markdown", () => {
    const editor = liveEditor();
    expect(insertAlertCalloutPaste(editor, text, html)).toBe(true);
    expect(pasted(editor)).toBe(
      "paragraph('Before') callout ⚠️(paragraph(*Attention*) paragraph('Never on ' *production* '.')) paragraph('After')"
    );
  });

  it("keeps the callout when it is all there is, in an empty line", () => {
    const editor = liveEditor();
    expect(insertAlertCalloutPaste(editor, "> [!tip]\n> Body", "<p>[!tip] Body</p>")).toBe(true);
    expect(pasted(editor)).toBe("callout 💡(paragraph('Body'))");
  });

  it("reads source copied from a raw view, all of it preformatted", () => {
    const editor = liveEditor();
    expect(insertAlertCalloutPaste(editor, text, `<pre>${text}</pre>`)).toBe(true);
    expect(pasted(editor)).toContain("callout ⚠️");
  });

  it("leaves a rendered page that shows the syntax as code", () => {
    const page = "<h2>Alerts</h2><p>Write this:</p><pre><code>&gt; [!NOTE]\n&gt; Text</code></pre>";
    expect(
      insertAlertCalloutPaste(liveEditor(), "Alerts\n\nWrite this:\n\n> [!NOTE]\n> Text", page)
    ).toBe(false);
  });

  it("leaves other clipboards to the ordinary paste", () => {
    expect(insertAlertCalloutPaste(liveEditor(), text, "")).toBe(false);
    expect(insertAlertCalloutPaste(liveEditor(), "> Quote", "<p>Quote</p>")).toBe(false);
    expect(
      insertAlertCalloutPaste(liveEditor(), "```\n> [!note]\n```", "<pre>&gt; [!note]</pre>")
    ).toBe(false);
  });

  it("keeps the source in a code block", () => {
    const editor = liveEditor("<pre><code>x</code></pre>");
    editor.commands.setTextSelection(1);
    expect(insertAlertCalloutPaste(editor, text, html)).toBe(false);
  });
});
