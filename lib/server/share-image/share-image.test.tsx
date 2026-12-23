import { describe, expect, it } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { locales } from "@/i18n/config";
import { PUBLIC_ROUTES } from "@/lib/public-routes";
import { getPublishedDocumentation } from "@/lib/server/documentation";
import { shareCopy } from "./copy";
import { loadShareFonts, MONO } from "./fonts";
import { fitSize, layoutHeadline, parseHeadline, type HeadlineBox } from "./headline";
import { layoutMosaicTitle, mosaicBox } from "./mosaic";
import { SHARE_PAGES } from "./pages";
import { layoutPhrase, phraseBox } from "./phrase";
import { articleCard, articleHeadline, pageCard } from "./render";

/** The smallest headline that still reads in a 300 px wide thumbnail. */
const READABLE = 60;

interface CardProps { children?: ReactNode; style?: { fontFamily?: string } }

/** Every text of a card, with the font that draws it. */
function textsOf(node: ReactNode, font = "", found: { text: string; font: string }[] = []) {
  if (typeof node === "string") found.push({ text: node, font });
  else if (Array.isArray(node)) node.forEach((child) => textsOf(child, font, found));
  else if (isValidElement<CardProps>(node)) {
    if (typeof node.type === "function") textsOf((node.type as (props: CardProps) => ReactNode)(node.props), font, found);
    else textsOf(node.props.children, node.props.style?.fontFamily ?? font, found);
  }
  return found;
}

async function expectGlyphs(card: ReactNode) {
  const { display, mono } = await loadShareFonts();
  for (const { text, font } of textsOf(card)) {
    const missing = [...text].filter((character) => !(font === MONO ? mono : display).has(character));
    expect(missing, `"${text}" in ${font}`).toEqual([]);
  }
}

function expectFits(layout: { size: number; lines: ReturnType<typeof parseHeadline>[] }, box: HeadlineBox, title: string) {
  expect(layout.size, title).toBeGreaterThanOrEqual(READABLE);
  for (const line of layout.lines) expect(box.widthOf(line) * layout.size, title).toBeLessThanOrEqual(box.maxWidth);
  expect(box.heightOf(layout.lines) * layout.size, title).toBeLessThanOrEqual(box.maxHeight);
}

describe("headline", () => {
  const texts = (message: string) => parseHeadline(message).map((atom) => atom.map(({ text, pill }) => (pill ? `[${text}]` : text)).join(""));
  const box: HeadlineBox = {
    widthOf: (line) => line.map((atom) => atom.map(({ text }) => text).join("")).join(" ").length,
    heightOf: (lines) => lines.length,
    maxWidth: 1000, maxHeight: 1000, sizes: [100, 100], tallerFrom: [1, 1.15], breakFrom: 0.92,
  };
  const lines = (message: string, options: Partial<HeadlineBox> = {}) =>
    layoutHeadline(parseHeadline(message), { ...box, ...options }).lines.map((line) => line.map(([{ text }]) => text).join(" "));

  it("keeps a pill in one piece, with the punctuation that touches it", () => {
    expect(texts("The <accent>open source</accent> tracker")).toEqual(["The", "[open source]", "tracker"]);
    expect(texts("(<a>Jira</a>), or not")).toEqual(["([Jira]),", "or", "not"]);
  });

  it("only breaks on plain spaces", () => {
    expect(texts("a\u00a0b c")).toEqual(["a\u00a0b", "c"]);
  });

  it("adds a line only for clearly larger text", () => {
    expect(lines("ab cd")).toEqual(["ab cd"]);
    expect(lines("abcdefghij klmnopqrst")).toEqual(["abcdefghij", "klmnopqrst"]);
  });

  it("does not leave a short word at the end of a line when another break is as large", () => {
    expect(lines("gestion de projets libres", { sizes: [10, 60] })).toEqual(["gestion", "de projets libres"]);
  });

  it("shrinks a label only when it is wider than its cell", () => {
    expect(fitSize(10, 30, 400)).toBe(30);
    expect(fitSize(20, 30, 400)).toBe(20);
  });
});

describe.each(locales)("sharing images in %s", (locale) => {
  it("fits every page title and draws it with the bundled fonts", async () => {
    const copy = await shareCopy(locale);
    for (const { key } of PUBLIC_ROUTES) {
      const page = SHARE_PAGES[key];
      const message = copy.text(page.title.key, page.title.values);
      const atoms = parseHeadline(message);
      const { measure } = copy.display;
      if (page.template === "mosaic") expectFits(layoutMosaicTitle(atoms, measure), mosaicBox(measure), message);
      else {
        expect(atoms.flat().flatMap(({ pill }) => pill ?? []).sort(), message).toEqual(Object.keys(page.pills).sort());
        expectFits(layoutPhrase(atoms, page.pills, measure), phraseBox(page.pills, measure), message);
      }
      await expectGlyphs(await pageCard(key, locale));
    }
  });

  it("fits every article title and draws it with the bundled fonts", async () => {
    const { measure } = (await shareCopy(locale)).display;
    for (const article of getPublishedDocumentation(locale)) {
      const { atoms, pills } = articleHeadline(article);
      expect(Object.keys(pills), article.id).toHaveLength(article.shareHighlights?.length ?? 0);
      expectFits(layoutPhrase(atoms, pills, measure), phraseBox(pills, measure), article.title);
      await expectGlyphs(await articleCard(article));
    }
  });
});
