import path from "node:path";

import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";

import {
  exportFileName,
  exportPagesToFiles,
  pageFileSlug,
  relativePath,
} from "@/lib/pages-export";

/**
 * MIN-283 — exporting a branch. What this test pins is not the
 * markdown (MIN-269 covers it, block by block) but what the export adds:
 * a TREE of files, and links that work once the archive
 * is unzipped on someone else's desktop.
 */

const md = (id: string, extra = "") => `# ${id}\n\n${extra}`;

describe("pageFileSlug", () => {
  it("garde les accents et les espaces — c'est un fichier qu'on ouvre", () => {
    expect(pageFileSlug("Spécification tarifs 2027")).toBe(
      "Spécification tarifs 2027"
    );
  });

  it("remplace ce qu'un système de fichiers refuse", () => {
    expect(pageFileSlug('Roadmap Q1/Q2 : "v2"')).toBe("Roadmap Q1-Q2 - -v2-");
  });

  it("ne rend jamais un fichier caché, ni un nom vide", () => {
    expect(pageFileSlug("..gitignore")).toBe("gitignore");
    expect(pageFileSlug("   ")).toBe("page");
  });
});

describe("relativePath", () => {
  it("descend avec ./ et remonte avec ..", () => {
    expect(relativePath("Guide/index.md", "Guide/Intro.md")).toBe("./Intro.md");
    expect(relativePath("Guide/Intro.md", "Guide/index.md")).toBe("./index.md");
    expect(relativePath("Guide/A/index.md", "Guide/B.md")).toBe("../B.md");
  });
});

describe("exportPagesToFiles", () => {
  const pages = [
    { id: "root", parent_id: null, title: "Guide", icon: null, markdown: md("root", "[[page:kid]]") },
    { id: "kid", parent_id: "root", title: "Intro", icon: "📘", markdown: md("kid", "[[page:root]]") },
    { id: "grand", parent_id: "kid", title: "Détails", icon: null, markdown: md("grand") },
  ];

  // MIN-1106: a title used as link text must not be live HTML in the file.
  it("escapes a title that would open an HTML tag in a link label", () => {
    const files = exportPagesToFiles([
      { id: "a", parent_id: null, title: "A", icon: null, markdown: md("a", "[[page:b]]") },
      { id: "b", parent_id: null, title: "<img src=x>", icon: null, markdown: md("b") },
    ]);
    const root = files.find((file) => file.path.startsWith("A"));
    expect(root?.markdown).toContain("[&lt;img src=x>]");
    expect(root?.markdown).not.toContain("[<img");
  });

  it("fait un dossier d'une page qui a des enfants, un fichier des autres", () => {
    const files = exportPagesToFiles(pages);
    expect(files.map((f) => f.path)).toEqual([
      "Guide/index.md",
      "Guide/Intro/index.md",
      "Guide/Intro/Détails.md",
    ]);
  });

  it("réécrit les blocs sous-page en liens relatifs, avec leur titre", () => {
    const files = exportPagesToFiles(pages);
    expect(files[0].markdown).toContain("[📘 Intro](./Intro/index.md)");
    expect(files[1].markdown).toContain("[Guide](../index.md)");
  });

  it("turns page mentions of exported pages into relative links too", () => {
    const [root] = exportPagesToFiles([
      { ...pages[0], markdown: md("root", "See [@](mention:page/kid) and [@Elsewhere](mention:page/other)") },
      pages[1],
    ]);
    expect(root.markdown).toContain("See [📘 Intro](./Intro.md)");
    // A page outside the archive keeps its mention.
    expect(root.markdown).toContain("[@Elsewhere](mention:page/other)");
  });

  it("laisse intact un lien vers une page HORS de l'archive", () => {
    const [file] = exportPagesToFiles([
      { id: "solo", parent_id: null, title: "Solo", icon: null, markdown: md("solo", "[[page:ailleurs]]") },
    ]);
    // Inventing a path that doesn't resolve would be worse than the original mark.
    expect(file.markdown).toContain("[[page:ailleurs]]");
  });

  it("ne laisse pas une sous-page « Index » écraser le corps de son parent", () => {
    // A parent's file shows their body under `index.md`: a girl
    // entitled “Index” wrote the SAME path there, and the archive did not keep
    // qu'un des deux fichiers — sans rien dire.
    const files = exportPagesToFiles([
      { id: "r", parent_id: null, title: "Guide", icon: null, markdown: md("r") },
      { id: "i", parent_id: "r", title: "Index", icon: null, markdown: md("i") },
    ]);
    expect(files.map((f) => f.path)).toEqual(["Guide/index.md", "Guide/Index (2).md"]);
    expect(new Set(files.map((f) => f.path)).size).toBe(files.length);
  });

  it("départage deux sœurs qui portent le même titre", () => {
    const files = exportPagesToFiles([
      { id: "r", parent_id: null, title: "R", icon: null, markdown: md("r") },
      { id: "a", parent_id: "r", title: "Notes", icon: null, markdown: md("a") },
      { id: "b", parent_id: "r", title: "Notes", icon: null, markdown: md("b") },
    ]);
    expect(files.map((f) => f.path)).toEqual([
      "R/index.md",
      "R/Notes.md",
      "R/Notes (2).md",
    ]);
  });
});

describe("subpage links with special titles (MIN-701)", () => {
  const titles = ["Meeting notes", "Plan#draft", "100% done", "[Draft] a)b", "Été", "Notes", "Notes"];
  const children = titles.map((title, index) => ({
    id: `c${index}`,
    parent_id: "root",
    title,
    icon: null,
    markdown: md(`c${index}`),
  }));
  const root = {
    id: "root",
    parent_id: null,
    title: "Root",
    icon: null,
    markdown: md("root", children.map((child) => `[[page:${child.id}]]`).join("\n\n")),
  };

  it("produces links that a Markdown parser reads and that open the exported files", () => {
    const files = exportPagesToFiles([root, ...children]);
    const rootFile = files.find((file) => file.path === "Root/index.md")!;
    const tokens = new MarkdownIt().parseInline(rootFile.markdown, {});
    const links: Array<{ href: string; text: string }> = [];
    for (const token of tokens.flatMap((t) => t.children ?? [])) {
      if (token.type === "link_open") links.push({ href: String(token.attrGet("href")), text: "" });
      else if (token.type === "text" && links.length > 0) links[links.length - 1].text += token.content;
    }

    expect(links.map((link) => link.text)).toEqual(
      expect.arrayContaining(["Meeting notes", "Plan#draft", "[Draft] a)b"])
    );
    expect(links).toHaveLength(titles.length);
    const resolved = links.map((link) =>
      path.posix.join(
        path.posix.dirname(rootFile.path),
        ...link.href.split("/").map((segment) => decodeURIComponent(segment))
      )
    );
    expect(resolved).toEqual(files.filter((file) => file !== rootFile).map((file) => file.path));
    expect(resolved).toContain("Root/Notes (2).md");
    expect(resolved).toContain("Root/Plan#draft.md");
  });
});

describe("exportFileName", () => {
  it("nomme le téléchargement d'après la page", () => {
    expect(exportFileName("Compte rendu", "md")).toBe("Compte rendu.md");
    expect(exportFileName("Compte rendu", "zip")).toBe("Compte rendu.zip");
  });
});
