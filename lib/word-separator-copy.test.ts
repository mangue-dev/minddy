import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import ts from "typescript-api";
import { describe, expect, it } from "vitest";

import { locales } from "@/i18n/config";

/**
 * MIN-1137: no glyph between words. DESIGN.md (Copy) holds the rule: a row
 * of facts is a `MetaList`, and text that cannot hold layout is written as
 * language. This check reads every string, template and JSX text of the
 * interface code (comments are not tokens, so they stay free) and every
 * catalog value.
 */
const GLYPH = /[·•∙]/;
const GLYPHS = /[·•∙]/g;

const SOURCE = /^(?:app|components|lib|desktop\/src)\/.*\.tsx?$/;

/**
 * Plain-text outputs with no layout, where a separator is the only way to
 * part two names. Each entry is the exact number of glyphs the file holds, so
 * a new one in the same file still fails.
 */
const PLAIN_TEXT_OUTPUTS: Record<string, { glyphs: number; why: string }> = {
  "app/layout.tsx": { glyphs: 1, why: "browser tab title template" },
  "lib/app-metadata.ts": { glyphs: 2, why: "browser tab title" },
  "lib/use-document-title.ts": { glyphs: 1, why: "browser tab title" },
  "components/retained-board-title.tsx": { glyphs: 2, why: "browser tab title" },
  "components/issue-side-panel.tsx": { glyphs: 2, why: "browser tab title" },
  "app/f/[token]/page.tsx": { glyphs: 1, why: "browser tab title" },
  "app/f/[token]/me/page.tsx": { glyphs: 1, why: "browser tab title" },
  "app/f/[token]/p/[postId]/page.tsx": { glyphs: 2, why: "browser tab title" },
  "app/share/[token]/page.tsx": { glyphs: 1, why: "browser tab title" },
  "app/p/[token]/published-page.tsx": { glyphs: 1, why: "browser tab title" },
  "app/(marketing)/changelog/rss.xml/route.ts": { glyphs: 2, why: "RSS item titles" },
  "app/(marketing)/changelog/rss.css/route.ts": { glyphs: 1, why: "comment inside the served stylesheet" },
  "app/md/route.ts": { glyphs: 2, why: "Markdown export for agents" },
  "app/llms-full.txt/route.ts": { glyphs: 1, why: "plain-text guide for agents" },
  "components/pages/markdown-tables.ts": { glyphs: 1, why: "Markdown table rows flattened into page text" },
  "components/changelog-illustration.tsx": { glyphs: 1, why: "diff gutter mark for an unchanged line" },
  "lib/instance-variables.ts": { glyphs: 8, why: "masked secret" },
  "lib/server/env-secrets.ts": { glyphs: 1, why: "list marker in a CLI error" },
  "lib/server/assistant/markdown-pdf.ts": { glyphs: 2, why: "list marker in a generated PDF" },
  "lib/server/link-card-meta.ts": { glyphs: 2, why: "HTML entities of a fetched page, decoded" },
  "lib/server/assistant/prompt.ts": { glyphs: 1, why: "model prompt" },
  "lib/server/agent/review-signature.ts": { glyphs: 6, why: "signature posted on the forge, one per locale" },
};

function trackedSources(): string[] {
  return execFileSync("git", ["ls-files"], { encoding: "utf8" })
    .split("\n")
    .filter((file) => SOURCE.test(file) && !file.includes(".test."));
}

/** The text of every string-like token in a source file, comments excluded. */
function textTokens(file: string, content = readFileSync(file, "utf8")): string[] {
  const source = ts.createSourceFile(
    file,
    content,
    ts.ScriptTarget.Latest,
    false,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const texts: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node) ||
      ts.isJsxText(node)
    ) {
      texts.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return texts;
}

function glyphCount(texts: string[]): number {
  return texts.reduce((sum, text) => sum + (text.match(GLYPHS)?.length ?? 0), 0);
}

function catalogValues(node: unknown, path: string[] = []): [string, string][] {
  if (typeof node === "string") return [[path.join("."), node]];
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([key, value]) => catalogValues(value, [...path, key]));
  }
  return [];
}

describe("word separator copy", () => {
  it("keeps glyphs out of the interface code", () => {
    const offenders = trackedSources().flatMap((file) => {
      // Only a file that holds a glyph somewhere is worth parsing: the
      // compiler pass over every source runs past the CI test timeout.
      const content = readFileSync(file, "utf8");
      const count = GLYPH.test(content) ? glyphCount(textTokens(file, content)) : 0;
      const allowed = PLAIN_TEXT_OUTPUTS[file]?.glyphs ?? 0;
      return count === allowed ? [] : [`${file}: ${count} glyph(s), ${allowed} allowed`];
    });
    expect(offenders).toEqual([]);
  });

  it.each(locales)("keeps glyphs out of the %s catalog", (locale) => {
    const catalog = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")) as unknown;
    const offenders = catalogValues(catalog)
      .filter(([, text]) => GLYPH.test(text))
      .map(([key, text]) => `${key}: ${text}`);
    expect(offenders).toEqual([]);
  });

  it("reads strings, templates and JSX text but not comments", () => {
    const probe = [
      "// a · b",
      "/* a • b */",
      "const x = `${a} · ${b}`;",
      "const y = <p>a · b</p>;",
      'const z = "•";',
    ].join("\n");
    expect(glyphCount(textTokens("probe.tsx", probe))).toBe(3);
  });
});
