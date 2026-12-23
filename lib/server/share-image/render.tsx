import "server-only";

import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import type { Locale } from "@/i18n/config";
import { splitShareTitle } from "@/lib/documentation-core.mjs";
import type { DocumentationArticle } from "@/lib/documentation";
import type { PublicRouteKey } from "@/lib/public-routes";
import { shareCopy } from "./copy";
import { loadShareFonts } from "./fonts";
import { parseHeadline } from "./headline";
import { layoutMosaicTitle, MosaicCard } from "./mosaic";
import { SHARE_PAGES } from "./pages";
import { layoutPhrase, PhraseCard, type PillStyle } from "./phrase";

const SIZE = { width: 1200, height: 630 };

/** The card of a public page, before it becomes a PNG. */
export async function pageCard(key: PublicRouteKey, locale: Locale): Promise<ReactElement> {
  const page = SHARE_PAGES[key];
  const copy = await shareCopy(locale);
  const title = parseHeadline(copy.text(page.title.key, page.title.values));
  return page.template === "mosaic"
    ? <MosaicCard headline={layoutMosaicTitle(title, copy.display.measure)} cells={page.cells(copy)} measure={copy.display.measure} />
    : <PhraseCard headline={layoutPhrase(title, page.pills, copy.display.measure)} pills={page.pills} measure={copy.display.measure} />;
}

type ShareArticle = Pick<DocumentationArticle, "title" | "shareHighlights" | "locale">;

/** An article's title, with a pill on each of the words it highlights. */
export function articleHeadline({ title, shareHighlights = [] }: Pick<ShareArticle, "title" | "shareHighlights">) {
  const pills: Record<string, PillStyle> = {};
  // A highlight the checker missed must not cost the article its image.
  const pieces = splitShareTitle(title, shareHighlights) ?? [{ text: title }];
  const message = pieces.map(({ text, highlight }, index) => {
    if (!highlight) return text;
    pills[`h${index}`] = highlight;
    return `<h${index}>${text}</h${index}>`;
  });
  return { atoms: parseHeadline(message.join("")), pills };
}

/** The card of an article: its own title, under the name of the manual. */
export async function articleCard(article: ShareArticle): Promise<ReactElement> {
  const copy = await shareCopy(article.locale);
  const { atoms, pills } = articleHeadline(article);
  return (
    <PhraseCard
      headline={layoutPhrase(atoms, pills, copy.display.measure)}
      pills={pills}
      tag={copy.app("Documentation", "metaTitle")}
      measure={copy.display.measure}
    />
  );
}

export async function shareImageResponse(card: ReactElement, headers: Record<string, string>): Promise<ImageResponse> {
  const { fonts } = await loadShareFonts();
  return new ImageResponse(card, { ...SIZE, fonts, headers });
}
